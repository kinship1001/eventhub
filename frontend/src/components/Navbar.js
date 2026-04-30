import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showMenu, setShowMenu] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
    setShowMenu(false)
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">EventHub</Link>

      <div className="navbar-links">
        <Link to="/">Browse Events</Link>

        {!user && (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">
              <button className="btn btn-primary">Sign Up</button>
            </Link>
          </>
        )}

        {user && user.role === 'attendee' && (
          <Link to="/my-tickets">My Tickets</Link>
        )}

        {user && user.role === 'organiser' && (
          <>
            <Link to="/organiser/dashboard">My Events</Link>
            <Link to="/organiser/create">+ Create Event</Link>
          </>
        )}

        {user && user.role === 'admin' && (
          <>
            <Link to="/admin/dashboard">Admin Panel</Link>
            <Link to="/admin/pricing">Pricing Engine</Link>
          </>
        )}

        {user && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowMenu(!showMenu)}
              style={{ background: '#eff6ff', border: 'none', borderRadius: '20px', padding: '7px 14px', cursor: 'pointer', fontSize: '14px', color: '#2563eb', fontWeight: 500 }}
            >
              {user.name.split(' ')[0]} ▾
            </button>

            {showMenu && (
              <div style={{
                position: 'absolute', right: 0, top: '40px', background: '#fff',
                border: '1px solid #e8e8e8', borderRadius: '10px', minWidth: '160px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: 200, overflow: 'hidden'
              }}>
                <Link
                  to="/profile/edit"
                  style={{ display: 'block', padding: '12px 16px', fontSize: '14px', color: '#333', borderBottom: '1px solid #f5f5f5' }}
                  onClick={() => setShowMenu(false)}
                >
                  Edit Profile
                </Link>
                <button
                  onClick={handleLogout}
                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '12px 16px', fontSize: '14px', color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar
