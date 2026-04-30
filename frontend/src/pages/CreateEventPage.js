import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'

function CreateEventPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [imagePreview, setImagePreview] = useState(null)
  const [imageFile, setImageFile] = useState(null)

  // ai generator state
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiResult, setAiResult] = useState(null)

  const [form, setForm] = useState({
    title: '', description: '', date: '', location: '',
    category_id: '', capacity: '', base_price: '0', lat: '', lng: ''
  })

  useEffect(() => {
    api.get('/events/categories').then(res => setCategories(res.data))
  }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  // call the AI to generate event details
  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return
    setAiLoading(true)
    setAiError('')
    setAiResult(null)

    try {
      const res = await api.post('/ai/generate-event', { prompt: aiPrompt })
      setAiResult(res.data.event)
    } catch (err) {
      setAiError(err.response?.data?.message || 'AI generation failed, try again')
    } finally {
      setAiLoading(false)
    }
  }

  // fill the form with the AI-generated values
  const applyAiResult = () => {
    if (!aiResult) return

    // match the category name to an id
    const matchedCat = categories.find(
      c => c.name.toLowerCase() === aiResult.category?.toLowerCase()
    )

    setForm(prev => ({
      ...prev,
      title: aiResult.title || prev.title,
      description: aiResult.description || prev.description,
      category_id: matchedCat?.id || prev.category_id,
      capacity: aiResult.suggested_capacity?.toString() || prev.capacity,
      base_price: aiResult.suggested_price?.toString() || prev.base_price
    }))

    // scroll down to the form so the user sees it filled in
    document.getElementById('event-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const formData = new FormData()
      Object.entries(form).forEach(([k, v]) => formData.append(k, v))
      if (imageFile) formData.append('image', imageFile)

      await api.post('/events', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      alert('Event submitted! It will appear publicly once an admin approves it.')
      navigate('/organiser/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create event')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ maxWidth: '680px' }}>
      <h2 style={{ fontSize: '26px', fontWeight: 700, marginBottom: '6px' }}>Create New Event</h2>
      <p style={{ color: '#888', fontSize: '14px', marginBottom: '28px' }}>
        Fill in the form manually or use the AI generator below to get started instantly.
      </p>

      {/* ── AI GENERATOR PANEL ── */}
      <div style={{
        background: 'linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%)',
        borderRadius: '14px', padding: '24px',
        border: '1px solid #c7d2fe', marginBottom: '32px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <span style={{ fontSize: '22px' }}>✨</span>
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: '#1e1b4b' }}>
            AI Event Generator
          </h3>
          <span style={{
            fontSize: '11px', fontWeight: 600, background: '#2563eb', color: '#fff',
            padding: '2px 8px', borderRadius: '10px'
          }}>
            Powered by Gemini
          </span>
        </div>
        <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '16px' }}>
          Describe your event in a few words and AI will write the full title, description, suggest a price and capacity for you.
        </p>

        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
          <input
            type="text"
            placeholder='e.g. "rooftop jazz night leeds summer" or "tech startup pitch evening"'
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAiGenerate()}
            style={{
              flex: 1, padding: '11px 14px',
              border: '1.5px solid #c7d2fe', borderRadius: '8px',
              fontSize: '14px', background: '#fff'
            }}
          />
          <button
            className="btn btn-primary"
            style={{ padding: '11px 22px', whiteSpace: 'nowrap' }}
            onClick={handleAiGenerate}
            disabled={aiLoading || !aiPrompt.trim()}
          >
            {aiLoading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{
                  width: '14px', height: '14px', border: '2px solid #fff',
                  borderTop: '2px solid transparent', borderRadius: '50%',
                  display: 'inline-block', animation: 'spin 0.8s linear infinite'
                }} />
                Generating...
              </span>
            ) : '✨ Generate'}
          </button>
        </div>

        {/* example prompts */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: aiError || aiResult ? '16px' : '0' }}>
          <span style={{ fontSize: '12px', color: '#888' }}>Try:</span>
          {['comedy night manchester', 'yoga morning session', 'street food festival leeds', 'hackathon weekend'].map(ex => (
            <button
              key={ex}
              onClick={() => setAiPrompt(ex)}
              style={{
                fontSize: '12px', padding: '3px 10px', borderRadius: '12px',
                border: '1px solid #c7d2fe', background: '#fff',
                color: '#4f46e5', cursor: 'pointer'
              }}
            >
              {ex}
            </button>
          ))}
        </div>

        {aiError && (
          <div className="form-error" style={{ marginTop: '12px' }}>{aiError}</div>
        )}

        {/* AI result card */}
        {aiResult && (
          <div style={{ background: '#fff', borderRadius: '10px', padding: '20px', border: '1px solid #c7d2fe', marginTop: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '14px', fontWeight: 600, color: '#1e1b4b' }}>✅ AI Generated Result</span>
              <button
                className="btn btn-primary"
                style={{ padding: '8px 20px', fontSize: '13px' }}
                onClick={applyAiResult}
              >
                Use This ↓ Fill Form
              </button>
            </div>

            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '3px' }}>Title</div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#1a1a1a' }}>{aiResult.title}</div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '3px' }}>Description</div>
                <div style={{ fontSize: '14px', color: '#444', lineHeight: 1.6 }}>{aiResult.description}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <div style={{ background: '#f8f8f8', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '11px', color: '#888', marginBottom: '2px' }}>Category</div>
                  <div style={{ fontSize: '14px', fontWeight: 600 }}>{aiResult.category}</div>
                </div>
                <div style={{ background: '#f8f8f8', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '11px', color: '#888', marginBottom: '2px' }}>Suggested Price</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#2563eb' }}>
                    {aiResult.suggested_price === 0 ? 'Free' : `£${aiResult.suggested_price}`}
                  </div>
                </div>
                <div style={{ background: '#f8f8f8', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '11px', color: '#888', marginBottom: '2px' }}>Capacity</div>
                  <div style={{ fontSize: '14px', fontWeight: 600 }}>{aiResult.suggested_capacity} people</div>
                </div>
              </div>

              {(aiResult.price_reasoning || aiResult.capacity_reasoning) && (
                <div style={{ fontSize: '12px', color: '#888', background: '#f8f9ff', borderRadius: '8px', padding: '10px 12px' }}>
                  {aiResult.price_reasoning && <p style={{ margin: '0 0 4px 0' }}>💰 {aiResult.price_reasoning}</p>}
                  {aiResult.capacity_reasoning && <p style={{ margin: 0 }}>👥 {aiResult.capacity_reasoning}</p>}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── EVENT FORM ── */}
      {error && <div className="form-error">{error}</div>}

      <form id="event-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Event Title</label>
          <input type="text" name="title" placeholder="e.g. Tech Meetup Leeds" value={form.title} onChange={handleChange} required />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea name="description" placeholder="Tell people what your event is about..." value={form.description} onChange={handleChange} />
        </div>

        <div className="form-group">
          <label>Event Banner Image (optional)</label>
          {imagePreview && (
            <img src={imagePreview} alt="preview" style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '8px', marginBottom: '8px' }} />
          )}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} style={{ padding: '8px 0', fontSize: '14px' }} />
          <p style={{ fontSize: '12px', color: '#aaa', marginTop: '4px' }}>jpg, png or webp, max 5mb</p>
        </div>

        <div className="form-group">
          <label>Date & Time</label>
          <input type="datetime-local" name="date" value={form.date} onChange={handleChange} required />
        </div>

        <div className="form-group">
          <label>Location</label>
          <input type="text" name="location" placeholder="e.g. Leeds City Centre" value={form.location} onChange={handleChange} />
        </div>

        <div className="form-group">
          <label>Category</label>
          <select name="category_id" value={form.category_id} onChange={handleChange} required>
            <option value="">Select a category</option>
            {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="form-group">
            <label>Total Capacity</label>
            <input type="number" name="capacity" placeholder="e.g. 100" value={form.capacity} onChange={handleChange} min="1" required />
          </div>
          <div className="form-group">
            <label>Base Ticket Price (£)</label>
            <input type="number" name="base_price" placeholder="0 for free" value={form.base_price} onChange={handleChange} min="0" step="0.01" />
          </div>
        </div>

        <p style={{ fontSize: '13px', color: '#888', marginBottom: '16px' }}>
          The dynamic pricing engine will automatically adjust the ticket price based on demand.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="form-group">
            <label>Latitude (optional)</label>
            <input type="number" name="lat" placeholder="e.g. 53.8008" value={form.lat} onChange={handleChange} step="any" />
          </div>
          <div className="form-group">
            <label>Longitude (optional)</label>
            <input type="number" name="lng" placeholder="e.g. -1.5491" value={form.lng} onChange={handleChange} step="any" />
          </div>
        </div>
        <p style={{ fontSize: '12px', color: '#aaa', marginBottom: '24px' }}>
          Add coordinates to show your event on a map. Find them at <a href="https://www.latlong.net" target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>latlong.net</a>
        </p>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button type="submit" className="btn btn-primary" style={{ padding: '12px 28px' }} disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Event'}
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: '12px 28px' }} onClick={() => navigate('/organiser/dashboard')}>
            Cancel
          </button>
        </div>
      </form>

      {/* spinner animation */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default CreateEventPage
