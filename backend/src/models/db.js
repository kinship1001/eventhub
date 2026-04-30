const { Pool } = require('pg')
require('dotenv').config()

// pool handles multiple requests at once without queuing them up
// tried using a single client first but it caused issues so switched to pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
})

pool.connect((err) => {
  if (err) {
    console.error('couldnt connect to db:', err.message)
  } else {
    console.log('postgres connected')
  }
})

module.exports = pool
