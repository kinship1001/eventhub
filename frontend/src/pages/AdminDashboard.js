import React, { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import api from '../api/axios'

function AdminDashboard() {
  const [events, setEvents] = useState([])
  const [users, setUsers] = useState([])
  const [stats, setStats] = useState(null)
  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [eventsRes, usersRes, statsRes] = await Promise.all([
        api.get('/admin/events'),
        api.get('/admin/users'),
        api.get('/admin/stats')
      ])
      setEvents(eventsRes.data)
      setUsers(usersRes.data)
      setStats(statsRes.data)
    } catch (err) {
      console.error('could not load admin data', err)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id, status) => {
    try {
      await api.put(`/admin/events/${id}/approve`, { status })
      setEvents(events.map(e => e.id === id ? { ...e, status } : e))
    } catch (err) {
      alert('Could not update event status')
    }
  }

  const handleRoleChange = async (userId, newRole, userName) => {
    if (!window.confirm(`Change ${userName}'s role to ${newRole}?`)) return
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole })
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u))
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update role')
    }
  }

  const pending = events.filter(e => e.status === 'pending')

  return (
    <div className="dashboard">
      <h2>Admin Panel</h2>

      {/* top stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="label">Total Events</div>
          <div className="value blue">{stats?.totalEvents || 0}</div>
        </div>
        <div className="stat-card">
          <div className="label">Pending Approval</div>
          <div className="value" style={{ color: '#ca8a04' }}>{pending.length}</div>
        </div>
        <div className="stat-card">
          <div className="label">Total Users</div>
          <div className="value">{stats?.totalUsers || 0}</div>
        </div>
        <div className="stat-card">
          <div className="label">Total Revenue</div>
          <div className="value green">£{parseFloat(stats?.totalRevenue || 0).toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="label">Tickets Sold</div>
          <div className="value">{stats?.totalTickets || 0}</div>
        </div>
      </div>

      {/* tabs */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {['overview', 'events', 'users'].map(t => (
          <button
            key={t}
            className={`filter-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
            style={{ textTransform: 'capitalize' }}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : tab === 'overview' ? (
        <div>
          {/* events by category chart */}
          {stats?.byCategory?.length > 0 && (
            <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #ebebeb', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '20px' }}>Events by Category</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stats.byCategory} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} name="Events" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* recent bookings revenue chart */}
          {stats?.recentBookings?.length > 0 && (
            <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #ebebeb' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '20px' }}>Revenue — Last 30 Days</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={stats.recentBookings} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} tickFormatter={v => `£${v}`} />
                  <Tooltip formatter={(v) => [`£${parseFloat(v).toFixed(2)}`, 'Revenue']} />
                  <Line type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 4, fill: '#16a34a' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {stats?.recentBookings?.length === 0 && stats?.byCategory?.length === 0 && (
            <div className="empty">No data yet — charts will appear once events are booked.</div>
          )}
        </div>

      ) : tab === 'events' ? (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Organiser</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map(event => (
                <tr key={event.id}>
                  <td style={{ fontWeight: 500 }}>{event.title}</td>
                  <td>{event.organiser_name}</td>
                  <td>{new Date(event.date).toLocaleDateString('en-GB')}</td>
                  <td><span className={`badge badge-${event.status}`}>{event.status}</span></td>
                  <td>
                    {event.status === 'pending' ? (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-success" style={{ padding: '5px 12px', fontSize: '13px' }} onClick={() => handleApprove(event.id, 'approved')}>Approve</button>
                        <button className="btn btn-danger" style={{ padding: '5px 12px', fontSize: '13px' }} onClick={() => handleApprove(event.id, 'rejected')}>Reject</button>
                      </div>
                    ) : (
                      <span style={{ color: '#aaa', fontSize: '13px' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Change Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>{u.name}</td>
                  <td style={{ color: '#666' }}>{u.email}</td>
                  <td>
                    <span className={`badge badge-${u.role === 'admin' ? 'rejected' : u.role === 'organiser' ? 'pending' : 'approved'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>{new Date(u.created_at).toLocaleDateString('en-GB')}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <select
                        defaultValue={u.role}
                        onChange={e => handleRoleChange(u.id, e.target.value, u.name)}
                        style={{ padding: '5px 10px', borderRadius: '6px', border: '1.5px solid #e0e0e0', fontSize: '13px', cursor: 'pointer' }}
                      >
                        <option value="attendee">Attendee</option>
                        <option value="organiser">Organiser</option>
                        <option value="admin">Admin</option>
                      </select>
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

export default AdminDashboard
