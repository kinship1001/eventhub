// stripe checkout integration
// flow: backend creates a session, redirects user to stripe-hosted page,
// stripe sends them back to /payment-success?session_id=xxx, frontend
// then asks the backend to verify the session and mark the ticket paid

const Stripe = require('stripe')

// lazy init - if STRIPE_SECRET_KEY isnt set we dont want the whole app to crash
// the auth/events flow still works without stripe, only paid bookings are blocked
let client = null
function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.includes('REPLACE_ME')) {
    throw new Error('STRIPE_SECRET_KEY not set - get a free test key at dashboard.stripe.com/test/apikeys')
  }
  if (!client) {
    client = new Stripe(process.env.STRIPE_SECRET_KEY)
  }
  return client
}

// build a checkout session for one event
// quantity goes through stripe so the user can see line item breakdown
async function createCheckoutSession({ event, quantity, unitPrice, userEmail, ticketId, frontendUrl }) {
  const stripe = getStripe()

  return stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: userEmail,
    line_items: [{
      price_data: {
        currency: 'gbp',
        product_data: {
          name: event.title,
          // shows the event date under the title on the stripe checkout page
          description: `${new Date(event.date).toLocaleDateString('en-GB')} - ${event.location || 'venue tbc'}`
        },
        // stripe uses the smallest currency unit (pence) so multiply by 100
        unit_amount: Math.round(unitPrice * 100)
      },
      quantity
    }],
    // ticketId tracks which pending row this session belongs to
    metadata: { ticketId: String(ticketId), eventId: String(event.id) },
    success_url: `${frontendUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${frontendUrl}/events/${event.id}?canceled=1`
  })
}

async function getCheckoutSession(sessionId) {
  const stripe = getStripe()
  return stripe.checkout.sessions.retrieve(sessionId)
}

module.exports = { createCheckoutSession, getCheckoutSession }
