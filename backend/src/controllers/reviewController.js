const { createReview, getReviewsByEvent, getUserReview, getAverageRating } = require('../models/reviewModel')
const { getUserTicketForEvent } = require('../models/ticketModel')

// POST /api/reviews/:eventId
const addReview = async (req, res) => {
  const { rating, comment } = req.body
  const userId = req.user.id
  const eventId = req.params.eventId

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'rating must be between 1 and 5' })
  }

  try {
    // user must have a ticket to leave a review
    const ticket = await getUserTicketForEvent(userId, eventId)
    if (!ticket) {
      return res.status(403).json({ message: 'you need to have booked this event to leave a review' })
    }

    // stop duplicate reviews
    const existing = await getUserReview(userId, eventId)
    if (existing) {
      return res.status(400).json({ message: 'you have already reviewed this event' })
    }

    const review = await createReview(userId, eventId, rating, comment)
    res.status(201).json({ message: 'review added', review })

  } catch (err) {
    console.error('addReview error:', err.message)
    res.status(500).json({ message: 'could not add review' })
  }
}

// GET /api/reviews/:eventId
const getReviews = async (req, res) => {
  try {
    const reviews = await getReviewsByEvent(req.params.eventId)
    const stats = await getAverageRating(req.params.eventId)
    res.json({ reviews, avg_rating: stats.avg_rating, total: stats.total })
  } catch (err) {
    console.error('getReviews error:', err.message)
    res.status(500).json({ message: 'could not fetch reviews' })
  }
}

module.exports = { addReview, getReviews }
