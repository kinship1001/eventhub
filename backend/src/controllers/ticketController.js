const QRCode = require('qrcode')
const pool = require('../models/db')
const { getTicketsByUser } = require('../models/ticketModel')
const { getUserById } = require('../models/userModel')
const { recalculateSingleEvent } = require('../services/pricingEngine')
const { sendBookingConfirmation } = require('../services/emailService')
const { createCheckoutSession, getCheckoutSession } = require('../services/stripeService')

// POST /api/tickets/book
//
// flow for paid events:
//   1. lock the event row, check capacity
//   2. insert a 'pending' ticket so the seats are reserved
//   3. create a stripe checkout session and return its url
//   4. user pays on stripe, gets redirected to /payment-success
//   5. frontend hits /confirm-payment which marks the ticket 'paid'
//
// flow for free events (price = 0):
//   skip stripe entirely and book straight away like before
const bookTicket = async (req, res) => {
  const { event_id, quantity } = req.body
  const userId = req.user.id

  if (!event_id || !quantity || quantity < 1) {
    return res.status(400).json({ message: 'event_id and quantity are required' })
  }

  // sanity cap on qty - stops someone passing a huge number by accident or on purpose
  if (quantity > 10) {
    return res.status(400).json({ message: 'maximum 10 tickets per booking' })
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // lock the event row for the rest of the transaction so two concurrent
    // bookings cant both grab the last seat
    const eventRes = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [event_id])
    const event = eventRes.rows[0]

    if (!event) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'event not found' })
    }

    if (event.status !== 'approved') {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'this event is not available for booking' })
    }

    // count tickets that are paid OR currently mid-checkout (pending in the
    // last 30 mins) so we dont oversell while someone is on the stripe page
    // pending rows older than that are treated as abandoned and their seats freed
    const soldRes = await client.query(
      `SELECT COALESCE(SUM(quantity), 0) AS total
       FROM tickets WHERE event_id = $1 AND (
         payment_status = 'paid'
         OR (payment_status = 'pending' AND booked_at > NOW() - INTERVAL '30 minutes')
       )`,
      [event_id]
    )
    const ticketsSold = parseInt(soldRes.rows[0].total)
    const spotsLeft = event.capacity - ticketsSold

    if (quantity > spotsLeft) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: `only ${spotsLeft} spots remaining` })
    }

    const unitPrice = parseFloat(event.current_price)
    const totalPaid = unitPrice * quantity
    const bookingRef = `EVT-${event_id}-USR-${userId}-${Date.now()}`

    // ===== free event path =====
    // skip stripe and book directly with payment_status = 'paid'
    if (unitPrice === 0) {
      const qrDataUrl = await QRCode.toDataURL(bookingRef, { width: 200, margin: 2 })

      const ticketRes = await client.query(
        `INSERT INTO tickets (user_id, event_id, quantity, total_paid, payment_status, qr_code)
         VALUES ($1, $2, $3, $4, 'paid', $5)
         RETURNING *`,
        [userId, event_id, quantity, 0, JSON.stringify({ ref: bookingRef, qr: qrDataUrl })]
      )

      await client.query('COMMIT')

      const newTicketCount = ticketsSold + quantity
      await recalculateSingleEvent(event, newTicketCount)

      const user = await getUserById(userId)
      sendBookingConfirmation(user.email, user.name, event.title, event.date, event.location, quantity, 0, bookingRef)

      return res.status(201).json({
        free: true,
        message: 'booking confirmed',
        ticket: ticketRes.rows[0],
        total_paid: 0
      })
    }

    // ===== paid event path =====
    // insert a pending ticket first - this reserves the row, qr code is generated
    // only once payment is confirmed (no point burning QR work for unpaid sessions)
    const ticketRes = await client.query(
      `INSERT INTO tickets (user_id, event_id, quantity, total_paid, payment_status, qr_code)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING *`,
      [userId, event_id, quantity, totalPaid, JSON.stringify({ ref: bookingRef, qr: null })]
    )
    const ticketId = ticketRes.rows[0].id

    const user = await getUserById(userId)

    let session
    try {
      session = await createCheckoutSession({
        event,
        quantity,
        unitPrice,
        userEmail: user.email,
        ticketId,
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000'
      })
    } catch (stripeErr) {
      // stripe key missing or invalid - rollback so we dont leave a pending ticket
      await client.query('ROLLBACK')
      console.error('stripe session error:', stripeErr.message)
      return res.status(500).json({ message: 'payment is not configured on the server - check stripe key' })
    }

    // store the session id on the ticket so we can find it again on the
    // payment-success redirect
    await client.query('UPDATE tickets SET stripe_session_id = $1 WHERE id = $2', [session.id, ticketId])
    await client.query('COMMIT')

    return res.status(200).json({
      checkout_url: session.url,
      session_id: session.id
    })

  } catch (err) {
    await client.query('ROLLBACK')
    console.error('bookTicket error:', err.message)
    return res.status(500).json({ message: 'booking failed, please try again' })
  } finally {
    client.release()
  }
}

// POST /api/tickets/confirm-payment
//
// called by the frontend after stripe redirects the user back. we ask stripe
// directly whether the session was paid (cant trust the redirect alone since
// anyone could craft that url) and then mark the matching ticket as paid
const confirmPayment = async (req, res) => {
  const { session_id } = req.body

  if (!session_id) {
    return res.status(400).json({ message: 'session_id required' })
  }

  try {
    let session
    try {
      session = await getCheckoutSession(session_id)
    } catch (stripeErr) {
      console.error('stripe lookup error:', stripeErr.message)
      return res.status(500).json({ message: 'could not verify payment with stripe' })
    }

    if (session.payment_status !== 'paid') {
      return res.status(400).json({ message: 'payment not completed' })
    }

    // find our pending ticket via the session id we saved earlier
    const ticketRes = await pool.query(
      'SELECT * FROM tickets WHERE stripe_session_id = $1',
      [session_id]
    )
    const ticket = ticketRes.rows[0]

    if (!ticket) {
      return res.status(404).json({ message: 'ticket not found' })
    }

    // make sure the user calling this owns the ticket - stops someone using
    // a leaked session id to confirm a different users payment
    if (ticket.user_id !== req.user.id) {
      return res.status(403).json({ message: 'this is not your ticket' })
    }

    // already confirmed - just return what we have (handles the user double-clicking
    // or refreshing the success page)
    if (ticket.payment_status === 'paid') {
      return res.json({ ticket, already_confirmed: true })
    }

    // generate the qr code now that payment is real
    const stored = JSON.parse(ticket.qr_code || '{}')
    const bookingRef = stored.ref
    const qrDataUrl = await QRCode.toDataURL(bookingRef, { width: 200, margin: 2 })

    const updated = await pool.query(
      `UPDATE tickets SET payment_status = 'paid', qr_code = $1 WHERE id = $2 RETURNING *`,
      [JSON.stringify({ ref: bookingRef, qr: qrDataUrl }), ticket.id]
    )

    // recalc the event price now that another ticket has been confirmed paid
    const eventRes = await pool.query('SELECT * FROM events WHERE id = $1', [ticket.event_id])
    const event = eventRes.rows[0]

    const soldRes = await pool.query(
      `SELECT COALESCE(SUM(quantity), 0) AS total FROM tickets WHERE event_id = $1 AND payment_status = 'paid'`,
      [ticket.event_id]
    )
    const newSold = parseInt(soldRes.rows[0].total)
    await recalculateSingleEvent(event, newSold)

    // and send the confirmation email - non blocking
    const user = await getUserById(ticket.user_id)
    sendBookingConfirmation(user.email, user.name, event.title, event.date, event.location, ticket.quantity, ticket.total_paid, bookingRef)

    res.json({ ticket: updated.rows[0] })

  } catch (err) {
    console.error('confirmPayment error:', err.message)
    res.status(500).json({ message: 'could not confirm payment' })
  }
}

// GET /api/tickets/my-tickets
const getMyTickets = async (req, res) => {
  try {
    const tickets = await getTicketsByUser(req.user.id)
    res.json(tickets)
  } catch (err) {
    console.error('getMyTickets error:', err.message)
    res.status(500).json({ message: 'could not fetch your tickets' })
  }
}

module.exports = { bookTicket, confirmPayment, getMyTickets }
