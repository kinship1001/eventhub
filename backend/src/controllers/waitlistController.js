const { joinWaitlist, isOnWaitlist, getWaitlistPosition, getWaitlistCount, leaveWaitlist } = require('../models/waitlistModel')
const { getTicketCountForEvent } = require('../models/ticketModel')
const { getEventById } = require('../models/eventModel')

// POST /api/waitlist/:eventId/join
const join = async (req, res) => {
  const userId = req.user.id
  const eventId = req.params.eventId

  try {
    const event = await getEventById(eventId)
    if (!event) return res.status(404).json({ message: 'event not found' })

    // only allow joining waitlist if event is actually full
    const ticketsSold = await getTicketCountForEvent(eventId)
    if (ticketsSold < event.capacity) {
      return res.status(400).json({ message: 'event still has spots available, just book a ticket' })
    }

    // check not already on it
    const already = await isOnWaitlist(userId, eventId)
    if (already) {
      return res.status(400).json({ message: 'you are already on the waitlist' })
    }

    await joinWaitlist(userId, eventId)
    const position = await getWaitlistPosition(userId, eventId)

    res.status(201).json({
      message: 'added to waitlist',
      position
    })

  } catch (err) {
    console.error('join waitlist error:', err.message)
    res.status(500).json({ message: 'could not join waitlist' })
  }
}

// DELETE /api/waitlist/:eventId/leave
const leave = async (req, res) => {
  try {
    await leaveWaitlist(req.user.id, req.params.eventId)
    res.json({ message: 'removed from waitlist' })
  } catch (err) {
    console.error('leave waitlist error:', err.message)
    res.status(500).json({ message: 'could not leave waitlist' })
  }
}

// GET /api/waitlist/:eventId/status - check if current user is on waitlist
const getStatus = async (req, res) => {
  try {
    const entry = await isOnWaitlist(req.user.id, req.params.eventId)
    if (!entry) return res.json({ onWaitlist: false })

    const position = await getWaitlistPosition(req.user.id, req.params.eventId)
    const total = await getWaitlistCount(req.params.eventId)

    res.json({ onWaitlist: true, position, total })
  } catch (err) {
    console.error('waitlist status error:', err.message)
    res.status(500).json({ message: 'could not get waitlist status' })
  }
}

module.exports = { join, leave, getStatus }
