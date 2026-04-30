import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

function StarRating({ rating, interactive = false, onSelect }) {
  const [hovered, setHovered] = useState(0)

  return (
    <div style={{ display: 'flex', gap: '4px' }}>
      {[1, 2, 3, 4, 5].map(star => (
        <span
          key={star}
          style={{
            fontSize: interactive ? '28px' : '18px',
            cursor: interactive ? 'pointer' : 'default',
            color: star <= (interactive ? (hovered || rating) : rating) ? '#f59e0b' : '#d1d5db',
            transition: 'color 0.1s'
          }}
          onClick={() => interactive && onSelect && onSelect(star)}
          onMouseEnter={() => interactive && setHovered(star)}
          onMouseLeave={() => interactive && setHovered(0)}
        >
          ★
        </span>
      ))}
    </div>
  )
}

function ReviewsSection({ eventId }) {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [reviews, setReviews] = useState([])
  const [avgRating, setAvgRating] = useState(null)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    fetchReviews()
  }, [eventId])

  const fetchReviews = async () => {
    try {
      const res = await api.get(`/reviews/${eventId}`)
      setReviews(res.data.reviews)
      setAvgRating(res.data.avg_rating)
      setTotal(res.data.total)
    } catch (err) {
      console.error('could not load reviews')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) { navigate('/login'); return }
    if (rating === 0) { setError('please select a rating'); return }

    setSubmitting(true)
    setError('')

    try {
      await api.post(`/reviews/${eventId}`, { rating, comment })
      setSuccess('thanks for your review!')
      setRating(0)
      setComment('')
      fetchReviews()
    } catch (err) {
      setError(err.response?.data?.message || 'could not submit review')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div id="reviews" style={{ marginTop: '48px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 700 }}>Reviews</h2>
        {avgRating && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <StarRating rating={Math.round(avgRating)} />
            <span style={{ fontSize: '15px', color: '#555' }}>
              {avgRating} out of 5 ({total} {parseInt(total) === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}
      </div>

      {/* leave a review form */}
      <div style={{ background: '#f8f9ff', borderRadius: '12px', padding: '24px', marginBottom: '32px', border: '1px solid #e8edf8' }}>
        <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '16px' }}>Leave a Review</h3>

        {!user && (
          <p style={{ color: '#888', fontSize: '14px' }}>
            <span style={{ color: '#2563eb', cursor: 'pointer' }} onClick={() => navigate('/login')}>Log in</span> to leave a review
          </p>
        )}

        {user && (
          <form onSubmit={handleSubmit}>
            {error && <div className="form-error" style={{ marginBottom: '12px' }}>{error}</div>}
            {success && <div className="form-success" style={{ marginBottom: '12px' }}>{success}</div>}

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '14px', fontWeight: 500, display: 'block', marginBottom: '8px' }}>
                Your Rating
              </label>
              <StarRating rating={rating} interactive onSelect={setRating} />
            </div>

            <div className="form-group">
              <label>Comment (optional)</label>
              <textarea
                placeholder="Tell others what you thought of the event..."
                value={comment}
                onChange={e => setComment(e.target.value)}
                style={{ minHeight: '80px' }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ padding: '10px 24px' }}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}
      </div>

      {/* reviews list */}
      {loading ? (
        <div className="loading" style={{ padding: '20px' }}>Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="empty" style={{ padding: '20px' }}>No reviews yet — be the first!</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {reviews.map(review => (
            <div
              key={review.id}
              style={{ background: '#fff', borderRadius: '10px', padding: '18px', border: '1px solid #ebebeb' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: '15px' }}>{review.reviewer_name}</span>
                  <div style={{ marginTop: '4px' }}>
                    <StarRating rating={review.rating} />
                  </div>
                </div>
                <span style={{ fontSize: '13px', color: '#aaa' }}>
                  {new Date(review.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              {review.comment && (
                <p style={{ fontSize: '14px', color: '#444', lineHeight: 1.6, marginTop: '8px' }}>{review.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ReviewsSection
