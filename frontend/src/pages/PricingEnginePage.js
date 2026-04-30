import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import api from '../api/axios'

// colour and label for each pricing tier
const TIER_STYLES = {
  'Base Price':       { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  'In Demand':        { bg: '#fef9c3', color: '#ca8a04', border: '#fde68a' },
  'Filling Up':       { bg: '#fff7ed', color: '#ea580c', border: '#fed7aa' },
  'High Demand':      { bg: '#fee2e2', color: '#dc2626', border: '#fca5a5' },
  'Last Minute Deal': { bg: '#f5f3ff', color: '#7c3aed', border: '#ddd6fe' },
}

// the tiers shown in the legend - these are display labels only
// the actual price is computed as a continuous function (see backend pricingEngine)
// so two events at 65% sold can have different prices depending on time remaining
const TIERS = [
  { label: 'Base Price',       range: '0–29% sold',     multiplier: '~1.0x',       color: '#16a34a' },
  { label: 'In Demand',        range: '30–59% sold',    multiplier: '~1.1–1.4x',   color: '#ca8a04' },
  { label: 'Filling Up',       range: '60–79% sold',    multiplier: '~1.5–1.9x',   color: '#ea580c' },
  { label: 'High Demand',      range: '80–100% sold',   multiplier: '~2.0–2.5x',   color: '#dc2626' },
  { label: 'Last Minute Deal', range: '< 24h, undersold', multiplier: 'up to -30%', color: '#7c3aed' },
]

// mirrors the backend formula so the price-curve chart can be drawn client-side
// keep this in sync with backend/src/services/pricingEngine.js
function demandFactor(percentSold) {
  return 1 + 1.5 * Math.pow(percentSold, 2)
}

function TierBadge({ tier }) {
  const style = TIER_STYLES[tier] || TIER_STYLES['Base Price']
  return (
    <span style={{
      background: style.bg, color: style.color,
      border: `1px solid ${style.border}`,
      padding: '3px 10px', borderRadius: '20px',
      fontSize: '12px', fontWeight: 600
    }}>
      {tier}
    </span>
  )
}

function EventPricingCard({ event, onSimulate, onOverride, onForceRefresh }) {
  const [simSold, setSimSold] = useState(event.tickets_sold)
  const [simResult, setSimResult] = useState(null)
  const [overrideVal, setOverrideVal] = useState('')
  const [showOverride, setShowOverride] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [loading, setLoading] = useState(false)
  const [overrideLoading, setOverrideLoading] = useState(false)

  const capacityPercent = Math.round((event.tickets_sold / event.capacity) * 100)
  const tierStyle = TIER_STYLES[event.tier] || TIER_STYLES['Base Price']

  const handleSimulate = async () => {
    setLoading(true)
    const result = await onSimulate(event.id, simSold)
    setSimResult(result)
    setLoading(false)
  }

  const handleOverride = async () => {
    if (!overrideVal || overrideVal < 0) return
    setOverrideLoading(true)
    await onOverride(event.id, parseFloat(overrideVal))
    setOverrideVal('')
    setShowOverride(false)
    setOverrideLoading(false)
    onForceRefresh()
  }

  // build chart data using the continuous demand curve - 11 sample points
  // gives us a smooth line instead of the old step chart between tier prices
  // we hold the time multiplier constant at the events current value so the
  // curve reflects "what would price be at X% sold, given how close we are now"
  const timeMult = event.time_multiplier || 1
  const chartData = []
  for (let pct = 0; pct <= 100; pct += 10) {
    const fraction = pct / 100
    const price = Math.round(event.base_price * demandFactor(fraction) * timeMult * 100) / 100
    chartData.push({ label: `${pct}%`, price })
  }

  return (
    <div style={{ background: '#fff', borderRadius: '14px', border: `2px solid ${tierStyle.border}`, overflow: 'hidden', marginBottom: '20px' }}>

      {/* header strip */}
      <div style={{ background: tierStyle.bg, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: '#1a1a1a' }}>{event.title}</h3>
          <p style={{ fontSize: '13px', color: '#666', margin: '3px 0 0 0' }}>
            {new Date(event.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            {event.is_last_minute && <span style={{ marginLeft: '8px', color: '#7c3aed', fontWeight: 600 }}>⚡ Event in {event.hours_until_event}h</span>}
          </p>
        </div>
        <TierBadge tier={event.tier} />
      </div>

      <div style={{ padding: '20px' }}>

        {/* key numbers row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          {[
            { label: 'Base Price', value: `£${event.base_price.toFixed(2)}`, color: '#555' },
            { label: 'Current Price', value: `£${event.current_price.toFixed(2)}`, color: '#2563eb' },
            { label: 'Multiplier', value: `${event.multiplier.toFixed(2)}x`, color: tierStyle.color },
            { label: 'Tickets Sold', value: `${event.tickets_sold} / ${event.capacity}`, color: '#555' },
            { label: 'Spots Left', value: event.spots_left, color: event.spots_left < 10 ? '#dc2626' : '#16a34a' },
          ].map(item => (
            <div key={item.label} style={{ background: '#f8f8f8', borderRadius: '10px', padding: '12px 14px' }}>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>{item.label}</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: item.color }}>{item.value}</div>
            </div>
          ))}
        </div>

        {/* capacity bar */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#666', marginBottom: '6px' }}>
            <span>Capacity</span>
            <span style={{ fontWeight: 600, color: tierStyle.color }}>{capacityPercent}% sold</span>
          </div>
          <div style={{ background: '#e8e8e8', borderRadius: '8px', height: '12px', overflow: 'hidden', position: 'relative' }}>
            <div style={{
              height: '100%', borderRadius: '8px',
              width: `${capacityPercent}%`,
              background: `linear-gradient(90deg, #2563eb, ${tierStyle.color})`,
              transition: 'width 0.5s'
            }} />
            {/* tier markers */}
            {[30, 60, 80].map(p => (
              <div key={p} style={{
                position: 'absolute', top: 0, left: `${p}%`,
                width: '2px', height: '100%', background: 'rgba(255,255,255,0.7)'
              }} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#aaa', marginTop: '4px' }}>
            <span>0%</span><span>30%</span><span>60%</span><span>80%</span><span>100%</span>
          </div>
        </div>

        {/* price curve chart */}
        <div style={{ marginBottom: '20px' }}>
          <p style={{ fontSize: '13px', fontWeight: 600, color: '#555', marginBottom: '8px' }}>Price Curve for This Event</p>
          <ResponsiveContainer width="100%" height={140}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} tickFormatter={v => `£${v}`} />
              <Tooltip formatter={v => [`£${v}`, 'Price']} />
              <ReferenceLine x={`${Math.round(capacityPercent / 10) * 10}%`} stroke="#2563eb" strokeDasharray="4 2" label={{ value: 'Now', fill: '#2563eb', fontSize: 11 }} />
              <Line type="monotone" dataKey="price" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4, fill: '#2563eb' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* simulator */}
        <div style={{ background: '#f8f9ff', borderRadius: '10px', padding: '16px', marginBottom: '16px', border: '1px solid #e8edf8' }}>
          <p style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', color: '#333' }}>
            🧪 Simulate Ticket Sales
          </p>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>
                If {simSold} tickets are sold ({((simSold / event.capacity) * 100).toFixed(0)}% capacity)
              </label>
              <input
                type="range"
                min="0"
                max={event.capacity}
                value={simSold}
                onChange={e => { setSimSold(parseInt(e.target.value)); setSimResult(null) }}
                style={{ width: '100%', accentColor: '#2563eb' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#aaa' }}>
                <span>0</span><span>{event.capacity}</span>
              </div>
            </div>
            <button
              className="btn btn-primary"
              style={{ padding: '9px 20px', fontSize: '13px', whiteSpace: 'nowrap' }}
              onClick={handleSimulate}
              disabled={loading}
            >
              {loading ? 'Calculating...' : 'Calculate Price'}
            </button>
          </div>

          {simResult && (
            <div style={{ marginTop: '12px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '13px', color: '#555' }}>
                At <strong>{simResult.percent_sold}%</strong> capacity →
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#2563eb' }}>
                £{simResult.simulated_price.toFixed(2)}
              </div>
              <TierBadge tier={simResult.tier} />
              <div style={{ fontSize: '13px', color: '#888' }}>
                ({simResult.multiplier.toFixed(2)}x base price)
              </div>
            </div>
          )}
        </div>

        {/* action buttons */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            className="btn btn-outline"
            style={{ padding: '8px 16px', fontSize: '13px' }}
            onClick={() => setShowHistory(!showHistory)}
          >
            {showHistory ? 'Hide' : '📈 Price History'} ({event.price_history?.length || 0} records)
          </button>
          <button
            className="btn btn-outline"
            style={{ padding: '8px 16px', fontSize: '13px' }}
            onClick={() => setShowOverride(!showOverride)}
          >
            ✏️ Manual Override
          </button>
        </div>

        {/* manual price override */}
        {showOverride && (
          <div style={{ marginTop: '12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <input
              type="number"
              placeholder="Enter new price e.g. 15.00"
              value={overrideVal}
              onChange={e => setOverrideVal(e.target.value)}
              min="0"
              step="0.01"
              style={{ padding: '8px 12px', border: '1.5px solid #e0e0e0', borderRadius: '8px', fontSize: '14px', width: '200px' }}
            />
            <button
              className="btn btn-danger"
              style={{ padding: '8px 16px', fontSize: '13px' }}
              onClick={handleOverride}
              disabled={overrideLoading}
            >
              {overrideLoading ? 'Saving...' : 'Set Price'}
            </button>
            <span style={{ fontSize: '12px', color: '#aaa' }}>This overrides the algorithm</span>
          </div>
        )}

        {/* price history table */}
        {showHistory && event.price_history?.length > 0 && (
          <div style={{ marginTop: '16px', maxHeight: '200px', overflowY: 'auto', border: '1px solid #ebebeb', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f8f8f8' }}>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Time</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Price</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Capacity %</th>
                </tr>
              </thead>
              <tbody>
                {event.price_history.map((h, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #f5f5f5' }}>
                    <td style={{ padding: '8px 12px', color: '#666' }}>
                      {new Date(h.recorded_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ padding: '8px 12px', fontWeight: 600, color: '#2563eb' }}>£{parseFloat(h.price).toFixed(2)}</td>
                    <td style={{ padding: '8px 12px', color: '#666' }}>{parseFloat(h.capacity_percent).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {showHistory && (!event.price_history || event.price_history.length === 0) && (
          <p style={{ marginTop: '12px', fontSize: '13px', color: '#aaa' }}>No price history yet — history is recorded each time the engine runs.</p>
        )}
      </div>
    </div>
  )
}

function PricingEnginePage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [forceRunning, setForceRunning] = useState(false)
  const [forceMessage, setForceMessage] = useState('')

  useEffect(() => { fetchPricing() }, [])

  const fetchPricing = async () => {
    try {
      setLoading(true)
      const res = await api.get('/admin/pricing')
      setEvents(res.data)
    } catch (err) {
      console.error('could not load pricing data', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSimulate = async (eventId, simulateSold) => {
    try {
      const res = await api.post('/admin/pricing/simulate', { event_id: eventId, simulate_sold: simulateSold })
      return res.data
    } catch (err) {
      console.error('simulate error', err)
      return null
    }
  }

  const handleOverride = async (eventId, newPrice) => {
    try {
      await api.post('/admin/pricing/override', { event_id: eventId, new_price: newPrice })
    } catch (err) {
      alert(err.response?.data?.message || 'Could not override price')
    }
  }

  const handleForceRun = async () => {
    setForceRunning(true)
    setForceMessage('')
    try {
      await api.post('/admin/pricing/force-update')
      setForceMessage('Pricing engine run complete — all prices recalculated')
      fetchPricing()
    } catch (err) {
      setForceMessage('Error running pricing engine')
    } finally {
      setForceRunning(false)
    }
  }

  return (
    <div className="dashboard">

      {/* header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ marginBottom: '6px' }}>Dynamic Pricing Engine</h2>
          <p style={{ fontSize: '14px', color: '#888', margin: 0 }}>
            Prices update automatically every 15 minutes based on ticket demand. You can also simulate, override and force-run from here.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button className="btn btn-outline" style={{ padding: '9px 18px' }} onClick={fetchPricing}>
            🔄 Refresh
          </button>
          <button
            className="btn btn-primary"
            style={{ padding: '9px 18px' }}
            onClick={handleForceRun}
            disabled={forceRunning}
          >
            {forceRunning ? 'Running...' : '⚡ Force Run Engine'}
          </button>
        </div>
      </div>

      {forceMessage && (
        <div className="form-success" style={{ marginBottom: '20px' }}>{forceMessage}</div>
      )}

      {/* tier legend */}
      <div style={{ background: '#fff', borderRadius: '12px', padding: '18px 20px', border: '1px solid #ebebeb', marginBottom: '28px' }}>
        <p style={{ fontSize: '13px', fontWeight: 600, color: '#555', marginBottom: '12px' }}>Pricing Tiers</p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {TIERS.map(tier => (
            <div key={tier.label} style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              background: '#f8f8f8', borderRadius: '8px', padding: '8px 12px'
            }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: tier.color, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#333' }}>{tier.label}</div>
                <div style={{ fontSize: '11px', color: '#888' }}>{tier.range} → <strong style={{ color: tier.color }}>{tier.multiplier}</strong></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* events list */}
      {loading ? (
        <div className="loading">Loading pricing data...</div>
      ) : events.length === 0 ? (
        <div className="empty">
          No upcoming approved events. Create and approve an event first to see it here.
        </div>
      ) : (
        events.map(event => (
          <EventPricingCard
            key={event.id}
            event={event}
            onSimulate={handleSimulate}
            onOverride={handleOverride}
            onForceRefresh={fetchPricing}
          />
        ))
      )}
    </div>
  )
}

export default PricingEnginePage
