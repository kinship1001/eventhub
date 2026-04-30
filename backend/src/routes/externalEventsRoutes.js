const express = require('express')
const router = express.Router()
const { getExternalEvents, bookExternalEvent, getMyExternalBookings } = require('../controllers/externalEventsController')
const { protect } = require('../middleware/authMiddleware')

// public - anyone can browse real events
router.get('/', getExternalEvents)

// protected - must be logged in to book
router.post('/book', protect, bookExternalEvent)
router.get('/my-bookings', protect, getMyExternalBookings)

module.exports = router
