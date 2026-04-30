import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

function EditProfilePage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: user?.name || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      return setError('new passwords do not match')
    }

    if (form.newPassword && form.newPassword.length < 6) {
      return setError('new password must be at least 6 characters')
    }

    setLoading(true)

    try {
      const res = await api.put('/users/profile', {
        name: form.name,
        currentPassword: form.currentPassword || undefined,
        newPassword: form.newPassword || undefined
      })

      // update the name in auth context
      const token = localStorage.getItem('token')
      login(token, res.data.user)

      setSuccess('profile updated successfully')
      setForm(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }))
    } catch (err) {
      setError(err.response?.data?.message || 'could not update profile')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ maxWidth: '520px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '28px' }}>
        <button className="btn btn-outline" style={{ padding: '8px 16px' }} onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h2 style={{ fontSize: '26px', fontWeight: 700 }}>Edit Profile</h2>
      </div>

      {error && <div className="form-error">{error}</div>}
      {success && <div className="form-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #ebebeb', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '18px', color: '#333' }}>Account Details</h3>

          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Email</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              style={{ background: '#f5f5f5', color: '#888', cursor: 'not-allowed' }}
            />
            <p style={{ fontSize: '12px', color: '#aaa', marginTop: '4px' }}>email cannot be changed</p>
          </div>
        </div>

        <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #ebebeb', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px', color: '#333' }}>Change Password</h3>
          <p style={{ fontSize: '13px', color: '#aaa', marginBottom: '18px' }}>leave blank if you dont want to change it</p>

          <div className="form-group">
            <label>Current Password</label>
            <input
              type="password"
              name="currentPassword"
              placeholder="enter current password"
              value={form.currentPassword}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>New Password</label>
            <input
              type="password"
              name="newPassword"
              placeholder="at least 6 characters"
              value={form.newPassword}
              onChange={handleChange}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Confirm New Password</label>
            <input
              type="password"
              name="confirmPassword"
              placeholder="repeat new password"
              value={form.confirmPassword}
              onChange={handleChange}
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ padding: '12px 32px', width: '100%' }}
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}

export default EditProfilePage
