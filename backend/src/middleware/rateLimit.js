// simple in-memory rate limiter
// keeps a count per ip in a Map and resets after the time window expires
// not suitable for prod (a real app would use redis) but fine for stopping
// basic brute force on login/register locally

const buckets = new Map()

function rateLimit(maxRequests = 10, windowMs = 60 * 1000) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown'
    const now = Date.now()

    let bucket = buckets.get(ip)

    // first hit or the window has rolled over - start fresh
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs }
    }

    bucket.count++
    buckets.set(ip, bucket)

    if (bucket.count > maxRequests) {
      const waitSec = Math.ceil((bucket.resetAt - now) / 1000)
      return res.status(429).json({ message: `too many attempts, try again in ${waitSec} seconds` })
    }

    next()
  }
}

module.exports = { rateLimit }
