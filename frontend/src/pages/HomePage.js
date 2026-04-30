import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import EventCard from '../components/EventCard'
import api from '../api/axios'

function ExternalEventCard({ event }) {
  const navigate = useNavigate()

  const formattedDate = event.date
    ? new Date(event.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : 'Date TBC'

  return (
    <div
      className="event-card"
      onClick={() => navigate('/external-event', { state: { event } })}
    >
      {event.image_url ? (
        <img src={event.image_url} alt={event.title} className="event-card-img" style={{ display: 'block' }} />
      ) : (
        <div className="event-card-img">🎫</div>
      )}

      <div className="event-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <div className="event-card-category">{event.category_name}</div>
          <span style={{ fontSize: '11px', background: '#f0fdf4', color: '#16a34a', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
            🌐 Real Event
          </span>
        </div>
        <div className="event-card-title">{event.title}</div>
        <div className="event-card-meta">📅 {formattedDate}</div>
        <div className="event-card-meta">📍 {event.location}</div>

        <div className="event-card-footer">
          <span className="event-price">
            {parseFloat(event.current_price) === 0 ? <span className="event-price-free">Free</span> : `£${parseFloat(event.current_price).toFixed(2)}+`}
          </span>
          <span className="price-badge early">Ticketmaster</span>
        </div>
      </div>
    </div>
  )
}

function HomePage() {
  const [events, setEvents] = useState([])
  const [externalEvents, setExternalEvents] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [externalLoading, setExternalLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [activeTab, setActiveTab] = useState('own') // 'own' or 'real'
  const [city, setCity] = useState('leeds')
  const [filters, setFilters] = useState({ minPrice: '', maxPrice: '', dateFrom: '', dateTo: '' })

  useEffect(() => { fetchCategories() }, [])
  useEffect(() => { fetchEvents() }, [activeCategory])

  const fetchEvents = async (overrideFilters) => {
    try {
      setLoading(true)
      const f = overrideFilters || filters
      const params = {}
      if (activeCategory) params.category = activeCategory
      if (search) params.search = search
      if (f.minPrice) params.minPrice = f.minPrice
      if (f.maxPrice) params.maxPrice = f.maxPrice
      if (f.dateFrom) params.dateFrom = f.dateFrom
      if (f.dateTo) params.dateTo = f.dateTo
      const res = await api.get('/events', { params })
      setEvents(res.data)
    } catch (err) {
      console.error('could not load events', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchExternalEvents = async () => {
    try {
      setExternalLoading(true)
      const res = await api.get(`/external-events?city=${city}`)
      setExternalEvents(res.data)
    } catch (err) {
      console.error('could not load external events', err)
    } finally {
      setExternalLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const res = await api.get('/events/categories')
      setCategories(res.data)
    } catch (err) {
      console.error('could not load categories')
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    fetchEvents()
  }

  const handleFilterChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value })

  const handleApplyFilters = () => fetchEvents()

  const handleClearFilters = () => {
    const cleared = { minPrice: '', maxPrice: '', dateFrom: '', dateTo: '' }
    setFilters(cleared)
    setActiveCategory('')
    setSearch('')
    fetchEvents(cleared)
  }

  // switch to real events tab - fetch if not loaded yet
  const handleTabSwitch = (tab) => {
    setActiveTab(tab)
    if (tab === 'real' && externalEvents.length === 0) {
      fetchExternalEvents()
    }
  }

  const hasActiveFilters = filters.minPrice || filters.maxPrice || filters.dateFrom || filters.dateTo || activeCategory

  return (
    <div>
      <div className="hero">
        <h1>Find Events Near You</h1>
        <p>Discover local events and real events happening around you</p>
        <form className="hero-search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">Search</button>
        </form>
      </div>

      <div className="page">

        {/* main tab toggle */}
        <div style={{ display: 'flex', gap: '0', marginBottom: '24px', background: '#f0f0f0', borderRadius: '10px', padding: '4px', width: 'fit-content' }}>
          <button
            onClick={() => handleTabSwitch('own')}
            style={{
              padding: '9px 24px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: 500, cursor: 'pointer',
              background: activeTab === 'own' ? '#fff' : 'transparent',
              color: activeTab === 'own' ? '#1a1a1a' : '#888',
              boxShadow: activeTab === 'own' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            Platform Events
          </button>
          <button
            onClick={() => handleTabSwitch('real')}
            style={{
              padding: '9px 24px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: 500, cursor: 'pointer',
              background: activeTab === 'real' ? '#fff' : 'transparent',
              color: activeTab === 'real' ? '#1a1a1a' : '#888',
              boxShadow: activeTab === 'real' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            🌐 Real Events Near You
          </button>
        </div>

        {/* platform events tab */}
        {activeTab === 'own' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div className="filters" style={{ marginTop: 0 }}>
                <button className={`filter-btn ${activeCategory === '' ? 'active' : ''}`} onClick={() => setActiveCategory('')}>All</button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    className={`filter-btn ${activeCategory === cat.name ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat.name)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
              <button
                className={`btn ${showFilters ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '8px 18px', fontSize: '14px' }}
                onClick={() => setShowFilters(!showFilters)}
              >
                {showFilters ? 'Hide Filters' : '⚙ More Filters'}{hasActiveFilters ? ' •' : ''}
              </button>
            </div>

            {showFilters && (
              <div style={{
                background: '#fff', borderRadius: '12px', padding: '20px 24px',
                border: '1px solid #ebebeb', marginTop: '16px',
                display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px', alignItems: 'end'
              }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '6px', color: '#555' }}>Min Price (£)</label>
                  <input type="number" name="minPrice" value={filters.minPrice} onChange={handleFilterChange} placeholder="0" min="0"
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '6px', color: '#555' }}>Max Price (£)</label>
                  <input type="number" name="maxPrice" value={filters.maxPrice} onChange={handleFilterChange} placeholder="any" min="0"
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '6px', color: '#555' }}>From Date</label>
                  <input type="date" name="dateFrom" value={filters.dateFrom} onChange={handleFilterChange}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '6px', color: '#555' }}>To Date</label>
                  <input type="date" name="dateTo" value={filters.dateTo} onChange={handleFilterChange}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-primary" style={{ padding: '9px 18px', flex: 1 }} onClick={handleApplyFilters}>Apply</button>
                  <button className="btn btn-outline" style={{ padding: '9px 18px', flex: 1 }} onClick={handleClearFilters}>Clear</button>
                </div>
              </div>
            )}

            {loading ? (
              <div className="loading">Loading events...</div>
            ) : events.length === 0 ? (
              <div className="empty">No events found. Try adjusting your filters.</div>
            ) : (
              <>
                <p style={{ fontSize: '14px', color: '#888', marginTop: '20px' }}>{events.length} event{events.length !== 1 ? 's' : ''} found</p>
                <div className="events-grid">
                  {events.map(event => <EventCard key={event.id} event={event} />)}
                </div>
              </>
            )}
          </>
        )}

        {/* real events tab */}
        {activeTab === 'real' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '14px', color: '#555', fontWeight: 500 }}>Search near:</span>
              {['Leeds', 'London', 'Manchester'].map(c => (
                <button
                  key={c}
                  className={`filter-btn ${city === c.toLowerCase() ? 'active' : ''}`}
                  onClick={() => {
                    setCity(c.toLowerCase())
                    setExternalEvents([])
                  }}
                >
                  {c}
                </button>
              ))}
              <button
                className="btn btn-primary"
                style={{ padding: '8px 18px', fontSize: '14px' }}
                onClick={fetchExternalEvents}
              >
                Load Events
              </button>
            </div>

            {externalLoading ? (
              <div className="loading">Fetching real events from Ticketmaster...</div>
            ) : externalEvents.length === 0 ? (
              <div className="empty">
                <p>Click "Load Events" to fetch real events near {city.charAt(0).toUpperCase() + city.slice(1)}</p>
                <p style={{ fontSize: '13px', color: '#aaa', marginTop: '8px' }}>Powered by Ticketmaster API</p>
              </div>
            ) : (
              <>
                <p style={{ fontSize: '14px', color: '#888', marginBottom: '16px' }}>
                  {externalEvents.length} real events near {city.charAt(0).toUpperCase() + city.slice(1)} — click any to make a simulated booking
                </p>
                <div className="events-grid">
                  {externalEvents.map(event => <ExternalEventCard key={event.id} event={event} />)}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default HomePage
