const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { createUser, getUserByEmail } = require('../models/userModel')

// ---- REGISTER ----
const register = async (req, res) => {
  const { name, email, password, role } = req.body

  // make sure nothing is empty
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'all fields are required' })
  }

  // backend check too in case someone bypasses the frontend
  if (password.length < 6) {
    return res.status(400).json({ message: 'password must be at least 6 characters' })
  }

  try {
    // stop duplicate emails
    const existing = await getUserByEmail(email)
    if (existing) {
      return res.status(400).json({ message: 'email already in use' })
    }

    // 10 rounds is the standard, higher is slower but safer
    const hashed = await bcrypt.hash(password, 10)

    // dont let anyone register as admin from the frontend
    const assignedRole = role === 'organiser' ? 'organiser' : 'attendee'

    const newUser = await createUser(name, email, hashed, assignedRole)

    const token = makeToken(newUser.id, newUser.role)

    return res.status(201).json({
      message: 'registered successfully',
      token,
      user: newUser
    })

  } catch (err) {
    console.error('register error -', err.message)
    return res.status(500).json({ message: 'something went wrong, try again' })
  }
}

// ---- LOGIN ----
const login = async (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' })
  }

  try {
    const user = await getUserByEmail(email)

    // using same message for both cases so you cant tell which one failed
    if (!user) {
      return res.status(401).json({ message: 'invalid credentials' })
    }

    const passwordOk = await bcrypt.compare(password, user.password_hash)
    if (!passwordOk) {
      return res.status(401).json({ message: 'invalid credentials' })
    }

    const token = makeToken(user.id, user.role)

    return res.json({
      message: 'logged in',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    })

  } catch (err) {
    console.error('login error -', err.message)
    return res.status(500).json({ message: 'something went wrong, try again' })
  }
}

// pulled this out into a helper so i dont repeat it in register and login
function makeToken(userId, userRole) {
  return jwt.sign(
    { id: userId, role: userRole },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}

module.exports = { register, login }
