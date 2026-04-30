const pool = require('./db')

// insert a new user and return the safe fields only (no password)
async function createUser(name, email, hashedPassword, role) {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role`,
    [name, email, hashedPassword, role]
  )
  return result.rows[0]
}

// fetch user by email - mainly used during login
async function getUserByEmail(email) {
  const result = await pool.query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  )
  return result.rows[0]
}

// fetch user by id - used for the /me route
// dont include password_hash here
async function getUserById(id) {
  const result = await pool.query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
    [id]
  )
  return result.rows[0]
}

module.exports = { createUser, getUserByEmail, getUserById }
