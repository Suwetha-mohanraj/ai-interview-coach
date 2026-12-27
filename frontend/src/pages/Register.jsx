import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Register = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const passwordRef = useRef(null)

  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const emailRegex = /^[a-z0-9._%+-]+@gmail\.com$/
  const passwordRules = [
    { label: 'At least 8 characters', test: (v) => v.length >= 8 },
    { label: '1 uppercase letter (A-Z)', test: (v) => /[A-Z]/.test(v) },
    { label: '1 lowercase letter (a-z)', test: (v) => /[a-z]/.test(v) },
    { label: '1 number (0-9)', test: (v) => /\d/.test(v) },
    { label: '1 special character (!@#$%^&*)', test: (v) => /[!@#$%^&*]/.test(v) }
  ]

  const isEmailValid = form.email.length === 0 ? null : emailRegex.test(form.email)
  const isPasswordValid = passwordRules.every(r => r.test(form.password))

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleEmailKeyDown = (e) => {
    if ((e.key === 'Tab' || e.key === 'Enter') && emailRegex.test(form.email)) {
      e.preventDefault()
      passwordRef.current?.focus()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.password) return setError('All fields are required')
    if (!emailRegex.test(form.email)) return setError('Only Gmail addresses allowed (name@gmail.com)')
    if (!isPasswordValid) return setError('Password does not meet all requirements')
    setLoading(true)
    try {
      await register(form.name, form.email, form.password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      style={{ background: 'var(--bg-primary)' }}>

      <div style={{
        position: 'absolute', width: '500px', height: '500px',
        borderRadius: '50%', top: '50%', left: '50%',
        background: `radial-gradient(circle, var(--orb-color) 0%, transparent 70%)`,
        animation: 'pulseOrb 4s ease-in-out infinite', pointerEvents: 'none'
      }} />

      <div className="glass-card animate-fade-up" style={{
        width: '100%', maxWidth: '420px',
        padding: '36px', position: 'relative', zIndex: 1
      }}>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '28px' }}>
          <div className="animate-float" style={{
            width: '48px', height: '48px', borderRadius: '14px',
            background: '#4F46E5', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '22px', marginBottom: '14px'
          }}>🎯</div>
          <h1 style={{ fontSize: '20px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
            Create your account
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Start practicing smarter interviews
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
              Full name
            </label>
            <input name="name" type="text" value={form.name}
              onChange={handleChange} placeholder="Your name"
              className="dark-input" />
          </div>

          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Email address
            </label>
            <input name="email" type="email" value={form.email}
              onChange={handleChange} onKeyDown={handleEmailKeyDown}
              placeholder="name@gmail.com"
              className={`dark-input ${isEmailValid === null ? '' : isEmailValid ? 'valid' : 'invalid'}`} />
            {form.email.length > 0 && (
              <p style={{ fontSize: '11px', marginTop: '4px', color: isEmailValid ? 'var(--success)' : 'var(--danger)' }}>
                {isEmailValid ? '✓ Valid Gmail address' : '✗ Must be a Gmail address'}
              </p>
            )}
          </div>

          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Password
            </label>
            <input name="password" type="password" ref={passwordRef}
              value={form.password} onChange={handleChange}
              placeholder="Create a strong password"
              className={`dark-input ${form.password.length === 0 ? '' : isPasswordValid ? 'valid' : 'invalid'}`} />
            {form.password.length > 0 && (
              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {passwordRules.map(rule => {
                  const pass = rule.test(form.password)
                  return (
                    <p key={rule.label} style={{
                      fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px',
                      color: pass ? 'var(--success)' : 'var(--text-muted)'
                    }}>
                      <span>{pass ? '✓' : '○'}</span>{rule.label}
                    </p>
                  )
                })}
              </div>
            )}
          </div>

          <button type="submit" className="btn-accent" disabled={loading}
            style={{ padding: '12px', fontSize: '14px', marginTop: '4px', borderRadius: '12px' }}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '20px' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#818CF8', textDecoration: 'none', fontWeight: 500 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Register