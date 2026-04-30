const jwt = require('jsonwebtoken')

// checks the token on protected routes and attaches user info to req
function protect(req, res, next) {
  const authHeader = req.headers['authorization']

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'you need to be logged in' })
  }

  // token comes after "Bearer "
  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded  // gives us req.user.id and req.user.role in controllers
    next()
  } catch (err) {
    return res.status(401).json({ message: 'token is expired or invalid, please log in again' })
  }
}

// use this on routes that only organisers should access
function organiserOnly(req, res, next) {
  const allowed = ['organiser', 'admin']
  if (!allowed.includes(req.user.role)) {
    return res.status(403).json({ message: 'only organisers can do this' })
  }
  next()
}

// admin only routes - like approving events
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'admin access only' })
  }
  next()
}

module.exports = { protect, organiserOnly, adminOnly }
