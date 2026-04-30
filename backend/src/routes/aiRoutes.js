const express = require('express')
const router = express.Router()
const { generateEvent } = require('../controllers/aiController')
const { protect, organiserOnly } = require('../middleware/authMiddleware')

// only organisers can use the ai generator
router.post('/generate-event', protect, organiserOnly, generateEvent)

module.exports = router
