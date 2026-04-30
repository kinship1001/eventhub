const {
  getAllEvents, getEventById, createEvent, updateEvent,
  deleteEvent, getEventsByOrganiser, getPriceHistory, getCategories
} = require('../models/eventModel')
const { uploadImage } = require('../services/cloudinaryService')

// GET /api/events
const getEvents = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, dateFrom, dateTo } = req.query
    const events = await getAllEvents({ category, search, minPrice, maxPrice, dateFrom, dateTo })
    res.json(events)
  } catch (err) {
    console.error('getEvents error:', err.message)
    res.status(500).json({ message: 'could not fetch events' })
  }
}

// GET /api/events/:id
const getEvent = async (req, res) => {
  try {
    const event = await getEventById(req.params.id)
    if (!event) return res.status(404).json({ message: 'event not found' })
    res.json(event)
  } catch (err) {
    console.error('getEvent error:', err.message)
    res.status(500).json({ message: 'could not fetch event' })
  }
}

// form inputs come through as strings - turn empty strings into null
// otherwise postgres will throw on the decimal columns
function toNum(v) {
  if (v === undefined || v === null || v === '') return null
  const n = parseFloat(v)
  return isNaN(n) ? null : n
}

// POST /api/events
const addEvent = async (req, res) => {
  try {
    const { title, description, date, location, category_id, capacity, base_price, lat, lng } = req.body

    if (!title || !date || !capacity) {
      return res.status(400).json({ message: 'title, date and capacity are required' })
    }

    // handle image upload if a file was sent
    let image_url = null
    if (req.file) {
      // only upload if cloudinary is configured
      if (process.env.CLOUDINARY_CLOUD_NAME) {
        image_url = await uploadImage(req.file.buffer)
      }
    }

    const newEvent = await createEvent({
      title, description, date, location, category_id,
      image_url, organiser_id: req.user.id, capacity,
      base_price: base_price || 0,
      lat: toNum(lat),
      lng: toNum(lng)
    })

    res.status(201).json({ message: 'event created - waiting for admin approval', event: newEvent })
  } catch (err) {
    console.error('addEvent error:', err.message)
    res.status(500).json({ message: 'could not create event' })
  }
}

// PUT /api/events/:id
const editEvent = async (req, res) => {
  try {
    const event = await getEventById(req.params.id)
    if (!event) return res.status(404).json({ message: 'event not found' })

    if (event.organiser_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'you can only edit your own events' })
    }

    // handle new image upload if provided
    let image_url = event.image_url
    if (req.file && process.env.CLOUDINARY_CLOUD_NAME) {
      image_url = await uploadImage(req.file.buffer)
    }

    // keep existing coords if the edit form didnt include them
    const lat = req.body.lat !== undefined ? toNum(req.body.lat) : event.lat
    const lng = req.body.lng !== undefined ? toNum(req.body.lng) : event.lng

    const updated = await updateEvent(req.params.id, { ...req.body, image_url, lat, lng })
    res.json({ message: 'event updated', event: updated })
  } catch (err) {
    console.error('editEvent error:', err.message)
    res.status(500).json({ message: 'could not update event' })
  }
}

// DELETE /api/events/:id
const removeEvent = async (req, res) => {
  try {
    const event = await getEventById(req.params.id)
    if (!event) return res.status(404).json({ message: 'event not found' })

    if (event.organiser_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'you can only delete your own events' })
    }

    await deleteEvent(req.params.id)
    res.json({ message: 'event deleted' })
  } catch (err) {
    console.error('removeEvent error:', err.message)
    res.status(500).json({ message: 'could not delete event' })
  }
}

// GET /api/events/:id/price-history
const getPricing = async (req, res) => {
  try {
    const history = await getPriceHistory(req.params.id)
    res.json(history)
  } catch (err) {
    console.error('getPricing error:', err.message)
    res.status(500).json({ message: 'could not fetch price history' })
  }
}

// GET /api/organiser/events
const getMyEvents = async (req, res) => {
  try {
    const events = await getEventsByOrganiser(req.user.id)
    res.json(events)
  } catch (err) {
    console.error('getMyEvents error:', err.message)
    res.status(500).json({ message: 'could not fetch your events' })
  }
}

// GET /api/categories
const listCategories = async (req, res) => {
  try {
    const cats = await getCategories()
    res.json(cats)
  } catch (err) {
    console.error('listCategories error:', err.message)
    res.status(500).json({ message: 'could not fetch categories' })
  }
}

module.exports = { getEvents, getEvent, addEvent, editEvent, removeEvent, getPricing, getMyEvents, listCategories }
