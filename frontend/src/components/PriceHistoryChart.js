import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../api/axios'

function PriceHistoryChart({ eventId, basePrice }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchHistory()
  }, [eventId])

  const fetchHistory = async () => {
    try {
      const res = await api.get(`/events/${eventId}/price-history`)
      // format the data for recharts
      const formatted = res.data.map(item => ({
        time: new Date(item.recorded_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        price: parseFloat(item.price),
        capacity: parseFloat(item.capacity_percent).toFixed(1)
      }))
      setHistory(formatted)
    } catch (err) {
      console.error('could not load price history')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return null

  if (history.length < 2) {
    return (
      <div style={{ marginTop: '32px', padding: '20px', background: '#f8f9ff', borderRadius: '12px', border: '1px solid #e8edf8' }}>
        <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>Price History</h3>
        <p style={{ fontSize: '14px', color: '#888' }}>
          Price history will appear here as tickets are sold and the dynamic pricing engine updates the price.
        </p>
      </div>
    )
  }

  // custom tooltip shown on hover
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '10px 14px' }}>
          <p style={{ margin: 0, fontWeight: 600, fontSize: '14px' }}>{label}</p>
          <p style={{ margin: '4px 0 0 0', color: '#2563eb', fontSize: '14px' }}>
            Price: £{payload[0].value.toFixed(2)}
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div style={{ marginTop: '32px' }}>
      <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '6px' }}>Price History</h3>
      <p style={{ fontSize: '13px', color: '#888', marginBottom: '16px' }}>
        How the ticket price has changed as demand increased — powered by the dynamic pricing engine
      </p>

      <div style={{ background: '#fff', borderRadius: '12px', padding: '20px', border: '1px solid #ebebeb' }}>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={history} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 12, fill: '#888' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#888' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `£${v}`}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#2563eb"
              strokeWidth={2.5}
              dot={{ fill: '#2563eb', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p style={{ fontSize: '12px', color: '#aaa', marginTop: '8px' }}>
        Base price: £{parseFloat(basePrice).toFixed(2)} — price increases as capacity fills
      </p>
    </div>
  )
}

export default PriceHistoryChart
