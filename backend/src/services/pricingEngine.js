const {
  getUpcomingApprovedEvents,
  updateEventPrice,
  savePriceSnapshot
} = require('../models/eventModel')

// dynamic pricing engine - the novel feature of this project
// runs every 15 mins via the scheduler and also after each booking
//
// the price is computed as a smooth continuous function rather than fixed tiers
// so two events at 65% sold dont both get the same flat 1.8x bump - one might
// be a week away and growing fast, one might be a day away and stalling
//
//     price = base_price x demand_factor x time_factor
//
// demand_factor: quadratic curve from 1.0x (empty) to 2.5x (full)
// time_factor:   <= 1.0 only when event is close AND undersold
//
// the tier label (Base Price / In Demand / Filling Up / High Demand /
// Last Minute Deal) is derived for the UI but doesnt drive the maths

// quadratic demand curve - price climbs slowly while there are still loads
// of seats, then accelerates as the event nears sellout
// at 50% sold the price is only ~1.4x base, at 80% its ~1.96x
function demandFactor(percentSold) {
  return 1 + 1.5 * Math.pow(percentSold, 2)
}

// time-decay factor - kicks in only within a week of the event AND only when
// the event isnt selling well. if you are 80% sold three hours before the
// event you dont need a discount, but if you are 20% sold three hours out
// you definitely do
function timeFactor(percentSold, hoursUntilEvent) {
  const ONE_WEEK_HOURS = 24 * 7

  if (hoursUntilEvent <= 0 || hoursUntilEvent > ONE_WEEK_HOURS) {
    return 1.0
  }

  // 0 a week away, 1 right at the event time
  const closeness = 1 - (hoursUntilEvent / ONE_WEEK_HOURS)

  // 0 if already 70% sold (no need to discount), 1 if completely empty
  const undersell = Math.max(0, (0.7 - percentSold) / 0.7)

  // worst case (empty event happening now) gives a 30% discount
  return 1 - (closeness * undersell * 0.3)
}

// turn percent sold + time remaining into a label for the UI
// matches the tiers shown on the admin pricing page
function tierLabel(percentSold, hoursUntilEvent) {
  if (hoursUntilEvent > 0 && hoursUntilEvent <= 24 && percentSold < 0.7) {
    return 'Last Minute Deal'
  }
  if (percentSold >= 0.8) return 'High Demand'
  if (percentSold >= 0.6) return 'Filling Up'
  if (percentSold >= 0.3) return 'In Demand'
  return 'Base Price'
}

// the main calculation - takes everything we know about an event and returns
// the suggested price plus the breakdown so the UI can show the multipliers
function computePrice(basePrice, capacity, ticketsSold, eventDate) {
  const cap = parseInt(capacity) || 0
  const sold = parseInt(ticketsSold) || 0
  const percentSold = cap > 0 ? Math.min(1, sold / cap) : 0
  const hoursUntilEvent = (new Date(eventDate) - new Date()) / (1000 * 60 * 60)

  const demand = demandFactor(percentSold)
  const time = timeFactor(percentSold, hoursUntilEvent)

  const total = demand * time
  const price = Math.round(parseFloat(basePrice) * total * 100) / 100

  return {
    price,
    demand_multiplier: Math.round(demand * 1000) / 1000,
    time_multiplier: Math.round(time * 1000) / 1000,
    total_multiplier: Math.round(total * 1000) / 1000,
    percent_sold: Math.round(percentSold * 1000) / 10,
    hours_until_event: Math.round(hoursUntilEvent),
    tier: tierLabel(percentSold, hoursUntilEvent)
  }
}

// recalculate every upcoming approved event - the scheduler hits this every 15 mins
async function recalculatePrices() {
  try {
    const events = await getUpcomingApprovedEvents()

    for (const event of events) {
      const ticketsSold = parseInt(event.tickets_sold) || 0
      const result = computePrice(event.base_price, event.capacity, ticketsSold, event.date)

      // skip the db write if the price didnt actually change
      if (result.price !== parseFloat(event.current_price)) {
        await updateEventPrice(event.id, result.price)
        await savePriceSnapshot(event.id, result.price, result.percent_sold)
        console.log(`price updated for event ${event.id}: £${result.price} (${result.percent_sold.toFixed(1)}% sold, ${result.total_multiplier}x)`)
      }
    }
  } catch (err) {
    console.error('pricing engine error:', err.message)
  }
}

// called after a booking so the new price reflects in the same response
async function recalculateSingleEvent(event, ticketsSold) {
  try {
    const result = computePrice(event.base_price, event.capacity, ticketsSold, event.date)
    await updateEventPrice(event.id, result.price)
    await savePriceSnapshot(event.id, result.price, result.percent_sold)
    return result.price
  } catch (err) {
    console.error('single event pricing error:', err.message)
  }
}

module.exports = {
  recalculatePrices,
  recalculateSingleEvent,
  computePrice,
  demandFactor,
  timeFactor,
  tierLabel
}
