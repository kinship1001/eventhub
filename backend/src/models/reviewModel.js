const pool = require('./db')

// add a review for an event
async function createReview(userId, eventId, rating, comment) {
  const result = await pool.query(
    `INSERT INTO reviews (user_id, event_id, rating, comment)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId, eventId, rating, comment]
  )
  return result.rows[0]
}

// get all reviews for an event
async function getReviewsByEvent(eventId) {
  const result = await pool.query(
    `SELECT r.*, u.name AS reviewer_name
     FROM reviews r
     JOIN users u ON r.user_id = u.id
     WHERE r.event_id = $1
     ORDER BY r.created_at DESC`,
    [eventId]
  )
  return result.rows
}

// check if user already reviewed this event
async function getUserReview(userId, eventId) {
  const result = await pool.query(
    'SELECT * FROM reviews WHERE user_id = $1 AND event_id = $2',
    [userId, eventId]
  )
  return result.rows[0]
}

// get average rating for an event
async function getAverageRating(eventId) {
  const result = await pool.query(
    'SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS total FROM reviews WHERE event_id = $1',
    [eventId]
  )
  return result.rows[0]
}

module.exports = { createReview, getReviewsByEvent, getUserReview, getAverageRating }
