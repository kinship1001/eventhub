const express = require('express')
const router = express.Router()

const { bookTicket, confirmPayment, getMyTickets } = require('../controllers/ticketController')
const { protect } = require('../middleware/authMiddleware')

// all ticket routes need a logged in user
router.post('/book', protect, bookTicket)
router.post('/confirm-payment', protect, confirmPayment)
router.get('/my-tickets', protect, getMyTickets)

module.exports = router
