const pool = require('./db')

// supports filtering by category, search, price range and date range
async function getAllEvents({ category, search, minPrice, maxPrice, dateFrom, dateTo } = {}) {
  let query = `
    SELECT e.*, c.name AS category_name, u.name AS organiser_name,
    (SELECT COALESCE(SUM(t.quantity), 0) FROM tickets t WHERE t.event_id = e.id AND t.payment_status = 'paid') AS tickets_sold
    FROM events e
    LEFT JOIN categories c ON e.category_id = c.id
    LEFT JOIN users u ON e.organiser_id = u.id
    WHERE e.status = 'approved'
  `
  const params = []

  if (category) {
    params.push(category)
    query += ` AND c.name = $${params.length}`
  }
  if (search) {
    params.push(`%${search}%`)
    query += ` AND (e.title ILIKE $${params.length} OR e.description ILIKE $${params.length})`
  }
  if (minPrice !== undefined && minPrice !== '') {
    params.push(minPrice)
    query += ` AND e.current_price >= $${params.length}`
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    params.push(maxPrice)
    query += ` AND e.current_price <= $${params.length}`
  }
  if (dateFrom) {
    params.push(dateFrom)
    query += ` AND e.date >= $${params.length}`
  }
  if (dateTo) {
    params.push(dateTo)
    query += ` AND e.date <= $${params.length}`
  }

  query += ' ORDER BY e.date ASC'
  const result = await pool.query(query, params)
  return result.rows
}

async function getEventById(id) {
  const result = await pool.query(
    `SELECT e.*, c.name AS category_name, u.name AS organiser_name,
    (SELECT COALESCE(SUM(t.quantity), 0) FROM tickets t WHERE t.event_id = e.id AND t.payment_status = 'paid') AS tickets_sold
    FROM events e
    LEFT JOIN categories c ON e.category_id = c.id
    LEFT JOIN users u ON e.organiser_id = u.id
    WHERE e.id = $1`,
    [id]
  )
  return result.rows[0]
}

async function createEvent(data) {
  const { title, description, date, location, category_id, image_url, organiser_id, capacity, base_price, lat, lng } = data
  const result = await pool.query(
    `INSERT INTO events (title, description, date, location, category_id, image_url, organiser_id, capacity, base_price, current_price, lat, lng)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9, $10, $11) RETURNING *`,
    [title, description, date, location, category_id, image_url, organiser_id, capacity, base_price, lat, lng]
  )
  return result.rows[0]
}

async function updateEvent(id, data) {
  const { title, description, date, location, category_id, capacity, image_url, lat, lng } = data
  const result = await pool.query(
    `UPDATE events SET title=$1, description=$2, date=$3, location=$4,
     category_id=$5, capacity=$6, image_url=$7, lat=$8, lng=$9 WHERE id=$10 RETURNING *`,
    [title, description, date, location, category_id, capacity, image_url, lat, lng, id]
  )
  return result.rows[0]
}

async function deleteEvent(id) {
  await pool.query('DELETE FROM events WHERE id = $1', [id])
}

async function getEventsByOrganiser(organiserId) {
  const result = await pool.query(
    `SELECT e.*, c.name AS category_name,
    (SELECT COALESCE(SUM(t.quantity), 0) FROM tickets t WHERE t.event_id = e.id AND t.payment_status = 'paid') AS tickets_sold,
    (SELECT COALESCE(SUM(t.total_paid), 0) FROM tickets t WHERE t.event_id = e.id AND t.payment_status = 'paid') AS total_revenue
    FROM events e
    LEFT JOIN categories c ON e.category_id = c.id
    WHERE e.organiser_id = $1 ORDER BY e.created_at DESC`,
    [organiserId]
  )
  return result.rows
}

async function updateEventPrice(eventId, newPrice) {
  await pool.query('UPDATE events SET current_price = $1 WHERE id = $2', [newPrice, eventId])
}

async function getUpcomingApprovedEvents() {
  const result = await pool.query(
    `SELECT e.*,
    (SELECT COALESCE(SUM(t.quantity), 0) FROM tickets t WHERE t.event_id = e.id AND t.payment_status = 'paid') AS tickets_sold
    FROM events e WHERE e.status = 'approved' AND e.date > NOW()`
  )
  return result.rows
}

async function savePriceSnapshot(eventId, price, capacityPercent) {
  await pool.query(
    'INSERT INTO price_history (event_id, price, capacity_percent) VALUES ($1, $2, $3)',
    [eventId, price, capacityPercent]
  )
}

async function getPriceHistory(eventId) {
  const result = await pool.query(
    'SELECT price, capacity_percent, recorded_at FROM price_history WHERE event_id = $1 ORDER BY recorded_at ASC',
    [eventId]
  )
  return result.rows
}

async function getCategories() {
  const result = await pool.query('SELECT * FROM categories ORDER BY name ASC')
  return result.rows
}

// for admin charts
async function getPlatformStats() {
  const events = await pool.query('SELECT COUNT(*) AS total FROM events')
  const users = await pool.query('SELECT COUNT(*) AS total FROM users')
  const revenue = await pool.query(`SELECT COALESCE(SUM(total_paid), 0) AS total FROM tickets WHERE payment_status = 'paid'`)
  const tickets = await pool.query(`SELECT COALESCE(SUM(quantity), 0) AS total FROM tickets WHERE payment_status = 'paid'`)

  const byCategory = await pool.query(`
    SELECT c.name, COUNT(e.id) AS count
    FROM events e JOIN categories c ON e.category_id = c.id
    WHERE e.status = 'approved'
    GROUP BY c.name ORDER BY count DESC
  `)

  const recentBookings = await pool.query(`
    SELECT DATE(booked_at) AS date, COUNT(*) AS bookings, COALESCE(SUM(total_paid), 0) AS revenue
    FROM tickets WHERE payment_status = 'paid' AND booked_at >= NOW() - INTERVAL '30 days'
    GROUP BY DATE(booked_at) ORDER BY date ASC
  `)

  return {
    totalEvents: events.rows[0].total,
    totalUsers: users.rows[0].total,
    totalRevenue: revenue.rows[0].total,
    totalTickets: tickets.rows[0].total,
    byCategory: byCategory.rows,
    recentBookings: recentBookings.rows
  }
}

module.exports = {
  getAllEvents, getEventById, createEvent, updateEvent, deleteEvent,
  getEventsByOrganiser, updateEventPrice, getUpcomingApprovedEvents,
  savePriceSnapshot, getPriceHistory, getCategories, getPlatformStats
}
