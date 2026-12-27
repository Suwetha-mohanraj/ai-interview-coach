import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import ResumeUpload from '../components/ResumeUpload'
import ThemeToggle from '../components/ThemeToggle'

const Dashboard = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(user)

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>

      {/* Navbar */}
      <nav style={{
        borderBottom: '0.5px solid var(--border)',
        padding: '16px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'var(--nav-bg)', backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '10px',
            background: '#4F46E5', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '16px'
          }}>🎯</div>
          <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
            AI Interview Coach
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Hey, {currentUser?.name?.split(' ')[0]}!
          </span>
          <ThemeToggle />
          <button onClick={handleLogout} style={{
            background: 'transparent', border: '0.5px solid var(--border)',
            borderRadius: '8px', padding: '6px 12px', fontSize: '12px',
            color: 'var(--text-secondary)', cursor: 'pointer'
          }}>Logout</button>
        </div>
      </nav>

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>

        {/* Hero card */}
        <div className="animate-fade-up" style={{
          background: 'var(--hero-gradient)',
          border: '0.5px solid var(--hero-border)',
          borderRadius: '20px', padding: '28px',
          marginBottom: '20px', position: 'relative', overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute', width: '300px', height: '300px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, var(--orb-color), transparent)',
            top: '-80px', right: '-60px', pointerEvents: 'none'
          }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <div style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#4F46E5', animation: 'blink 1.5s ease-in-out infinite'
            }} />
            <span style={{ fontSize: '12px', color: '#818CF8' }}>
              {currentUser?.target_role
                ? `Preparing for: ${currentUser.target_role}`
                : 'Set your target role'}
            </span>
          </div>
          <h1 style={{
            fontSize: '24px', fontWeight: 500,
            color: 'var(--text-primary)', marginBottom: '4px'
          }}>
            Welcome, {currentUser?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            {currentUser?.total_sessions > 0
              ? `${currentUser.total_sessions} sessions completed · Keep going!`
              : 'Start your first practice session today'}
          </p>
        </div>

        {/* Stats */}
        <div className="animate-fade-up delay-100" style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px', marginBottom: '20px'
        }}>
          {[
            { icon: '📋', value: currentUser?.total_sessions ?? 0, label: 'Sessions done' },
            { icon: '📈', value: currentUser?.avg_score ? `${currentUser.avg_score}%` : '—', label: 'Avg score' },
            { icon: '🔥', value: '1 day', label: 'Current streak' }
          ].map((stat) => (
            <div key={stat.label} className="dark-card" style={{ padding: '20px' }}>
              <div style={{ fontSize: '22px', marginBottom: '10px' }}>{stat.icon}</div>
              <div style={{
                fontSize: '22px', fontWeight: 500,
                color: 'var(--text-primary)', marginBottom: '2px'
              }}>{stat.value}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Resume upload */}
        {!currentUser?.target_role && (
          <div className="animate-fade-up delay-200">
            <ResumeUpload onRoleSelected={setCurrentUser} />
          </div>
        )}

        {/* Role banner */}
        {currentUser?.target_role && (
          <div className="animate-fade-in" style={{
            background: 'var(--success-bg)',
            border: '0.5px solid var(--success-border)',
            borderRadius: '12px', padding: '14px 18px',
            marginBottom: '16px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between'
          }}>
            <div>
              <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--success)' }}>
                Target role set ✓
              </p>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {currentUser.target_role}
              </p>
            </div>
            <button
              onClick={() => setCurrentUser({ ...currentUser, target_role: '' })}
              style={{
                background: 'transparent', border: 'none',
                fontSize: '12px', color: 'var(--success)',
                cursor: 'pointer', textDecoration: 'underline'
              }}>
              Change role
            </button>
          </div>
        )}

        {/* Start CTA */}
        <div className="dark-card animate-fade-up delay-300" style={{ padding: '32px', textAlign: 'center' }}>
          <div style={{
            fontSize: '40px', marginBottom: '12px',
            animation: 'float 3s ease-in-out infinite'
          }}>🚀</div>
          <h2 style={{
            fontSize: '16px', fontWeight: 500,
            color: 'var(--text-primary)', marginBottom: '6px'
          }}>Ready to practice?</h2>
          <p style={{
            fontSize: '13px', color: 'var(--text-secondary)',
            marginBottom: '20px'
          }}>
            {currentUser?.target_role
              ? `Start a mock interview for ${currentUser.target_role}`
              : 'Set your target role above to begin'}
          </p>
          <button
            onClick={() => navigate('/start-interview')}
            disabled={!currentUser?.target_role}
            className="btn-accent"
            style={{
              padding: '12px 32px', fontSize: '14px',
              borderRadius: '12px',
              opacity: currentUser?.target_role ? 1 : 0.4
            }}
          >
            Start Interview →
          </button>
        </div>
      </main>
    </div>
  )
}

export default Dashboard