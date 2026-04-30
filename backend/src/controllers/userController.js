const bcrypt = require('bcryptjs')
const pool = require('../models/db')

// GET /api/users/profile
const getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    )
    res.json(result.rows[0])
  } catch (err) {
    console.error('getProfile error:', err.message)
    res.status(500).json({ message: 'could not fetch profile' })
  }
}

// PUT /api/users/profile
const updateProfile = async (req, res) => {
  const { name, currentPassword, newPassword } = req.body

  if (!name) {
    return res.status(400).json({ message: 'name is required' })
  }

  try {
    // if they want to change password, verify the current one first
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'current password is required to set a new one' })
      }

      const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id])
      const isMatch = await bcrypt.compare(currentPassword, result.rows[0].password_hash)

      if (!isMatch) {
        return res.status(400).json({ message: 'current password is incorrect' })
      }

      const hashed = await bcrypt.hash(newPassword, 10)
      await pool.query(
        'UPDATE users SET name = $1, password_hash = $2 WHERE id = $3',
        [name, hashed, req.user.id]
      )
    } else {
      // just updating name
      await pool.query('UPDATE users SET name = $1 WHERE id = $2', [name, req.user.id])
    }

    const updated = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [req.user.id]
    )

    res.json({ message: 'profile updated', user: updated.rows[0] })

  } catch (err) {
    console.error('updateProfile error:', err.message)
    res.status(500).json({ message: 'could not update profile' })
  }
}

module.exports = { getProfile, updateProfile }
