import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'

function TicketCard({ ticket }) {
  const navigate = useNavigate()
  const [showQR, setShowQR] = useState(false)

  // qr_code is stored as JSON with ref and qr fields
  let qrData = null
  let bookingRef = ticket.qr_code
  try {
    const parsed = JSON.parse(ticket.qr_code)
    qrData = parsed.qr
    bookingRef = parsed.ref
  } catch (e) {
    // old format - just a string ref
  }

  const isPast = new Date(ticket.event_date) < new Date()

  return (
    <div style={{
      background: '#fff', borderRadius: '14px', border: '1px solid #ebebeb',
      overflow: 'hidden', marginBottom: '16px'
    }}>
      <div style={{ display: 'flex', gap: '0' }}>
        {/* left colour strip */}
        <div style={{ width: '6px', background: isPast ? '#d1d5db' : '#2563eb', flexShrink: 0 }} />

        <div style={{ padding: '20px 24px', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3
                style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px', cursor: 'pointer', color: '#1a1a1a' }}
                onClick={() => navigate(`/events/${ticket.event_id}`)}
              >
                {ticket.event_title}
              </h3>
              <p style={{ fontSize: '14px', color: '#666', margin: '3px 0' }}>
                📅 {new Date(ticket.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <p style={{ fontSize: '14px', color: '#666', margin: '3px 0' }}>
                📍 {ticket.event_location || 'Location TBC'}
              </p>
              <p style={{ fontSize: '14px', color: '#666', margin: '3px 0' }}>
                🎟 {ticket.quantity} ticket{ticket.quantity > 1 ? 's' : ''} —&nbsp;
                <strong>{parseFloat(ticket.total_paid) === 0 ? 'Free' : `£${parseFloat(ticket.total_paid).toFixed(2)}`}</strong>
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span className={`badge ${isPast ? 'badge-pending' : 'badge-approved'}`} style={{ marginBottom: '8px', display: 'block' }}>
                {isPast ? 'Past' : 'Upcoming'}
              </span>
              <button
                className="btn btn-outline"
                style={{ padding: '6px 14px', fontSize: '13px' }}
                onClick={() => setShowQR(!showQR)}
              >
                {showQR ? 'Hide QR' : 'Show QR'}
              </button>
            </div>
          </div>

          {/* QR code panel */}
          {showQR && (
            <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed #e0e0e0', display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
              {qrData ? (
                <img src={qrData} alt="QR Code" style={{ width: '100px', height: '100px', border: '1px solid #e0e0e0', borderRadius: '8px' }} />
              ) : (
                <div style={{ width: '100px', height: '100px', background: '#f5f5f5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: '#aaa' }}>
                  No QR
                </div>
              )}
              <div>
                <p style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>Booking Reference</p>
                <p style={{ fontFamily: 'monospace', fontSize: '13px', color: '#333', wordBreak: 'break-all' }}>
                  {bookingRef}
                </p>
                <p style={{ fontSize: '12px', color: '#aaa', marginTop: '6px' }}>
                  Show this QR code at the venue for entry
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MyTicketsPage() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('upcoming')
  const navigate = useNavigate()

  useEffect(() => { fetchTickets() }, [])

  const fetchTickets = async () => {
    try {
      const [ownRes, extRes] = await Promise.all([
        api.get('/tickets/my-tickets'),
        api.get('/external-events/my-bookings').catch(() => ({ data: [] }))
      ])
      // merge own and external bookings, mark external ones
      const external = extRes.data.map(b => ({
        ...b,
        event_id: b.external_event_id,
        is_external: true,
        event_title: b.event_title + ' (Real Event)'
      }))
      setTickets([...ownRes.data, ...external])
    } catch (err) {
      console.error('could not load tickets', err)
    } finally {
      setLoading(false)
    }
  }

  const upcoming = tickets.filter(t => new Date(t.event_date) >= new Date())
  const past = tickets.filter(t => new Date(t.event_date) < new Date())
  const shown = tab === 'upcoming' ? upcoming : past

  return (
    <div className="dashboard">
      <h2>My Tickets</h2>

      {loading ? (
        <div className="loading">Loading your tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="empty">
          <p>You haven't booked any events yet.</p>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => navigate('/')}>
            Browse Events
          </button>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
            <button className={`filter-btn ${tab === 'upcoming' ? 'active' : ''}`} onClick={() => setTab('upcoming')}>
              Upcoming ({upcoming.length})
            </button>
            <button className={`filter-btn ${tab === 'past' ? 'active' : ''}`} onClick={() => setTab('past')}>
              Past ({past.length})
            </button>
          </div>

          {shown.length === 0 ? (
            <div className="empty">No {tab} events</div>
          ) : (
            shown.map(ticket => <TicketCard key={ticket.id} ticket={ticket} />)
          )}
        </>
      )}
    </div>
  )
}

export default MyTicketsPage
