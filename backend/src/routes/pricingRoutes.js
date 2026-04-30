const express = require('express')
const router = express.Router()
const { getPricingOverview, simulateSale, forceUpdate, overridePrice } = require('../controllers/pricingController')
const { protect, adminOnly } = require('../middleware/authMiddleware')

router.get('/', protect, adminOnly, getPricingOverview)
router.post('/simulate', protect, adminOnly, simulateSale)
router.post('/force-update', protect, adminOnly, forceUpdate)
router.post('/override', protect, adminOnly, overridePrice)

module.exports = router
