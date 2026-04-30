const pool = require('./db')

async function createTicket(userId, eventId, quantity, totalPaid, bookingRef, qrCode) {
  const result = await pool.query(
    `INSERT INTO tickets (user_id, event_id, quantity, total_paid, payment_status, qr_code)
     VALUES ($1, $2, $3, $4, 'paid', $5)
     RETURNING *`,
    [userId, eventId, quantity, totalPaid, JSON.stringify({ ref: bookingRef, qr: qrCode })]
  )
  return result.rows[0]
}

async function getTicketsByUser(userId) {
  // only return paid tickets - pending ones are mid-stripe-checkout and
  // shouldnt appear in My Tickets until they confirm
  const result = await pool.query(
    `SELECT t.*, e.title AS event_title, e.date AS event_date,
     e.location AS event_location, e.image_url,
     u.name AS organiser_name
     FROM tickets t
     JOIN events e ON t.event_id = e.id
     JOIN users u ON e.organiser_id = u.id
     WHERE t.user_id = $1 AND t.payment_status = 'paid'
     ORDER BY t.booked_at DESC`,
    [userId]
  )
  return result.rows
}

async function getUserTicketForEvent(userId, eventId) {
  const result = await pool.query(
    'SELECT * FROM tickets WHERE user_id = $1 AND event_id = $2 AND payment_status = $3',
    [userId, eventId, 'paid']
  )
  return result.rows[0]
}

async function getTicketCountForEvent(eventId) {
  const result = await pool.query(
    `SELECT COALESCE(SUM(quantity), 0) AS total
     FROM tickets WHERE event_id = $1 AND payment_status = 'paid'`,
    [eventId]
  )
  return parseInt(result.rows[0].total)
}

module.exports = { createTicket, getTicketsByUser, getUserTicketForEvent, getTicketCountForEvent }
