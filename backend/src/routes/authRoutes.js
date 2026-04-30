const express = require('express')
const router = express.Router()

const { register, login } = require('../controllers/authController')
const { protect } = require('../middleware/authMiddleware')
const { rateLimit } = require('../middleware/rateLimit')
const { getUserById } = require('../models/userModel')

// rate limit login and register so someone cant brute force passwords
// 5 register and 10 login attempts per minute per ip is plenty for a real user
const loginLimit = rateLimit(10, 60 * 1000)
const registerLimit = rateLimit(5, 60 * 1000)

// public routes
router.post('/register', registerLimit, register)
router.post('/login', loginLimit, login)

// protected - frontend hits this on load to restore the session
router.get('/me', protect, async (req, res) => {
  try {
    const user = await getUserById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: 'user not found' })
    }
    res.json(user)
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ message: 'server error' })
  }
})

module.exports = router
