import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Login = () => {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) return setError('Please enter your email and password')
    setLoading(true)
    try {
      await login(form.email, form.password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      style={{ background: 'var(--bg-primary)' }}>

      {/* Animated orb */}
      <div style={{
        position: 'absolute', width: '500px', height: '500px',
        borderRadius: '50%', top: '50%', left: '50%',
        background: `radial-gradient(circle, var(--orb-color) 0%, transparent 70%)`,
        animation: 'pulseOrb 4s ease-in-out infinite',
        pointerEvents: 'none'
      }} />

      {/* Grid pattern */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.03,
        backgroundImage: `linear-gradient(var(--grid-color) 1px, transparent 1px), linear-gradient(90deg, var(--grid-color) 1px, transparent 1px)`,
        backgroundSize: '40px 40px', pointerEvents: 'none'
      }} />

      <div className="glass-card animate-fade-up" style={{
        width: '100%', maxWidth: '400px',
        padding: '36px', position: 'relative', zIndex: 1
      }}>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '28px' }}>
          <div className="animate-float" style={{
            width: '48px', height: '48px', borderRadius: '14px',
            background: '#4F46E5', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '22px', marginBottom: '14px'
          }}>🎯</div>
          <h1 style={{ fontSize: '20px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
            Welcome back
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Sign in to continue your practice
          </p>
        </div>

        {error && (
          <div className="animate-fade-in" style={{
            background: 'var(--danger-bg)',
            border: '0.5px solid var(--danger-border)',
            borderRadius: '10px', padding: '10px 14px',
            fontSize: '13px', color: 'var(--danger-text)', marginBottom: '18px'
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Email address
            </label>
            <input name="email" type="email" value={form.email}
              onChange={handleChange} placeholder="name@gmail.com"
              className="dark-input" />
          </div>

          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Password
            </label>
            <input name="password" type="password" value={form.password}
              onChange={handleChange} placeholder="••••••••"
              className="dark-input" />
          </div>

          <button type="submit" className="btn-accent" disabled={loading}
            style={{ padding: '12px', fontSize: '14px', marginTop: '4px', borderRadius: '12px' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '20px' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: '#818CF8', textDecoration: 'none', fontWeight: 500 }}>
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Login