const express = require('express')
const router = express.Router()

const { addReview, getReviews } = require('../controllers/reviewController')
const { protect } = require('../middleware/authMiddleware')

// get reviews for an event - public
router.get('/:eventId', getReviews)

// add review - must be logged in
router.post('/:eventId', protect, addReview)

module.exports = router
