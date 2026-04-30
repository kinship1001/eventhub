import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'

function OrganiserDashboard() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    fetchMyEvents()
  }, [])

  const fetchMyEvents = async () => {
    try {
      const res = await api.get('/events/organiser/my-events')
      setEvents(res.data)
    } catch (err) {
      console.error('could not load events', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return
    try {
      await api.delete(`/events/${id}`)
      setEvents(events.filter(e => e.id !== id))
    } catch (err) {
      alert('Could not delete event')
    }
  }

  // total revenue and tickets across all events
  const totalRevenue = events.reduce((sum, e) => sum + parseFloat(e.total_revenue || 0), 0)
  const totalTickets = events.reduce((sum, e) => sum + parseInt(e.tickets_sold || 0), 0)

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <h2>My Events</h2>
        <Link to="/organiser/create">
          <button className="btn btn-primary">+ Create Event</button>
        </Link>
      </div>

      {/* stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="label">Total Events</div>
          <div className="value blue">{events.length}</div>
        </div>
        <div className="stat-card">
          <div className="label">Tickets Sold</div>
          <div className="value">{totalTickets}</div>
        </div>
        <div className="stat-card">
          <div className="label">Total Revenue</div>
          <div className="value green">£{totalRevenue.toFixed(2)}</div>
        </div>
      </div>

      {/* events table */}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : events.length === 0 ? (
        <div className="empty">
          <p>You haven't created any events yet.</p>
          <Link to="/organiser/create">
            <button className="btn btn-primary" style={{ marginTop: '16px' }}>Create your first event</button>
          </Link>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Tickets Sold</th>
                <th>Current Price</th>
                <th>Revenue</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map(event => (
                <tr key={event.id}>
                  <td style={{ fontWeight: 500 }}>{event.title}</td>
                  <td>{new Date(event.date).toLocaleDateString('en-GB')}</td>
                  <td>{event.tickets_sold} / {event.capacity}</td>
                  <td>
                    {parseFloat(event.current_price) === 0
                      ? 'Free'
                      : `£${parseFloat(event.current_price).toFixed(2)}`}
                  </td>
                  <td>£{parseFloat(event.total_revenue || 0).toFixed(2)}</td>
                  <td><span className={`badge badge-${event.status}`}>{event.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-outline"
                        style={{ padding: '5px 12px', fontSize: '13px' }}
                        onClick={() => navigate(`/organiser/edit/${event.id}`)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '5px 12px', fontSize: '13px' }}
                        onClick={() => handleDelete(event.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default OrganiserDashboard
