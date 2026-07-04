import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api/axios'

const ScoreRing = ({ score }) => {
  const radius = 28
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = score >= 70 ? '#10B981' : score >= 40 ? '#F59E0B' : '#EF4444'

  return (
    <div className="relative w-16 h-16 flex-shrink-0">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="5" />
        <circle
          cx="32" cy="32" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-semibold" style={{ color }}>{score}</span>
      </div>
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

      // Check if evaluation is still pending
      const hasPendingScores = data.responses.some(r => r.score === null)
      if (hasPendingScores) {
        setEvaluating(true)
      } else {
        setEvaluating(false)
      }
    } catch (err) {
      console.error('Fetch session error:', err)
      navigate('/dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSession()
  }, [sessionId])

  // Poll every 3 seconds while evaluation is pending
  useEffect(() => {
    if (!evaluating) return
    const interval = setInterval(fetchSession, 3000)
    return () => clearInterval(interval)
  }, [evaluating])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const scoredResponses = responses.filter(r => r.score !== null)
  const avgScore = scoredResponses.length > 0
    ? Math.round(scoredResponses.reduce((a, r) => a + r.score, 0) / scoredResponses.length)
    : null

  const scoreColor = avgScore >= 70 ? 'text-green-600' : avgScore >= 40 ? 'text-amber-500' : 'text-red-500'
  const scoreBg = avgScore >= 70 ? 'bg-green-50 border-green-200' : avgScore >= 40 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🎯</span>
          <span className="font-semibold text-gray-900 text-sm">AI Interview Coach</span>
        </div>
        <button onClick={() => navigate('/dashboard')} className="text-sm text-gray-500 hover:text-gray-700">
          Back to Dashboard
        </button>
      </div>

      <main className="max-w-3xl mx-auto px-6 py-8">

        {/* Completion banner */}
        <div className="bg-indigo-600 rounded-2xl p-6 text-white text-center mb-6">
          <div className="text-5xl mb-3">🎉</div>
          <h1 className="text-2xl font-semibold mb-1">Interview Complete!</h1>
          <p className="text-indigo-200 text-sm">
            {responses.length} questions answered for {session?.role_applied}
          </p>
        </div>

        {/* AI evaluating banner */}
        {evaluating && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-blue-800">AI is evaluating your answers...</p>
              <p className="text-xs text-blue-600 mt-0.5">Scores and feedback will appear automatically in a few seconds.</p>
            </div>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <div className="text-2xl font-semibold text-gray-900">{responses.length}</div>
            <div className="text-sm text-gray-500 mt-1">Questions answered</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <div className="text-2xl font-semibold text-gray-900">
              {responses.length > 0
                ? Math.round(responses.reduce((a, r) => a + (r.time_taken_seconds || 0), 0) / responses.length)
                : 0}s
            </div>
            <div className="text-sm text-gray-500 mt-1">Avg time per Q</div>
          </div>
          <div className={`rounded-xl border p-5 text-center ${avgScore !== null ? scoreBg : 'bg-white border-gray-200'}`}>
            <div className={`text-2xl font-semibold ${avgScore !== null ? scoreColor : 'text-gray-400'}`}>
              {avgScore !== null ? `${avgScore}%` : evaluating ? '...' : '—'}
            </div>
            <div className="text-sm text-gray-500 mt-1">AI score</div>
          </div>
        </div>

        {/* Q&A list with AI feedback */}
        <h2 className="text-base font-semibold text-gray-900 mb-4">Your answers & AI feedback</h2>
        <div className="space-y-4">
          {responses.map((r, i) => (
            <div key={r._id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              {/* Question header */}
              <div
                className="p-5 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => setExpanded(expanded === i ? null : i)}
              >
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{r.question_text}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-400">⏱ {r.time_taken_seconds}s</span>
                      {r.score !== null ? (
                        <span className={`text-xs font-medium ${
                          r.score >= 70 ? 'text-green-600' : r.score >= 40 ? 'text-amber-500' : 'text-red-500'
                        }`}>
                          Score: {r.score}/100
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">
                          {evaluating ? 'Evaluating...' : 'Score pending'}
                        </span>
                      )}
                    </div>
                  </div>
                  {r.score !== null && <ScoreRing score={r.score} />}
                  <span className="text-gray-400 text-sm">{expanded === i ? '▲' : '▼'}</span>
                </div>
              </div>

              {/* Expandable content */}
              {expanded === i && (
                <div className="border-t border-gray-100 p-5 space-y-4">
                  {/* Your answer */}
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Your answer</p>
                    <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 leading-relaxed">
                      {r.answer_text || <span className="text-gray-400 italic">No answer provided</span>}
                    </p>
                  </div>

                  {r.score !== null && (
                    <>
                      {/* AI feedback */}
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">AI Feedback</p>
                        <div className="space-y-2">
                          {r.ai_feedback?.split(' | ').map((part, pi) => (
                            <div key={pi} className={`text-sm rounded-lg p-3 ${
                              pi === 0
                                ? 'bg-green-50 text-green-800'
                                : 'bg-amber-50 text-amber-800'
                            }`}>
                              {part}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Improved answer */}
                      {r.improved_answer && r.improved_answer !== r.answer_text && (
                        <div>
                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                            ✨ Improved answer
                          </p>
                          <p className="text-sm text-indigo-900 bg-indigo-50 rounded-lg p-3 leading-relaxed border border-indigo-100">
                            {r.improved_answer}
                          </p>
                        </div>
                      )}

                      {/* Keywords */}
                      {r.keywords_hit?.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                            Keywords matched
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {r.keywords_hit.map((kw, ki) => (
                              <span key={ki} className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                                ✓ {kw}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        {/* Video playback */}
{sessionStorage.getItem('session_video_url') && (
  <div className="bg-white rounded-2xl border border-gray-200 p-5 mt-6">
    <h2 className="text-base font-semibold text-gray-900 mb-3">📹 Your interview recording</h2>
    <video
      src={sessionStorage.getItem('session_video_url')}
      controls
      className="w-full rounded-xl border border-gray-200"
    />
    <p className="text-xs text-gray-400 mt-2 text-center">
      Review your body language and expressions
    </p>
  </div>
)}

        {/* Action buttons */}
        <div className="flex gap-3 mt-8">
          <button
            onClick={() => navigate('/start-interview')}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl text-sm transition-colors"
          >
            Practice Again 🔄
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl text-sm hover:bg-gray-50 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    </div>
  )
}

export default SessionSummary