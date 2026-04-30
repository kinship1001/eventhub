const { recalculatePrices } = require('../services/pricingEngine')
const pool = require('../models/db')

// runs the pricing engine and a small cleanup every 15 minutes
// using setInterval instead of a cron library to keep dependencies minimal
// 15 mins = 15 * 60 * 1000 milliseconds

// delete pending bookings older than 30 minutes - these are abandoned
// stripe checkout sessions where the user never paid, the row would just
// sit there forever otherwise. real charges are 'paid' so theyre safe
async function cleanupStalePending() {
  try {
    const res = await pool.query(
      `DELETE FROM tickets
       WHERE payment_status = 'pending' AND booked_at < NOW() - INTERVAL '30 minutes'`
    )
    if (res.rowCount > 0) {
      console.log(`cleaned up ${res.rowCount} abandoned pending bookings`)
    }
  } catch (err) {
    console.error('pending cleanup error:', err.message)
  }
}

function startScheduler() {
  console.log('scheduler started - pricing recalc + pending cleanup every 15 minutes')

  // run once straight away when server starts
  recalculatePrices()
  cleanupStalePending()

  // then keep running every 15 mins
  setInterval(() => {
    console.log('running scheduled price recalculation...')
    recalculatePrices()
    cleanupStalePending()
  }, 15 * 60 * 1000)
}

module.exports = { startScheduler }
