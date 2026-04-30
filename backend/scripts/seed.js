// Seed realistic test data into eventdb
//
// Creates:
//   - 1 admin (Kinship Bhagat, kinshipbhagat@gmail.com)
//   - 4 organisers
//   - 10 attendees
//   - 10 events spanning every pricing tier (Base / In Demand / Filling Up / High Demand / Last Minute / Sold Out / Pending)
//   - tickets for each approved event so the percent-sold figures match the tiers
//   - reviews on a couple of events
//   - waitlist entries on the sold-out event
//   - price-history snapshots so the price chart on the detail page has data
//
// Re-runnable: clears existing data first (TRUNCATE ... RESTART IDENTITY CASCADE).
//
// Usage:
//   cd event-management-platform/backend
//   node scripts/seed.js

require('dotenv').config()
const path = require('path')
const bcrypt = require('bcryptjs')
const QRCode = require('qrcode')
const { Pool } = require('pg')

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

// -- helpers ----------------------------------------------------------------

function daysFromNow(days, hour = 19, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d
}

function hoursFromNow(hours) {
  const d = new Date()
  d.setHours(d.getHours() + hours)
  return d
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }
function pickN(arr, n) {
  const copy = [...arr]
  const out = []
  while (out.length < n && copy.length > 0) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0])
  }
  return out
}

async function makeQr(ref) {
  return JSON.stringify({
    ref,
    qr: await QRCode.toDataURL(ref, { width: 200, margin: 2 })
  })
}

// -- data --------------------------------------------------------------------

const DEFAULT_PASSWORD = 'password123'

const USERS = [
  // admin
  { name: 'Kinship Bhagat',  email: 'kinshipbhagat@gmail.com',     role: 'admin' },

  // organisers
  { name: 'Sarah Mitchell',  email: 'sarah.mitchell@leedstech.org', role: 'organiser' },
  { name: 'James Anderson',  email: 'james@northcomedy.co.uk',      role: 'organiser' },
  { name: 'Priya Sharma',    email: 'priya@yorkshireyoga.co.uk',    role: 'organiser' },
  { name: 'Marcus Chen',     email: 'marcus@craftbrews.uk',         role: 'organiser' },

  // attendees - mix of Indian and UK names, all on gmail
  { name: 'Aanya Patel',       email: 'aanya.patel@gmail.com',       role: 'attendee' },
  { name: 'Oliver Wright',     email: 'oliver.wright@gmail.com',     role: 'attendee' },
  { name: 'Priya Singh',       email: 'priya.singh@gmail.com',       role: 'attendee' },
  { name: 'Charlotte Harris',  email: 'charlotte.harris@gmail.com',  role: 'attendee' },
  { name: 'Arjun Sharma',      email: 'arjun.sharma@gmail.com',      role: 'attendee' },
  { name: 'Emma Thompson',     email: 'emma.thompson@gmail.com',     role: 'attendee' },
  { name: 'Rohan Kapoor',      email: 'rohan.kapoor@gmail.com',      role: 'attendee' },
  { name: 'Sophie Davies',     email: 'sophie.davies@gmail.com',     role: 'attendee' }
]

// Each event spec generates its own date/state
// `percent_sold` gives us the target tier; we'll insert tickets to match.
const EVENTS = [
  {
    title: 'Leeds Tech Meetup: AI in Production',
    description: 'A practical evening for software engineers and ML practitioners working with LLMs in production. Three lightning talks followed by structured roundtables on observability, evaluation, and cost control. Pizza and drinks included. Open to all experience levels.',
    organiser: 'sarah.mitchell@leedstech.org',
    category: 'Tech',
    date: daysFromNow(14, 18, 30),
    location: 'Duke Studios, 3 Sheaf Street, Leeds LS10 1HD',
    lat: 53.7944, lng: -1.5389,
    capacity: 30, base_price: 8.00,
    image_url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
    status: 'approved',
    percent_sold: 0.40   // 12/30 -> In Demand
  },
  {
    title: 'Northern Comedy Showcase',
    description: 'Five rising stand-up acts plus a headliner from the Edinburgh Fringe circuit. Late bar until midnight. Strictly 18+. Recent shows have sold out within a fortnight, so booking early is recommended.',
    organiser: 'james@northcomedy.co.uk',
    category: 'Comedy',
    date: daysFromNow(21, 20, 0),
    location: 'City Varieties Music Hall, Swan Street, Leeds LS1 6LW',
    lat: 53.7975, lng: -1.5417,
    capacity: 50, base_price: 12.00,
    image_url: 'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=800',
    status: 'approved',
    percent_sold: 0.82  // 41/50 -> High Demand
  },
  {
    title: 'Sunrise Yoga at Roundhay Park',
    description: 'Gentle outdoor flow led by RYT-500 instructor Priya Sharma. All levels welcome - mats and blocks provided. Meets at the Mansion Lawn at 7am. Tea and pastries afterwards. Cancelled in heavy rain (full refund).',
    organiser: 'priya@yorkshireyoga.co.uk',
    category: 'Other',
    date: daysFromNow(13, 7, 0),
    location: 'Mansion Lawn, Roundhay Park, Leeds LS8 2HH',
    lat: 53.8333, lng: -1.5018,
    capacity: 20, base_price: 6.00,
    image_url: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=800',
    status: 'approved',
    percent_sold: 0.60  // 12/20 -> Filling Up
  },
  {
    title: 'Yorkshire Craft Beer Festival 2026',
    description: 'Over 60 independent breweries from across Yorkshire and the North. Festival glass and three drink tokens included. Street food traders on site. Live folk music from 4pm. Designated drivers welcome - soft drinks free with proof.',
    organiser: 'marcus@craftbrews.uk',
    category: 'Food & Drink',
    date: daysFromNow(28, 14, 0),
    location: 'Yorkshire Showground, Railway Road, Harrogate HG2 8NZ',
    lat: 53.9908, lng: -1.5286,
    capacity: 50, base_price: 25.00,
    image_url: 'https://images.unsplash.com/photo-1532634922-8fe0b757fb13?w=800',
    status: 'approved',
    percent_sold: 0.76  // 38/50 -> Filling Up
  },
  {
    title: 'Indie Film Night: Spring Selection',
    description: 'A curated programme of three short films and one feature, themed around urban loneliness and recovery. Q&A with director Hannah Greaves after the feature. Vegan ice cream available.',
    organiser: 'sarah.mitchell@leedstech.org',
    category: 'Arts',
    date: daysFromNow(5, 19, 30),
    location: 'Hyde Park Picture House, 73 Brudenell Road, Leeds LS6 1JD',
    lat: 53.8141, lng: -1.5631,
    capacity: 30, base_price: 8.50,
    image_url: 'https://images.unsplash.com/photo-1489599208693-1d80acaf6e1e?w=800',
    status: 'approved',
    percent_sold: 0.23  // 7/30 -> Base Price
  },
  {
    title: 'Startup Founders Networking - Leeds Edition',
    description: 'Monthly meetup for early-stage founders in the Leeds City Region. Three lightning intros, structured 1:1 speed-meet rounds, and an open bar. Pre-seed and seed-stage founders only please. Bring 5 business cards or your equivalent.',
    organiser: 'sarah.mitchell@leedstech.org',
    category: 'Networking',
    date: daysFromNow(14, 18, 0),
    location: 'Aire Building, 6 Aire Street, Leeds LS1 4PR',
    lat: 53.7944, lng: -1.5489,
    capacity: 25, base_price: 15.00,
    image_url: 'https://images.unsplash.com/photo-1560439514-4e9645039924?w=800',
    status: 'approved',
    percent_sold: 0.76  // 19/25 -> Filling Up
  },
  {
    title: 'Live Jazz Night at The Wardrobe',
    description: 'Headlining the Sam Watts Quartet, with support from local trio Three Owls. Late food menu until 10pm. Tables of four can be reserved with the booking - select Group of 4 at checkout.',
    organiser: 'james@northcomedy.co.uk',
    category: 'Music',
    date: daysFromNow(4, 20, 30),
    location: 'The Wardrobe, 6 St Peters Buildings, Leeds LS9 8AH',
    lat: 53.7964, lng: -1.5333,
    capacity: 40, base_price: 10.00,
    image_url: 'https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=800',
    status: 'approved',
    percent_sold: 0.52  // 21/40 -> In Demand
  },
  {
    title: 'Sunday Football League: Headingley Hawks vs Yorkshire Dales FC',
    description: 'Sunday League fixture - Headingley Hawks at home against league leaders Yorkshire Dales FC. Hawks need a result to stay in promotion contention. Family stand and away end available. Hot drinks at half-time.',
    organiser: 'james@northcomedy.co.uk',
    category: 'Sports',
    date: daysFromNow(6, 14, 30),
    location: 'Headingley Stadium, St Michaels Lane, Leeds LS6 3BR',
    lat: 53.8181, lng: -1.5817,
    capacity: 80, base_price: 5.00,
    image_url: 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=800',
    status: 'approved',
    percent_sold: 0.13  // 10/80 -> Base Price (early bird)
  },
  {
    title: 'Pottery Workshop: Beginners Welcome',
    description: 'Two-hour wheel-throwing introduction with master potter Ben Stark. Make a small bowl or vase - take home after firing (collection two weeks later). All materials, aprons and refreshments included. No experience needed.',
    organiser: 'priya@yorkshireyoga.co.uk',
    category: 'Arts',
    date: daysFromNow(3, 18, 0),
    location: 'Leeds Pottery Studio, 14 Hunslet Road, Leeds LS10 1JQ',
    lat: 53.7869, lng: -1.5417,
    capacity: 8, base_price: 45.00,
    image_url: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800',
    status: 'approved',
    percent_sold: 1.00  // 8/8 -> Sold Out (waitlist active)
  },
  {
    title: 'Tomorrow Night: Acoustic Open Mic',
    description: 'Last-minute acoustic open mic at The Brudenell. Five-minute slots, sign up on arrival. Friendly room, decent PA, very supportive crowd. Free entry not yet confirmed for performers.',
    organiser: 'james@northcomedy.co.uk',
    category: 'Music',
    date: hoursFromNow(20),  // within 24 hours
    location: 'The Brudenell Social Club, 33 Queens Road, Leeds LS6 1NY',
    lat: 53.8181, lng: -1.5631,
    capacity: 20, base_price: 5.00,
    image_url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800',
    status: 'approved',
    percent_sold: 0.20  // 4/20 + within 24h -> Last Minute Deal
  },
  // pending - waiting for admin approval
  {
    title: 'Underground Drum Circle',
    description: 'Monthly improvised drum circle in a hidden basement venue. BYO percussion. Loose-flow facilitation by drummer Olu Fela.',
    organiser: 'priya@yorkshireyoga.co.uk',
    category: 'Music',
    date: daysFromNow(10, 20, 0),
    location: 'Hidden basement, address sent on confirmation, Leeds',
    lat: 53.8008, lng: -1.5491,
    capacity: 50, base_price: 7.00,
    image_url: 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=800',
    status: 'pending',
    percent_sold: 0
  }
]

// Reviews to drop on a couple of approved events
const REVIEWS = [
  { event: 'Leeds Tech Meetup: AI in Production', user: 'emma.thompson@gmail.com', rating: 5,
    comment: 'Genuinely useful talks - the observability one was the best I have seen on the topic. Will be back next month.' },
  { event: 'Leeds Tech Meetup: AI in Production', user: 'aanya.patel@gmail.com', rating: 4,
    comment: 'Great atmosphere, mixed signal on the talks (one was a bit sales-pitchy) but the roundtables were excellent.' },
  { event: 'Northern Comedy Showcase',           user: 'oliver.wright@gmail.com', rating: 5,
    comment: 'Best £12 I have spent in months. The headliner was on top form and the new acts were all worth seeing.' },
  { event: 'Northern Comedy Showcase',           user: 'sophie.davies@gmail.com', rating: 4,
    comment: 'Solid line-up, room could have been a touch warmer but a minor complaint. The drinks queue was efficient.' },
  { event: 'Live Jazz Night at The Wardrobe',     user: 'priya.singh@gmail.com',     rating: 5,
    comment: 'Sam Watts on the keys was sublime. The supporting trio were a perfect warm-up. Recommend the group-of-4 booking.' },
  { event: 'Sunrise Yoga at Roundhay Park',       user: 'arjun.sharma@gmail.com',  rating: 5,
    comment: 'Beautiful setting, properly gentle pace, no pressure to push. Priya is an excellent teacher.' }
]

// -- main --------------------------------------------------------------------

async function main() {
  console.log('Connecting to database...')
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    console.log('Clearing existing data (TRUNCATE ... RESTART IDENTITY CASCADE)...')
    await client.query(`
      TRUNCATE TABLE
        external_bookings,
        waitlist,
        price_history,
        reviews,
        tickets,
        events,
        users
      RESTART IDENTITY CASCADE
    `)

    // --- users ---
    console.log(`Inserting ${USERS.length} users...`)
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10)
    const userIdByEmail = {}
    for (const u of USERS) {
      const r = await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [u.name, u.email, passwordHash, u.role]
      )
      userIdByEmail[u.email] = r.rows[0].id
      console.log(`  + ${u.role.padEnd(9)} ${u.email.padEnd(40)} (id ${r.rows[0].id})`)
    }

    // --- categories: read existing (the schema seeds them with ON CONFLICT) ---
    const catRes = await client.query('SELECT id, name FROM categories')
    const catIdByName = {}
    for (const c of catRes.rows) catIdByName[c.name] = c.id

    // --- events ---
    console.log(`Inserting ${EVENTS.length} events...`)
    const eventByTitle = {}
    for (const e of EVENTS) {
      const orgId = userIdByEmail[e.organiser]
      const catId = catIdByName[e.category]
      if (!orgId || !catId) throw new Error(`bad organiser/category for ${e.title}`)

      const r = await client.query(
        `INSERT INTO events (title, description, date, location, category_id, image_url,
                             organiser_id, capacity, base_price, current_price, lat, lng, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9, $10, $11, $12)
         RETURNING id, capacity, base_price, current_price`,
        [e.title, e.description, e.date, e.location, catId, e.image_url,
         orgId, e.capacity, e.base_price, e.lat, e.lng, e.status]
      )
      eventByTitle[e.title] = { ...r.rows[0], spec: e }
      console.log(`  + ${e.status.padEnd(8)} ${e.title}`)
    }

    // --- tickets, sized to match the percent_sold targets ---
    console.log('Inserting tickets to match each event\'s tier target...')
    const attendeeEmails = USERS.filter(u => u.role === 'attendee').map(u => u.email)

    let totalTickets = 0
    for (const [title, ev] of Object.entries(eventByTitle)) {
      if (ev.spec.status !== 'approved') continue
      const target = Math.round(ev.spec.percent_sold * ev.capacity)
      if (target === 0) continue

      // Spread across attendees so several show in My Tickets later.
      // Quantities of 1 or 2 mostly, occasional 3.
      let placed = 0
      let pickerIdx = 0
      const shuffled = [...attendeeEmails].sort(() => Math.random() - 0.5)

      while (placed < target) {
        const email = shuffled[pickerIdx % shuffled.length]
        pickerIdx++
        const remaining = target - placed
        const qty = Math.min(remaining, [1, 1, 1, 2, 2, 3][Math.floor(Math.random() * 6)])
        const userId = userIdByEmail[email]
        const totalPaid = parseFloat(ev.spec.base_price) * qty
        const ref = `EVT-${ev.id}-USR-${userId}-${Date.now()}-${Math.floor(Math.random() * 9999)}`
        const qrJson = await makeQr(ref)

        // Stagger booked_at backwards so the price history makes sense
        const daysAgo = Math.floor(Math.random() * 21) + 1
        const bookedAt = new Date()
        bookedAt.setDate(bookedAt.getDate() - daysAgo)

        await client.query(
          `INSERT INTO tickets (user_id, event_id, quantity, total_paid, payment_status, qr_code, booked_at)
           VALUES ($1, $2, $3, $4, 'paid', $5, $6)`,
          [userId, ev.id, qty, totalPaid, qrJson, bookedAt]
        )
        placed += qty
        totalTickets++
      }
    }
    console.log(`  + ${totalTickets} tickets inserted`)

    // --- recompute current_price using the same formula the engine uses, ---
    // --- so listings show the right price immediately.                   ---
    console.log('Recomputing current_price for every approved event...')
    function demandFactor(p) { return 1 + 1.5 * p * p }
    function timeFactor(p, h) {
      const W = 24 * 7
      if (h <= 0 || h > W) return 1
      const closeness = 1 - (h / W)
      const undersell = Math.max(0, (0.7 - p) / 0.7)
      return 1 - (closeness * undersell * 0.3)
    }

    for (const ev of Object.values(eventByTitle)) {
      if (ev.spec.status !== 'approved') continue
      const r = await client.query(
        `SELECT COALESCE(SUM(quantity), 0) AS total FROM tickets
         WHERE event_id = $1 AND payment_status = 'paid'`, [ev.id]
      )
      const sold = parseInt(r.rows[0].total)
      const p = ev.capacity > 0 ? Math.min(1, sold / ev.capacity) : 0
      const h = (new Date(ev.spec.date) - new Date()) / (1000 * 60 * 60)
      const newPrice = Math.round(parseFloat(ev.spec.base_price) * demandFactor(p) * timeFactor(p, h) * 100) / 100
      await client.query('UPDATE events SET current_price = $1 WHERE id = $2', [newPrice, ev.id])
    }

    // --- price_history snapshots so the chart on the detail page has data ---
    console.log('Inserting price_history snapshots for the chart...')
    let historyRows = 0
    for (const ev of Object.values(eventByTitle)) {
      if (ev.spec.status !== 'approved') continue
      const finalSold = Math.round(ev.spec.percent_sold * ev.capacity)
      if (finalSold === 0) continue

      // 6 snapshots: from listing day (price = base) to now (current price)
      const snapshots = 6
      for (let i = 0; i < snapshots; i++) {
        const t = (i + 1) / snapshots                 // 1/6 ... 6/6
        const soldAtSnapshot = Math.round(finalSold * t)
        const pAt = soldAtSnapshot / ev.capacity
        const hAt = ((new Date(ev.spec.date) - new Date()) / (1000 * 60 * 60))
                  + (snapshots - i) * 24 * 3            // earlier snapshots had more hours-til-event
        const priceAt = Math.round(parseFloat(ev.spec.base_price) * demandFactor(pAt) * timeFactor(pAt, hAt) * 100) / 100
        const recordedAt = new Date()
        recordedAt.setDate(recordedAt.getDate() - (snapshots - i) * 3)
        await client.query(
          `INSERT INTO price_history (event_id, price, capacity_percent, recorded_at)
           VALUES ($1, $2, $3, $4)`,
          [ev.id, priceAt, +(pAt * 100).toFixed(2), recordedAt]
        )
        historyRows++
      }
    }
    console.log(`  + ${historyRows} price-history snapshots`)

    // --- reviews ---
    console.log(`Inserting ${REVIEWS.length} reviews...`)
    for (const r of REVIEWS) {
      const ev = eventByTitle[r.event]
      const userId = userIdByEmail[r.user]
      // ensure the user has a paid ticket so the review check would pass
      const t = await client.query(
        `SELECT id FROM tickets WHERE user_id = $1 AND event_id = $2 AND payment_status = 'paid' LIMIT 1`,
        [userId, ev.id]
      )
      if (t.rows.length === 0) {
        // give them a comp ticket so the review is valid in the controllers eyes
        const ref = `EVT-${ev.id}-USR-${userId}-${Date.now()}-comp`
        const qrJson = await makeQr(ref)
        await client.query(
          `INSERT INTO tickets (user_id, event_id, quantity, total_paid, payment_status, qr_code)
           VALUES ($1, $2, 1, $3, 'paid', $4)`,
          [userId, ev.id, ev.spec.base_price, qrJson]
        )
      }
      await client.query(
        `INSERT INTO reviews (user_id, event_id, rating, comment)
         VALUES ($1, $2, $3, $4)`,
        [userId, ev.id, r.rating, r.comment]
      )
      console.log(`  + ${r.rating}* "${r.event}" by ${r.user}`)
    }

    // --- waitlist on the sold-out pottery workshop ---
    console.log('Inserting waitlist entries on the sold-out event...')
    const sold = eventByTitle['Pottery Workshop: Beginners Welcome']
    const waitlistAttendees = pickN(attendeeEmails, 4)
    for (const email of waitlistAttendees) {
      await client.query(
        `INSERT INTO waitlist (user_id, event_id) VALUES ($1, $2)`,
        [userIdByEmail[email], sold.id]
      )
    }
    console.log(`  + ${waitlistAttendees.length} on the waitlist`)

    await client.query('COMMIT')

    // --- summary ---
    console.log('')
    console.log('Seed complete.')
    console.log('')
    console.log(`Login - default password for every user: ${DEFAULT_PASSWORD}`)
    console.log('')
    console.log('Admin:    kinshipbhagat@gmail.com')
    console.log('Organisers:')
    USERS.filter(u => u.role === 'organiser').forEach(u => console.log(`          ${u.email}  (${u.name})`))
    console.log('Attendees: 10 accounts under @example.com')
    console.log('')
    console.log('Frontend: http://localhost:3000')
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Seed failed:', err)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

main()
