import React, { useEffect, useRef } from 'react'

// using leaflet for maps - completely free, no api key, no billing
// loaded from CDN so no npm install needed

function EventMap({ lat, lng, title, location }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)

  useEffect(() => {
    // load leaflet css and js from cdn if not already loaded
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }

    if (!window.L) {
      const script = document.createElement('script')
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      script.onload = () => initMap()
      document.head.appendChild(script)
    } else {
      initMap()
    }

    return () => {
      // clean up map on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [lat, lng])

  const initMap = () => {
    if (!mapRef.current || mapInstanceRef.current) return

    const L = window.L
    const map = L.map(mapRef.current).setView([lat, lng], 15)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map)

    // custom blue marker
    const icon = L.divIcon({
      html: `<div style="
        background: #2563eb;
        width: 32px; height: 32px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid #fff;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      className: ''
    })

    L.marker([lat, lng], { icon })
      .addTo(map)
      .bindPopup(`<strong>${title}</strong><br>${location}`)
      .openPopup()

    mapInstanceRef.current = map
  }

  if (!lat || !lng) {
    return (
      <div style={{
        background: '#f8f9ff', borderRadius: '12px', padding: '20px',
        border: '1px solid #e8edf8', textAlign: 'center', color: '#aaa', fontSize: '14px'
      }}>
        📍 Map not available — no coordinates for this venue
      </div>
    )
  }

  return (
    <div style={{ marginTop: '32px' }}>
      <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>Location</h3>
      <p style={{ fontSize: '14px', color: '#666', marginBottom: '12px' }}>📍 {location}</p>
      <div
        ref={mapRef}
        style={{ height: '280px', borderRadius: '12px', overflow: 'hidden', border: '1px solid #ebebeb' }}
      />
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
        target="_blank"
        rel="noreferrer"
        style={{ fontSize: '13px', color: '#2563eb', display: 'inline-block', marginTop: '8px' }}
      >
        Open in Google Maps →
      </a>
    </div>
  )
}

export default EventMap
