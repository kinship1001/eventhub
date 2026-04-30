const axios = require('axios')

// ticketmaster discovery api - free tier allows 5000 calls per day
// docs: https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/

const TICKETMASTER_KEY = process.env.TICKETMASTER_API_KEY
const BASE_URL = 'https://app.ticketmaster.com/discovery/v2'

// city coordinates for the radius search
const CITY_COORDS = {
  leeds: { lat: 53.8008, lng: -1.5491 },
  london: { lat: 51.5074, lng: -0.1278 },
  manchester: { lat: 53.4808, lng: -2.2426 }
}

// fetch real events from ticketmaster near a city
async function fetchExternalEvents(city = 'leeds', size = 20) {
  if (!TICKETMASTER_KEY) {
    console.log('ticketmaster api key not set, skipping external events')
    return []
  }

  const coords = CITY_COORDS[city.toLowerCase()] || CITY_COORDS.leeds

  try {
    const res = await axios.get(`${BASE_URL}/events.json`, {
      params: {
        apikey: TICKETMASTER_KEY,
        latlong: `${coords.lat},${coords.lng}`,
        radius: 30,
        unit: 'miles',
        size,
        countryCode: 'GB',
        sort: 'date,asc',
        // only upcoming events
        startDateTime: new Date().toISOString().slice(0, 19) + 'Z'
      }
    })

    const events = res.data?._embedded?.events || []

    // map ticketmaster format to our event format
    return events.map(event => {
      const venue = event._embedded?.venues?.[0]
      const priceRange = event.priceRanges?.[0]
      const category = event.classifications?.[0]?.segment?.name || 'Entertainment'

      // get lat/lng from venue if available
      const lat = venue?.location?.latitude ? parseFloat(venue.location.latitude) : null
      const lng = venue?.location?.longitude ? parseFloat(venue.location.longitude) : null

      return {
        id: `tm_${event.id}`,  // prefix with tm_ so we know its external
        title: event.name,
        description: event.info || event.pleaseNote || `${event.name} at ${venue?.name || 'venue TBC'}`,
        date: event.dates?.start?.dateTime || event.dates?.start?.localDate,
        location: venue ? `${venue.name}, ${venue.city?.name || ''}` : 'Venue TBC',
        image_url: event.images?.find(img => img.ratio === '16_9' && img.width > 500)?.url || event.images?.[0]?.url || null,
        current_price: priceRange?.min || 0,
        base_price: priceRange?.min || 0,
        capacity: 1000,
        tickets_sold: 0,
        category_name: category,
        organiser_name: event.promoter?.name || 'External Organiser',
        status: 'approved',
        is_external: true,
        external_url: event.url,
        lat,
        lng
      }
    })

  } catch (err) {
    console.error('ticketmaster fetch error:', err.message)
    return []
  }
}

module.exports = { fetchExternalEvents }
