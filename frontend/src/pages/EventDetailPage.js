import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ReviewsSection from '../components/ReviewsSection'
import PriceHistoryChart from '../components/PriceHistoryChart'
import EventMap from '../components/EventMap'
import api from '../api/axios'

// matches the tier logic in backend/src/services/pricingEngine.js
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

function EventDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [booking, setBooking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [waitlistStatus, setWaitlistStatus] = useState({ onWaitlist: false, position: null })
  const [waitlistLoading, setWaitlistLoading] = useState(false)

  useEffect(() => { fetchEvent() }, [id])
  useEffect(() => { if (user) fetchWaitlistStatus() }, [user, id])

  const fetchEvent = async () => {
    try {
      const res = await api.get(`/events/${id}`)
      setEvent(res.data)
    } catch (err) {
      console.error('could not load event')
    } finally {
      setLoading(false)
    }
  }

  const fetchWaitlistStatus = async () => {
    try {
      const res = await api.get(`/waitlist/${id}/status`)
      setWaitlistStatus(res.data)
    } catch (err) {}
  }

  const handleBook = async () => {
    if (!user) { navigate('/login'); return }
    setBooking(true)
    setError('')
    setMessage('')
    try {
      const res = await api.post('/tickets/book', { event_id: id, quantity })

      // paid event - backend returned a stripe checkout url so we redirect there
      // user pays on stripes hosted page and lands back on /payment-success
      if (res.data.checkout_url) {
        window.location.href = res.data.checkout_url
        return
      }

      // free event - already booked
      setMessage(`Booked ${quantity} ticket(s) successfully! Check your email for confirmation.`)
      fetchEvent()
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed')
    } finally {
      setBooking(false)
    }
  }

  const handleJoinWaitlist = async () => {
    if (!user) { navigate('/login'); return }
    setWaitlistLoading(true)
    try {
      const res = await api.post(`/waitlist/${id}/join`)
      setWaitlistStatus({ onWaitlist: true, position: res.data.position })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not join waitlist')
    } finally {
      setWaitlistLoading(false)
    }
  }

  const handleLeaveWaitlist = async () => {
    setWaitlistLoading(true)
    try {
      await api.delete(`/waitlist/${id}/leave`)
      setWaitlistStatus({ onWaitlist: false, position: null })
    } catch (err) {
      setError('Could not leave waitlist')
    } finally {
      setWaitlistLoading(false)
    }
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <div className="loading">Loading event...</div>
  if (!event) return <div className="loading">Event not found</div>

  const label = getPriceLabel(event)
  const ticketsSold = parseInt(event.tickets_sold) || 0
  const spotsLeft = event.capacity - ticketsSold
  const isFull = spotsLeft <= 0
  const totalCost = (parseFloat(event.current_price) * quantity).toFixed(2)
  const capacityPercent = Math.round((ticketsSold / event.capacity) * 100)

  const formattedDate = new Date(event.date).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })
  const formattedTime = new Date(event.date).toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit'
  })

  return (
    <div className="event-detail">

      {/* event image - shows cloudinary image or fallback */}
      {event.image_url ? (
        <img src={event.image_url} alt={event.title} className="event-detail-img" style={{ display: 'block' }} />
      ) : (
        <div className="event-detail-img">🎉</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ background: '#eff6ff', color: '#2563eb', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 600 }}>
            {event.category_name}
          </span>
          <span className={`price-badge ${label.cls}`}>{label.text}</span>
        </div>

        {/* share button */}
        <button
          onClick={handleShare}
          className="btn btn-outline"
          style={{ padding: '6px 16px', fontSize: '13px' }}
        >
          {copied ? '✓ Link Copied!' : '🔗 Share Event'}
        </button>
      </div>

      <h1>{event.title}</h1>

      <div className="event-detail-meta">
        <span>📅 {formattedDate} at {formattedTime}</span>
        <span>📍 {event.location || 'Location TBC'}</span>
        <span>👤 Organised by {event.organiser_name}</span>
        <span>🎟 {isFull ? 'Sold Out' : `${spotsLeft} spots left`}</span>
      </div>

      {/* capacity bar */}
      <div style={{ margin: '20px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#666', marginBottom: '6px' }}>
          <span>{ticketsSold} tickets sold</span>
          <span>{capacityPercent}% full</span>
        </div>
        <div style={{ background: '#e8e8e8', borderRadius: '6px', height: '8px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            borderRadius: '6px',
            width: `${capacityPercent}%`,
            background: capacityPercent >= 80 ? '#ef4444' : capacityPercent >= 60 ? '#f59e0b' : '#2563eb',
            transition: 'width 0.5s'
          }} />
        </div>
      </div>

      <p className="event-detail-desc">{event.description}</p>

      {/* booking box */}
      <div className="booking-box">
        <h3>Book Tickets</h3>

        {message && <div className="form-success">{message}</div>}
        {error && <div className="form-error">{error}</div>}

        {!isFull ? (
          <>
            <div className="price-display">
              {parseFloat(event.current_price) === 0 ? 'Free' : `£${parseFloat(event.current_price).toFixed(2)}`}
            </div>
            <div className="price-label">per ticket — price adjusts based on demand</div>

            <div className="form-group" style={{ maxWidth: '160px' }}>
              <label>Number of tickets</label>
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
              {booking ? 'Booking...' : `Book Now${parseFloat(event.current_price) > 0 ? ` — £${totalCost}` : ' — Free'}`}
            </button>
          </>
        ) : (
          <div>
            <p style={{ color: '#dc2626', fontWeight: 500, marginBottom: '16px' }}>This event is sold out</p>
            {waitlistStatus.onWaitlist ? (
              <div>
                <div className="form-success" style={{ marginBottom: '12px' }}>
                  You are on the waitlist — position #{waitlistStatus.position}
                </div>
                <button className="btn btn-outline" onClick={handleLeaveWaitlist} disabled={waitlistLoading}>
                  {waitlistLoading ? 'Removing...' : 'Leave Waitlist'}
                </button>
              </div>
            ) : (
              <button className="btn btn-primary" onClick={handleJoinWaitlist} disabled={waitlistLoading}>
                {waitlistLoading ? 'Joining...' : 'Join Waitlist'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* price history chart */}
      <PriceHistoryChart eventId={id} basePrice={event.base_price} />

      {/* map */}
      <EventMap lat={event.lat} lng={event.lng} title={event.title} location={event.location} />

      {/* reviews */}
      <ReviewsSection eventId={id} />
    </div>
  )
}

export default EventDetailPage
