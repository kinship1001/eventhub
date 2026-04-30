import React, { useEffect, useState, useRef } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'

// landing page after stripe checkout
// reads ?session_id from the url, asks the backend to verify the payment
// with stripe, and shows the confirmed ticket once it comes back

function PaymentSuccessPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const sessionId = params.get('session_id')

  const [status, setStatus] = useState('verifying') // verifying | success | error
  const [ticket, setTicket] = useState(null)
  const [error, setError] = useState('')

  // react 18 strict mode mounts effects twice in dev which double-fires this
  // use a ref to skip the second run
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    if (!sessionId) {
      navigate('/')
      return
    }

    api.post('/tickets/confirm-payment', { session_id: sessionId })
      .then(res => {
        setTicket(res.data.ticket)
        setStatus('success')
      })
      .catch(err => {
        setError(err.response?.data?.message || 'could not verify your payment')
        setStatus('error')
      })
  }, [sessionId, navigate])

  // pull the booking ref out of the qr_code json blob the backend stores
  let bookingRef = null
  if (ticket?.qr_code) {
    try {
      bookingRef = JSON.parse(ticket.qr_code).ref
    } catch (e) {
      bookingRef = ticket.qr_code
    }
  }

  return (
    <div className="page" style={{ maxWidth: '560px', textAlign: 'center', paddingTop: '60px' }}>
      {status === 'verifying' && (
        <>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>⏳</div>
          <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px' }}>Verifying your payment...</h2>
          <p style={{ color: '#888', fontSize: '14px' }}>
            Just checking with Stripe that everything went through. This usually takes a second.
          </p>
        </>
      )}

      {status === 'success' && (
        <>
          <div style={{ fontSize: '52px', marginBottom: '14px' }}>✅</div>
          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>Payment Confirmed!</h2>
          <p style={{ color: '#555', fontSize: '15px', marginBottom: '24px' }}>
            Your booking is confirmed and a confirmation email is on the way.
          </p>

          {ticket && (
            <div style={{
              background: '#fff', border: '1px solid #ebebeb', borderRadius: '12px',
              padding: '20px 24px', textAlign: 'left', marginBottom: '20px'
            }}>
              <p style={{ fontSize: '13px', color: '#888', marginBottom: '4px' }}>Booking Reference</p>
              <p style={{ fontFamily: 'monospace', fontSize: '14px', wordBreak: 'break-all', marginBottom: '14px' }}>
                {bookingRef || '—'}
              </p>

              <p style={{ fontSize: '13px', color: '#888', marginBottom: '4px' }}>Tickets</p>
              <p style={{ fontSize: '15px', fontWeight: 500, marginBottom: '14px' }}>{ticket.quantity}</p>

              <p style={{ fontSize: '13px', color: '#888', marginBottom: '4px' }}>Total Paid</p>
              <p style={{ fontSize: '15px', fontWeight: 500 }}>£{parseFloat(ticket.total_paid).toFixed(2)}</p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <Link to="/my-tickets">
              <button className="btn btn-primary" style={{ padding: '11px 24px' }}>View My Tickets</button>
            </Link>
            <Link to="/">
              <button className="btn btn-outline" style={{ padding: '11px 24px' }}>Browse More Events</button>
            </Link>
          </div>
        </>
      )}

      {status === 'error' && (
        <>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>⚠️</div>
          <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px' }}>Something went wrong</h2>
          <p style={{ color: '#dc2626', fontSize: '14px', marginBottom: '20px' }}>{error}</p>
          <p style={{ fontSize: '13px', color: '#888', marginBottom: '24px' }}>
            If you were charged, your booking will still be created — check My Tickets in a minute. Otherwise try booking again.
          </p>
          <Link to="/my-tickets">
            <button className="btn btn-primary" style={{ padding: '11px 24px' }}>Go to My Tickets</button>
          </Link>
        </>
      )}
    </div>
  )
}

export default PaymentSuccessPage
