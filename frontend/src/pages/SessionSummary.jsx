import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api/axios'
import ThemeToggle from '../components/ThemeToggle'

const ScoreRing = ({ score }) => {
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = score >= 70 ? 'var(--success)' : score >= 40 ? 'var(--warning)' : 'var(--danger)'

  return (
    <div style={{ position: 'relative', width: '56px', height: '56px', flexShrink: 0 }}>
      <svg style={{ width: '56px', height: '56px', transform: 'rotate(-90deg)' }} viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="var(--border)" strokeWidth="4" />
        <circle cx="28" cy="28" r={radius} fill="none"
          stroke={color} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        fontSize: '12px', fontWeight: 600, color
      }}>{score}</div>
    </div>
  )
}

const SessionSummary = () => {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState(null)
  const [responses, setResponses] = useState([])
  const [loading, setLoading] = useState(true)
  const [evaluating, setEvaluating] = useState(false)
  const [expanded, setExpanded] = useState(null)

  const fetchSession = async () => {
    try {
      const { data } = await api.get(`/sessions/${sessionId}`)
      setSession(data.session)
      setResponses(data.responses)
      setEvaluating(data.responses.some(r => r.score === null))
    } catch {
      navigate('/dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchSession() }, [sessionId])

  useEffect(() => {
    if (!evaluating) return
    const interval = setInterval(fetchSession, 3000)
    return () => clearInterval(interval)
  }, [evaluating])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '32px', height: '32px', border: '3px solid #4F46E5', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    )
  }

  const scoredResponses = responses.filter(r => r.score !== null)
  const avgScore = scoredResponses.length > 0
    ? Math.round(scoredResponses.reduce((a, r) => a + r.score, 0) / scoredResponses.length)
    : null
  const scoreColor = avgScore >= 70 ? 'var(--success)' : avgScore >= 40 ? 'var(--warning)' : 'var(--danger)'

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>

      {/* Navbar */}
      <div style={{
        background: 'var(--nav-bg)', backdropFilter: 'blur(12px)',
        borderBottom: '0.5px solid var(--border)',
        padding: '14px 24px', display: 'flex',
        alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '8px',
            background: '#4F46E5', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '14px'
          }}>🎯</div>
          <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
            AI Interview Coach
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ThemeToggle />
          <button onClick={() => navigate('/dashboard')} style={{
            background: 'transparent', border: '0.5px solid var(--border)',
            borderRadius: '8px', padding: '6px 12px', fontSize: '12px',
            color: 'var(--text-secondary)', cursor: 'pointer'
          }}>← Dashboard</button>
        </div>
      </div>

      <main style={{ maxWidth: '760px', margin: '0 auto', padding: '28px 24px' }}>

        {/* Completion banner */}
        <div className="animate-bounce-in" style={{
          background: 'var(--hero-gradient)',
          border: '0.5px solid var(--hero-border)',
          borderRadius: '20px', padding: '28px',
          textAlign: 'center', marginBottom: '20px',
          position: 'relative', overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute', width: '200px', height: '200px', borderRadius: '50%',
            background: 'radial-gradient(circle, var(--orb-color), transparent)',
            top: '-60px', right: '-40px', pointerEvents: 'none'
          }} />
          <div style={{ fontSize: '44px', marginBottom: '10px' }}>🎉</div>
          <h1 style={{ fontSize: '22px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
            Interview Complete!
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            {responses.length} questions answered for {session?.role_applied}
          </p>
        </div>

        {/* Evaluating banner */}
        {evaluating && (
          <div className="animate-fade-in" style={{
            background: 'rgba(59,130,246,0.08)', border: '0.5px solid rgba(59,130,246,0.2)',
            borderRadius: '12px', padding: '14px 16px', marginBottom: '16px',
            display: 'flex', alignItems: 'center', gap: '10px'
          }}>
            <div style={{ width: '16px', height: '16px', border: '2px solid #60A5FA', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', flexShrink: 0 }} />
            <div>
              <p style={{ fontSize: '13px', fontWeight: 500, color: '#60A5FA' }}>AI is evaluating your answers...</p>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Scores and feedback will appear automatically in a few seconds.</p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '20px' }}>
          {[
            { label: 'Questions', value: responses.length, color: '#818CF8' },
            { label: 'AI score', value: avgScore !== null ? `${avgScore}%` : evaluating ? '...' : '—', color: scoreColor },
            {
              label: 'Avg time',
              value: responses.length > 0 ? `${Math.round(responses.reduce((a, r) => a + (r.time_taken_seconds || 0), 0) / responses.length)}s` : '—',
              color: 'var(--warning)'
            }
          ].map(stat => (
            <div key={stat.label} className="dark-card" style={{ padding: '18px', textAlign: 'center' }}>
              <div style={{ fontSize: '22px', fontWeight: 500, color: stat.color, marginBottom: '4px' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Video playback */}
        {sessionStorage.getItem('session_video_url') && (
          <div className="dark-card" style={{ padding: '20px', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '12px' }}>
              📹 Your interview recording
            </h2>
            <video src={sessionStorage.getItem('session_video_url')} controls
              style={{ width: '100%', borderRadius: '12px', border: '0.5px solid var(--border)' }} />
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px', textAlign: 'center' }}>
              Review your body language and expressions
            </p>
          </div>
        )}

        {/* Q&A */}
        <h2 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '12px' }}>
          Your answers & AI feedback
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {responses.map((r, i) => (
            <div key={r._id} className="dark-card" style={{ overflow: 'hidden' }}>

              {/* Question header */}
              <div onClick={() => setExpanded(expanded === i ? null : i)}
                style={{ padding: '16px 18px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span style={{
                  width: '22px', height: '22px', borderRadius: '50%',
                  background: 'var(--accent-light)', color: '#818CF8',
                  fontSize: '11px', fontWeight: 600, display: 'flex',
                  alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px'
                }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {r.question_text}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>⏱ {r.time_taken_seconds}s</span>
                    {r.score !== null ? (
                      <span style={{
                        fontSize: '11px', fontWeight: 500,
                        color: r.score >= 70 ? 'var(--success)' : r.score >= 40 ? 'var(--warning)' : 'var(--danger)'
                      }}>Score: {r.score}/100</span>
                    ) : (
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {evaluating ? 'Evaluating...' : 'Pending'}
                      </span>
                    )}
                  </div>
                </div>
                {r.score !== null && <ScoreRing score={r.score} />}
                <span style={{ color: 'var(--text-secondary)', fontSize: '12px', flexShrink: 0, marginTop: '2px' }}>
                  {expanded === i ? '▲' : '▼'}
                </span>
              </div>

              {/* Expanded content */}
              {expanded === i && (
                <div style={{ borderTop: '0.5px solid var(--border)', padding: '16px 18px' }}>

                  {/* Your answer */}
                  <p style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                    Your answer
                  </p>
                  <p style={{
                    fontSize: '13px', color: 'var(--text-primary)',
                    background: 'var(--bg-primary)', borderRadius: '10px',
                    padding: '12px', lineHeight: 1.7, marginBottom: '14px',
                    border: '0.5px solid var(--border)',
                    fontStyle: r.answer_text ? 'normal' : 'italic',
                    color: r.answer_text ? 'var(--text-primary)' : 'var(--text-secondary)'
                  }}>
                    {r.answer_text || 'No answer provided'}
                  </p>

                  {r.score !== null && (
                    <>
                      {/* AI feedback */}
                      <p style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                        AI Feedback
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
                        {r.ai_feedback?.split(' | ').map((part, pi) => (
                          <div key={pi} style={{
                            fontSize: '13px', borderRadius: '10px', padding: '10px 12px',
                            background: pi === 0 ? 'var(--success-bg)' : 'rgba(245,158,11,0.08)',
                            border: `0.5px solid ${pi === 0 ? 'var(--success-border)' : 'rgba(245,158,11,0.2)'}`,
                            color: pi === 0 ? 'var(--success)' : 'var(--warning)'
                          }}>{part}</div>
                        ))}
                      </div>

                      {/* Improved answer */}
                      {r.improved_answer && r.improved_answer !== r.answer_text && (
                        <>
                          <p style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                            ✨ Improved answer
                          </p>
                          <p style={{
                            fontSize: '13px', color: '#818CF8', lineHeight: 1.7,
                            background: 'var(--accent-light)', borderRadius: '10px',
                            padding: '12px', border: '0.5px solid var(--border-accent)',
                            marginBottom: '14px'
                          }}>{r.improved_answer}</p>
                        </>
                      )}

                      {/* Keywords */}
                      {r.keywords_hit?.length > 0 && (
                        <>
                          <p style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                            Keywords matched
                          </p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {r.keywords_hit.map((kw, ki) => (
                              <span key={ki} style={{
                                fontSize: '11px', padding: '3px 10px', borderRadius: '99px',
                                background: 'var(--success-bg)', color: 'var(--success)',
                                border: '0.5px solid var(--success-border)'
                              }}>✓ {kw}</span>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
          <button onClick={() => navigate('/start-interview')} className="btn-accent"
            style={{ flex: 1, padding: '13px', fontSize: '14px', borderRadius: '12px' }}>
            Practice Again 🔄
          </button>
          <button onClick={() => navigate('/dashboard')} style={{
            flex: 1, padding: '13px', borderRadius: '12px', cursor: 'pointer',
            border: '0.5px solid var(--border)', background: 'transparent',
            fontSize: '14px', color: 'var(--text-primary)'
          }}>
            Back to Dashboard
          </button>
        </div>
      </main>
    </div>
  )
}

export default SessionSummary