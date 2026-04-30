const pool = require('../models/db')
const { getPlatformStats } = require('../models/eventModel')

const getAllEventsAdmin = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, c.name AS category_name, u.name AS organiser_name
       FROM events e
       LEFT JOIN categories c ON e.category_id = c.id
       LEFT JOIN users u ON e.organiser_id = u.id
       ORDER BY e.created_at DESC`
    )
    res.json(result.rows)
  } catch (err) {
    console.error('admin getEvents error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

const approveEvent = async (req, res) => {
  try {
    const { status } = req.body
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'status must be approved or rejected' })
    }
    const result = await pool.query(
      'UPDATE events SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    )
    if (result.rows.length === 0) return res.status(404).json({ message: 'event not found' })
    res.json({ message: `event ${status}`, event: result.rows[0] })
  } catch (err) {
    console.error('approveEvent error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

const getAllUsers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    )
    res.json(result.rows)
  } catch (err) {
    console.error('getAllUsers error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

// PUT /api/admin/users/:id/role
const updateUserRole = async (req, res) => {
  const { role } = req.body
  const targetId = parseInt(req.params.id)

  if (!['attendee', 'organiser', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'role must be attendee, organiser or admin' })
  }

  // stop admin from changing their own role by accident
  if (targetId === req.user.id) {
    return res.status(400).json({ message: 'you cannot change your own role' })
  }

  try {
    const result = await pool.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role',
      [role, targetId]
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'user not found' })
    }
    res.json({ message: 'role updated', user: result.rows[0] })
  } catch (err) {
    console.error('updateUserRole error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

// GET /api/admin/stats - for the charts dashboard
const getStats = async (req, res) => {
  try {
    const stats = await getPlatformStats()
    res.json(stats)
  } catch (err) {
    console.error('getStats error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

module.exports = { getAllEventsAdmin, approveEvent, getAllUsers, getStats, updateUserRole }
