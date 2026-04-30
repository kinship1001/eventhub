import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import EventMap from '../components/EventMap'
import api from '../api/axios'

function ExternalEventDetailPage() {
  const { state } = useLocation()  // event passed via navigate state
  const { user } = useAuth()
  const navigate = useNavigate()

  const event = state?.event
  const [quantity, setQuantity] = useState(1)
  const [booking, setBooking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  if (!event) {
    navigate('/')
    return null
  }

  const handleBook = async () => {
    if (!user) { navigate('/login'); return }
    setBooking(true)
    setError('')
    setMessage('')

    try {
      await api.post('/external-events/book', { event, quantity })
      setMessage(`Booked ${quantity} ticket(s)! Check your email for confirmation. This is a simulated booking for demo purposes.`)
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed')
    } finally {
      setBooking(false)
    }
  }

  const totalCost = (parseFloat(event.current_price || 0) * quantity).toFixed(2)

  const formattedDate = event.date
    ? new Date(event.date).toLocaleDateString('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      })
    : 'Date TBC'

  const formattedTime = event.date
    ? new Date(event.date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className="event-detail">

      {/* event image */}
      {event.image_url ? (
        <img src={event.image_url} alt={event.title} className="event-detail-img" style={{ display: 'block' }} />
      ) : (
        <div className="event-detail-img">🎫</div>
      )}

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
        <span style={{ background: '#eff6ff', color: '#2563eb', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 600 }}>
          {event.category_name}
        </span>
        <span style={{ background: '#f0fdf4', color: '#16a34a', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 600 }}>
          🌐 Real Event
        </span>
      </div>

      <h1>{event.title}</h1>

      <div className="event-detail-meta">
        <span>📅 {formattedDate}{formattedTime ? ` at ${formattedTime}` : ''}</span>
        <span>📍 {event.location}</span>
        <span>👤 {event.organiser_name}</span>
      </div>

      <p className="event-detail-desc">{event.description}</p>

      {/* official link */}
      {event.external_url && (
        <a href={event.external_url} target="_blank" rel="noreferrer"
          style={{ display: 'inline-block', marginBottom: '24px', fontSize: '14px', color: '#2563eb' }}>
          View official listing on Ticketmaster →
        </a>
      )}

      {/* dummy booking box */}
      <div className="booking-box">
        <h3>Book Tickets</h3>

        <div style={{ background: '#fef9c3', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#92400e' }}>
          ⚠️ This is a real event but bookings here are simulated for demo purposes only. To actually attend, use the official Ticketmaster link above.
        </div>

        {message && <div className="form-success">{message}</div>}
        {error && <div className="form-error">{error}</div>}

        <div className="price-display">
          {parseFloat(event.current_price) === 0 ? 'Free' : `£${parseFloat(event.current_price).toFixed(2)}`}
        </div>
        <div className="price-label">per ticket (simulated price)</div>

        <div className="form-group" style={{ maxWidth: '160px', marginTop: '16px' }}>
          <label>Tickets</label>
          <select value={quantity} onChange={e => setQuantity(parseInt(e.target.value))}>
            {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>

        {parseFloat(event.current_price) > 0 && (
          <p style={{ marginBottom: '16px', fontSize: '15px', color: '#555' }}>
            Total: <strong>£{totalCost}</strong>
          </p>
        )}

        <button
          className="btn btn-primary"
          style={{ padding: '12px 32px', fontSize: '16px' }}
          onClick={handleBook}
          disabled={booking}
        >
          {booking ? 'Booking...' : 'Simulate Booking'}
        </button>
      </div>

      {/* map */}
      <EventMap
        lat={event.lat}
        lng={event.lng}
        title={event.title}
        location={event.location}
      />
    </div>
  )
}

export default ExternalEventDetailPage
