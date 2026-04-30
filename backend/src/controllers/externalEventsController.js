const QRCode = require('qrcode')
const pool = require('../models/db')
const { fetchExternalEvents } = require('../services/ticketmasterService')
const { sendBookingConfirmation } = require('../services/emailService')
const { getUserById } = require('../models/userModel')

// GET /api/external-events?city=leeds
// returns real events from ticketmaster near the specified city
const getExternalEvents = async (req, res) => {
  try {
    const city = req.query.city || 'leeds'
    const events = await fetchExternalEvents(city, 20)
    res.json(events)
  } catch (err) {
    console.error('getExternalEvents error:', err.message)
    res.status(500).json({ message: 'could not fetch external events' })
  }
}

// only trust these specific fields from the client - everything else is ignored
// without this someone could post any title/price/date they wanted
function sanitizeEvent(raw) {
  if (!raw || typeof raw !== 'object') return null

  const title = String(raw.title || '').trim().slice(0, 500)
  const id = String(raw.id || '').trim().slice(0, 100)
  const location = String(raw.location || '').trim().slice(0, 500)

  // price is capped at £10000 to stop someone passing absurd values
  // also clamp negatives to 0
  const price = Math.max(0, Math.min(parseFloat(raw.current_price) || 0, 10000))

  // date must be a parseable date string
  const date = raw.date && !isNaN(new Date(raw.date).getTime()) ? raw.date : null

  if (!title || !id || !date) return null

  return { id, title, date, location, current_price: price }
}

// POST /api/external-events/book
// creates a dummy booking for a ticketmaster event
// stores it in our db so the full booking flow works
const bookExternalEvent = async (req, res) => {
  const { event, quantity } = req.body
  const userId = req.user.id

  if (!event || !quantity) {
    return res.status(400).json({ message: 'event and quantity required' })
  }

  // cap the qty so someone cant pass a huge number
  if (quantity < 1 || quantity > 10) {
    return res.status(400).json({ message: 'quantity must be between 1 and 10' })
  }

  const safe = sanitizeEvent(event)
  if (!safe) {
    return res.status(400).json({ message: 'event data is missing or invalid' })
  }

  try {
    const totalPaid = safe.current_price * quantity
    const bookingRef = `EXT-${safe.id}-USR-${userId}-${Date.now()}`
    const qrDataUrl = await QRCode.toDataURL(bookingRef, { width: 200, margin: 2 })

    const result = await pool.query(
      `INSERT INTO external_bookings
       (user_id, external_event_id, event_title, event_date, event_location, quantity, total_paid, booking_ref, qr_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [userId, safe.id, safe.title, safe.date, safe.location, quantity, totalPaid, bookingRef,
       JSON.stringify({ ref: bookingRef, qr: qrDataUrl })]
    )

    // send confirmation email
    const user = await getUserById(userId)
    sendBookingConfirmation(user.email, user.name, safe.title, safe.date, safe.location, quantity, totalPaid, bookingRef)

    res.status(201).json({
      message: 'dummy booking confirmed',
      booking: result.rows[0],
      note: 'this is a simulated booking for demo purposes'
    })

  } catch (err) {
    console.error('bookExternalEvent error:', err.message)
    res.status(500).json({ message: 'booking failed' })
  }
}

// GET /api/external-events/my-bookings
const getMyExternalBookings = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM external_bookings WHERE user_id = $1 ORDER BY booked_at DESC',
      [req.user.id]
    )
    res.json(result.rows)
  } catch (err) {
    console.error('getMyExternalBookings error:', err.message)
    res.status(500).json({ message: 'could not fetch bookings' })
  }
}

module.exports = { getExternalEvents, bookExternalEvent, getMyExternalBookings }
