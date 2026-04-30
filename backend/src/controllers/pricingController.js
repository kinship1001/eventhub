const {
  getUpcomingApprovedEvents,
  updateEventPrice,
  savePriceSnapshot,
  getEventById,
  getPriceHistory
} = require('../models/eventModel')
const { computePrice, recalculatePrices } = require('../services/pricingEngine')

// GET /api/admin/pricing - all upcoming events with their pricing breakdown
const getPricingOverview = async (req, res) => {
  try {
    const events = await getUpcomingApprovedEvents()

    const breakdown = await Promise.all(events.map(async (event) => {
      const ticketsSold = parseInt(event.tickets_sold) || 0
      const result = computePrice(event.base_price, event.capacity, ticketsSold, event.date)
      const history = await getPriceHistory(event.id)

      return {
        id: event.id,
        title: event.title,
        date: event.date,
        capacity: event.capacity,
        tickets_sold: ticketsSold,
        spots_left: event.capacity - ticketsSold,
        percent_sold: result.percent_sold,
        base_price: parseFloat(event.base_price),
        current_price: parseFloat(event.current_price),
        suggested_price: result.price,
        tier: result.tier,
        multiplier: result.total_multiplier,
        demand_multiplier: result.demand_multiplier,
        time_multiplier: result.time_multiplier,
        hours_until_event: result.hours_until_event,
        is_last_minute: result.hours_until_event > 0 && result.hours_until_event <= 24,
        price_history: history
      }
    }))

    res.json(breakdown)
  } catch (err) {
    console.error('getPricingOverview error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

// POST /api/admin/pricing/simulate - what would the price be at X tickets sold?
const simulateSale = async (req, res) => {
  const { event_id, simulate_sold } = req.body

  try {
    const event = await getEventById(event_id)
    if (!event) return res.status(404).json({ message: 'event not found' })

    const result = computePrice(event.base_price, event.capacity, simulate_sold, event.date)

    res.json({
      event_id,
      base_price: parseFloat(event.base_price),
      simulated_sold: simulate_sold,
      capacity: event.capacity,
      percent_sold: result.percent_sold.toFixed(1),
      simulated_price: result.price,
      tier: result.tier,
      multiplier: result.total_multiplier,
      demand_multiplier: result.demand_multiplier,
      time_multiplier: result.time_multiplier
    })
  } catch (err) {
    console.error('simulateSale error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

// POST /api/admin/pricing/force-update - recalc every event right now
const forceUpdate = async (req, res) => {
  try {
    await recalculatePrices()
    res.json({ message: 'pricing engine run complete - all event prices recalculated' })
  } catch (err) {
    console.error('forceUpdate error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

// POST /api/admin/pricing/override - bypass the algorithm and set a price by hand
const overridePrice = async (req, res) => {
  const { event_id, new_price } = req.body

  if (!event_id || new_price === undefined || new_price < 0) {
    return res.status(400).json({ message: 'event_id and new_price are required' })
  }

  try {
    const event = await getEventById(event_id)
    if (!event) return res.status(404).json({ message: 'event not found' })

    const ticketsSold = parseInt(event.tickets_sold) || 0
    const percentSold = event.capacity > 0 ? (ticketsSold / event.capacity) * 100 : 0

    await updateEventPrice(event_id, new_price)
    await savePriceSnapshot(event_id, new_price, percentSold)

    res.json({ message: `price manually set to £${new_price}`, event_id, new_price })
  } catch (err) {
    console.error('overridePrice error:', err.message)
    res.status(500).json({ message: 'server error' })
  }
}

module.exports = { getPricingOverview, simulateSale, forceUpdate, overridePrice }
