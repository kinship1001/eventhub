import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api/axios'

function EditEventPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    category_id: '',
    capacity: ''
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eventRes, catsRes] = await Promise.all([
          api.get(`/events/${id}`),
          api.get('/events/categories')
        ])

        const e = eventRes.data

        // format date for the datetime-local input
        const formattedDate = new Date(e.date).toISOString().slice(0, 16)

        setForm({
          title: e.title || '',
          description: e.description || '',
          date: formattedDate,
          location: e.location || '',
          category_id: e.category_id || '',
          capacity: e.capacity || ''
        })

        setCategories(catsRes.data)
      } catch (err) {
        setError('could not load event details')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [id])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    try {
      await api.put(`/events/${id}`, form)
      setSuccess('Event updated successfully')
      setTimeout(() => navigate('/organiser/dashboard'), 1500)
    } catch (err) {
      setError(err.response?.data?.message || 'could not update event')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="loading">Loading event...</div>

  return (
    <div className="page" style={{ maxWidth: '640px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '28px' }}>
        <button
          className="btn btn-outline"
          style={{ padding: '8px 16px' }}
          onClick={() => navigate('/organiser/dashboard')}
        >
          ← Back
        </button>
        <h2 style={{ fontSize: '26px', fontWeight: 700 }}>Edit Event</h2>
      </div>

      {error && <div className="form-error">{error}</div>}
      {success && <div className="form-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Event Title</label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label>Date & Time</label>
          <input
            type="datetime-local"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Location</label>
          <input
            type="text"
            name="location"
            value={form.location}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label>Category</label>
          <select name="category_id" value={form.category_id} onChange={handleChange}>
            <option value="">Select a category</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Capacity</label>
          <input
            type="number"
            name="capacity"
            value={form.capacity}
            onChange={handleChange}
            min="1"
            required
          />
        </div>

        <p style={{ fontSize: '13px', color: '#888', marginBottom: '20px' }}>
          Note: base price cannot be changed after creation as it would affect the pricing engine.
        </p>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: '12px 28px' }}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '12px 28px' }}
            onClick={() => navigate('/organiser/dashboard')}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default EditEventPage
