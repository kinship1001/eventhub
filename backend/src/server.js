const express = require('express')
const cors = require('cors')
require('dotenv').config()

const authRoutes = require('./routes/authRoutes')
const eventRoutes = require('./routes/eventRoutes')
const adminRoutes = require('./routes/adminRoutes')
const ticketRoutes = require('./routes/ticketRoutes')
const reviewRoutes = require('./routes/reviewRoutes')
const waitlistRoutes = require('./routes/waitlistRoutes')
const userRoutes = require('./routes/userRoutes')
const externalEventsRoutes = require('./routes/externalEventsRoutes')
const pricingRoutes = require('./routes/pricingRoutes')
const aiRoutes = require('./routes/aiRoutes')

const { startScheduler } = require('./jobs/scheduler')

const app = express()

// only let the react frontend call the api - stops random sites from hitting it
// if deployed somewhere else just set FRONTEND_URL in .env
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000'
}))
app.use(express.json())

app.get('/', (req, res) => res.json({ message: 'server is running' }))

app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/admin/pricing', pricingRoutes)
app.use('/api/tickets', ticketRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/waitlist', waitlistRoutes)
app.use('/api/users', userRoutes)
app.use('/api/external-events', externalEventsRoutes)
app.use('/api/ai', aiRoutes)

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`running on port ${PORT}`)
  startScheduler()
})
