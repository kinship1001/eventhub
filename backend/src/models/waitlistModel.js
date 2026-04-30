const pool = require('./db')

// add user to waitlist
async function joinWaitlist(userId, eventId) {
  const result = await pool.query(
    `INSERT INTO waitlist (user_id, event_id)
     VALUES ($1, $2)
     RETURNING *`,
    [userId, eventId]
  )
  return result.rows[0]
}

// check if user is already on the waitlist
async function isOnWaitlist(userId, eventId) {
  const result = await pool.query(
    'SELECT * FROM waitlist WHERE user_id = $1 AND event_id = $2',
    [userId, eventId]
  )
  return result.rows[0]
}

// get waitlist position for a user
async function getWaitlistPosition(userId, eventId) {
  const result = await pool.query(
    `SELECT COUNT(*) AS position FROM waitlist
     WHERE event_id = $1 AND joined_at <= (
       SELECT joined_at FROM waitlist WHERE user_id = $2 AND event_id = $1
     )`,
    [eventId, userId]
  )
  return parseInt(result.rows[0].position)
}

// get total waitlist count for an event
async function getWaitlistCount(eventId) {
  const result = await pool.query(
    'SELECT COUNT(*) AS total FROM waitlist WHERE event_id = $1',
    [eventId]
  )
  return parseInt(result.rows[0].total)
}

// remove user from waitlist
async function leaveWaitlist(userId, eventId) {
  await pool.query(
    'DELETE FROM waitlist WHERE user_id = $1 AND event_id = $2',
    [userId, eventId]
  )
}

module.exports = { joinWaitlist, isOnWaitlist, getWaitlistPosition, getWaitlistCount, leaveWaitlist }
