const express = require('express')
const router = express.Router()
const { getEvents, getEvent, addEvent, editEvent, removeEvent, getPricing, getMyEvents, listCategories } = require('../controllers/eventController')
const { protect, organiserOnly } = require('../middleware/authMiddleware')
const { upload } = require('../services/cloudinaryService')

// public
router.get('/', getEvents)
router.get('/categories', listCategories)
router.get('/:id', getEvent)
router.get('/:id/price-history', getPricing)

// organiser - using upload.single for optional image
router.post('/', protect, organiserOnly, upload.single('image'), addEvent)
router.put('/:id', protect, organiserOnly, upload.single('image'), editEvent)
router.delete('/:id', protect, organiserOnly, removeEvent)
router.get('/organiser/my-events', protect, organiserOnly, getMyEvents)

module.exports = router
