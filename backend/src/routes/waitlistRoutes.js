const express = require('express')
const router = express.Router()

const { join, leave, getStatus } = require('../controllers/waitlistController')
const { protect } = require('../middleware/authMiddleware')

router.post('/:eventId/join', protect, join)
router.delete('/:eventId/leave', protect, leave)
router.get('/:eventId/status', protect, getStatus)

module.exports = router
