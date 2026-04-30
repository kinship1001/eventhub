const express = require('express')
const router = express.Router()
const { getAllEventsAdmin, approveEvent, getAllUsers, getStats, updateUserRole } = require('../controllers/adminController')
const { protect, adminOnly } = require('../middleware/authMiddleware')

router.get('/events', protect, adminOnly, getAllEventsAdmin)
router.put('/events/:id/approve', protect, adminOnly, approveEvent)
router.get('/users', protect, adminOnly, getAllUsers)
router.put('/users/:id/role', protect, adminOnly, updateUserRole)
router.get('/stats', protect, adminOnly, getStats)

module.exports = router
