import React from 'react'
import { useNavigate } from 'react-router-dom'

// matches the tier logic in backend/src/services/pricingEngine.js
// only label something Last Minute Deal if its actually getting a discount
// (within 24h AND less than 70% sold) - otherwise its still High Demand
function getPriceLabel(event) {
  const sold = parseInt(event.tickets_sold) || 0
  const fraction = event.capacity > 0 ? sold / event.capacity : 0
  const percent = fraction * 100
  const hoursLeft = (new Date(event.date) - new Date()) / (1000 * 60 * 60)
  if (hoursLeft > 0 && hoursLeft <= 24 && fraction < 0.7) {
    return { text: 'Last Minute Deal', cls: 'lastminute' }
  }
  if (percent >= 80) return { text: 'High Demand', cls: 'high' }
  if (percent >= 60) return { text: 'Filling Up', cls: 'demand' }
  if (percent >= 30) return { text: 'In Demand', cls: 'demand' }
  return { text: 'Early Bird', cls: 'early' }
}

function EventCard({ event }) {
  const navigate = useNavigate()
  const label = getPriceLabel(event)
  const sold = parseInt(event.tickets_sold) || 0
  const capacityPercent = Math.round((sold / event.capacity) * 100)

  const formattedDate = new Date(event.date).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
  })

  return (
    <div className="event-card" onClick={() => navigate(`/events/${event.id}`)}>

      {/* image or emoji fallback */}
      {event.image_url ? (
        <img src={event.image_url} alt={event.title} className="event-card-img" style={{ display: 'block' }} />
      ) : (
        <div className="event-card-img">🎉</div>
      )}

      <div className="event-card-body">
        <div className="event-card-category">{event.category_name || 'Event'}</div>
        <div className="event-card-title">{event.title}</div>
        <div className="event-card-meta">📅 {formattedDate}</div>
        <div className="event-card-meta">📍 {event.location || 'Location TBC'}</div>
        <div className="event-card-meta">👤 {event.organiser_name}</div>

        {/* capacity bar */}
        <div style={{ marginTop: '10px', marginBottom: '4px' }}>
          <div style={{ background: '#ebebeb', borderRadius: '4px', height: '5px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${capacityPercent}%`,
              borderRadius: '4px',
              background: capacityPercent >= 80 ? '#ef4444' : capacityPercent >= 60 ? '#f59e0b' : '#2563eb'
            }} />
          </div>
          <span style={{ fontSize: '11px', color: '#aaa' }}>{capacityPercent}% full</span>
        </div>

        <div className="event-card-footer">
          <div>
            {parseFloat(event.current_price) === 0 ? (
              <span className="event-price event-price-free">Free</span>
            ) : (
              <span className="event-price">£{parseFloat(event.current_price).toFixed(2)}</span>
            )}
          </div>
          <span className={`price-badge ${label.cls}`}>{label.text}</span>
        </div>
      </div>
    </div>
  )
}

export default EventCard
