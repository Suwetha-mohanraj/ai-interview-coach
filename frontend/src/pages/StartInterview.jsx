import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import ThemeToggle from '../components/ThemeToggle'

const StartInterview = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [difficulty, setDifficulty] = useState('mixed')
  const [questionCount, setQuestionCount] = useState(5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [currentRole, setCurrentRole] = useState(user?.target_role || '')

  useEffect(() => {
    const fetchLatestUser = async () => {
      try {
        const { data } = await api.get('/users/profile')
        setCurrentRole(data.user.target_role || '')
      } catch {
        setCurrentRole(user?.target_role || '')
      }
    }
    fetchLatestUser()
  }, [])

  const handleStart = async () => {
    setLoading(true); setError('')
    try {
      const { data } = await api.post('/sessions', {
        role: currentRole, difficulty, question_count: questionCount
      })
      sessionStorage.setItem('interview_questions', JSON.stringify(data.questions))
      sessionStorage.setItem('interview_session', JSON.stringify(data.session))
      navigate(`/interview/${data.session._id}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const difficulties = [
    { value: 'easy', label: 'Easy', desc: 'Basic concepts', emoji: '🟢' },
    { value: 'medium', label: 'Medium', desc: 'Intermediate', emoji: '🟡' },
    { value: 'hard', label: 'Hard', desc: 'Advanced', emoji: '🔴' },
    { value: 'mixed', label: 'Mixed', desc: 'All levels', emoji: '🎲' }
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>

      {/* Navbar */}
      <nav style={{
        borderBottom: '0.5px solid var(--border)',
        padding: '14px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'var(--nav-bg)', backdropFilter: 'blur(12px)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '8px',
            background: '#4F46E5', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '14px'
          }}>🎯</div>
          <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
            AI Interview Coach
          </span>
        </div>
        <ThemeToggle />
      </nav>

      {/* Content */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="glass-card animate-fade-up" style={{ width: '100%', maxWidth: '480px', padding: '36px' }}>

          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div style={{ fontSize: '36px', marginBottom: '12px', animation: 'float 3s ease-in-out infinite' }}>🎤</div>
            <h1 style={{ fontSize: '20px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Interview Setup
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Preparing for: <span style={{ color: '#818CF8', fontWeight: 500 }}>{currentRole}</span>
            </p>
          </div>

          {error && (
            <div style={{
              background: 'var(--danger-bg)', border: '0.5px solid var(--danger-border)',
              borderRadius: '10px', padding: '10px 14px', fontSize: '13px',
              color: 'var(--danger-text)', marginBottom: '18px'
            }}>{error}</div>
          )}

          {/* Question count */}
          <div style={{ marginBottom: '22px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '10px' }}>
              Number of questions
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {[5, 7, 10].map(count => (
                <button key={count} onClick={() => setQuestionCount(count)} style={{
                  flex: 1, padding: '12px 8px', borderRadius: '12px', cursor: 'pointer',
                  border: `0.5px solid ${questionCount === count ? 'var(--border-accent)' : 'var(--border)'}`,
                  background: questionCount === count ? 'var(--accent-light)' : 'transparent',
                  color: questionCount === count ? '#818CF8' : 'var(--text-secondary)',
                  fontSize: '13px', fontWeight: questionCount === count ? 500 : 400,
                  transition: 'all 0.2s'
                }}>
                  {count} questions
                  <div style={{ fontSize: '11px', opacity: 0.6, marginTop: '2px' }}>
                    ~{count === 5 ? '8' : count === 7 ? '12' : '17'} mins
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div style={{ marginBottom: '22px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '10px' }}>
              Difficulty level
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {difficulties.map(d => (
                <button key={d.value} onClick={() => setDifficulty(d.value)} style={{
                  padding: '14px', borderRadius: '12px', cursor: 'pointer', textAlign: 'left',
                  border: `0.5px solid ${difficulty === d.value ? 'var(--border-accent)' : 'var(--border)'}`,
                  background: difficulty === d.value ? 'var(--accent-light)' : 'transparent',
                  transition: 'all 0.2s'
                }}>
                  <div style={{ fontSize: '18px', marginBottom: '6px' }}>{d.emoji}</div>
                  <div style={{
                    fontSize: '13px', fontWeight: 500, marginBottom: '2px',
                    color: difficulty === d.value ? '#818CF8' : 'var(--text-primary)'
                  }}>{d.label}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{d.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Tips */}
          <div style={{
            background: 'var(--accent-light)', border: '0.5px solid var(--border-accent)',
            borderRadius: '12px', padding: '14px', marginBottom: '20px'
          }}>
            <p style={{ fontSize: '12px', color: '#818CF8', fontWeight: 500, marginBottom: '8px' }}>
              💡 Tips for best results
            </p>
            {[
              'Answer in full sentences, not just keywords',
              'Use the STAR method for behavioral questions',
              'You have 90 seconds per question'
            ].map(tip => (
              <p key={tip} style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                • {tip}
              </p>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => navigate('/dashboard')} style={{
              padding: '12px 20px', borderRadius: '12px', cursor: 'pointer',
              border: '0.5px solid var(--border)', background: 'transparent',
              fontSize: '13px', color: 'var(--text-secondary)'
            }}>Back</button>
            <button onClick={handleStart} disabled={loading} className="btn-accent"
              style={{ flex: 1, padding: '12px', fontSize: '14px', borderRadius: '12px' }}>
              {loading ? 'Setting up...' : 'Start Interview 🚀'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StartInterview