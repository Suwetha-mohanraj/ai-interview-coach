import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api/axios'
import useMediaRecorder from '../hooks/useMediaRecorder'
import ThemeToggle from '../components/ThemeToggle'

const TIMER_SECONDS = 90

const InterviewRoom = () => {
  const { sessionId } = useParams()
  const navigate = useNavigate()

  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS)
  const [submitting, setSubmitting] = useState(false)
  const [isAutoSubmitting, setIsAutoSubmitting] = useState(false)
  const [generatingFollowUp, setGeneratingFollowUp] = useState(false)
  const [sessionInfo, setSessionInfo] = useState(null)
  const [mode, setMode] = useState('text')
  const [sessionStarted, setSessionStarted] = useState(false)

  const timerRef = useRef(null)
  const startTimeRef = useRef(Date.now())
  const answerRef = useRef('')
  const currentIndexRef = useRef(0)
  const isSubmittingRef = useRef(false)
  const questionsRef = useRef([])

  const {
    isRecording, transcript, isTranscribing,
    error: recordingError, videoRef,
    startSessionRecording, stopSessionRecording,
    startVoiceAnswer, stopVoiceAnswer, resetTranscript
  } = useMediaRecorder()

  useEffect(() => {
    const stored = sessionStorage.getItem('interview_questions')
    const session = sessionStorage.getItem('interview_session')
    if (stored && session) {
      const parsedQ = JSON.parse(stored)
      const parsedS = JSON.parse(session)
      setQuestions(parsedQ)
      questionsRef.current = parsedQ
      setSessionInfo(parsedS)
    } else {
      navigate('/dashboard')
    }
  }, [])

  useEffect(() => {
    if (transcript) { setAnswer(transcript); answerRef.current = transcript }
  }, [transcript])

  useEffect(() => { answerRef.current = answer }, [answer])
  useEffect(() => { currentIndexRef.current = currentIndex }, [currentIndex])

  const handleModeSwitch = async (newMode) => {
    setMode(newMode)
    if (newMode === 'voice' && !sessionStarted) {
      await startSessionRecording()
      setSessionStarted(true)
    }
  }

  const safeResetTranscript = () => {
    if (typeof resetTranscript === 'function') resetTranscript()
  }

  const submitAnswer = useCallback(async (questionsList, index, answerText, autoSubmit = false) => {
    if (isSubmittingRef.current) return
    isSubmittingRef.current = true
    clearInterval(timerRef.current)

    if (isTranscribing && typeof stopVoiceAnswer === 'function') stopVoiceAnswer()

    const timeTaken = Math.round((Date.now() - startTimeRef.current) / 1000)
    const currentQ = questionsList[index]
    const isLast = index === questionsList.length - 1
    const shouldGenerateFollowUp = index >= 1 && !isLast

    if (shouldGenerateFollowUp) setGeneratingFollowUp(true)

    try {
      const { data } = await api.post(`/sessions/${sessionId}/response`, {
        question_text: currentQ.question_text,
        answer_text: answerText.trim() || '(No answer provided)',
        question_number: currentQ.question_number,
        time_taken_seconds: timeTaken,
        total_questions: questionsList.length,
        role: sessionInfo?.role_applied || '',
        generate_followup: shouldGenerateFollowUp
      })

      if (isLast) {
        if (typeof stopSessionRecording === 'function') stopSessionRecording()
        try { await api.patch(`/sessions/${sessionId}/complete`) } catch (e) {}
        sessionStorage.removeItem('interview_questions')
        sessionStorage.removeItem('interview_session')
        navigate(`/session-summary/${sessionId}`)
        return
      }

      let nextQuestions = [...questionsList]
      if (shouldGenerateFollowUp && data.follow_up_question) {
        nextQuestions[index + 1] = {
          ...nextQuestions[index + 1],
          question_text: data.follow_up_question,
          category: 'follow-up', difficulty: 'medium', is_followup: true
        }
        setQuestions(nextQuestions)
        questionsRef.current = nextQuestions
        sessionStorage.setItem('interview_questions', JSON.stringify(nextQuestions))
      }

      setAnswer(''); answerRef.current = ''
      safeResetTranscript()
      setCurrentIndex(index + 1)
      currentIndexRef.current = index + 1
      setTimeLeft(TIMER_SECONDS)
      startTimeRef.current = Date.now()
      setSubmitting(false); setIsAutoSubmitting(false)
      setGeneratingFollowUp(false)
      isSubmittingRef.current = false

    } catch (err) {
      console.error('Submit error:', err)
      setSubmitting(false); setIsAutoSubmitting(false)
      setGeneratingFollowUp(false)
      isSubmittingRef.current = false
    }
  }, [sessionId, navigate, sessionInfo, isTranscribing])

  useEffect(() => {
    if (questions.length === 0) return
    clearInterval(timerRef.current)
    setTimeLeft(TIMER_SECONDS)
    startTimeRef.current = Date.now()
    isSubmittingRef.current = false

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current)
          setIsAutoSubmitting(true)
          submitAnswer(questionsRef.current, currentIndexRef.current, answerRef.current, true)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timerRef.current)
  }, [currentIndex, questions.length])

  const handleNext = () => {
    if (isSubmittingRef.current) return
    if (isTranscribing && typeof stopVoiceAnswer === 'function') stopVoiceAnswer()
    setSubmitting(true)
    submitAnswer(questionsRef.current, currentIndexRef.current, answerRef.current, false)
  }

  if (questions.length === 0) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '32px', height: '32px', border: '3px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    )
  }

  const currentQ = questions[currentIndex]
  const progress = (currentIndex / questions.length) * 100
  const timerPct = (timeLeft / TIMER_SECONDS) * 100
  const timerColor = timeLeft > 30 ? '#4F46E5' : timeLeft > 10 ? '#F59E0B' : '#EF4444'

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>

      {/* Top bar */}
      <div style={{
        background: 'var(--nav-bg)', backdropFilter: 'blur(12px)',
        borderBottom: '0.5px solid var(--border)',
        padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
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

        <div style={{ flex: 1, margin: '0 20px', height: '3px', background: 'var(--border)', borderRadius: '99px', overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${progress}%`,
            background: '#4F46E5', borderRadius: '99px',
            transition: 'width 0.5s ease'
          }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Mode toggle */}
          <div style={{
            display: 'flex', gap: '2px', background: 'var(--bg-secondary)',
            border: '0.5px solid var(--border)', borderRadius: '10px', padding: '3px'
          }}>
            {['text', 'voice'].map(m => (
              <button key={m} onClick={() => handleModeSwitch(m)} style={{
                padding: '5px 10px', borderRadius: '7px', border: 'none', cursor: 'pointer',
                background: mode === m ? '#4F46E5' : 'transparent',
                color: mode === m ? '#fff' : 'var(--text-secondary)',
                fontSize: '11px', fontWeight: mode === m ? 500 : 400, transition: 'all 0.2s'
              }}>
                {m === 'text' ? '⌨️ Text' : '🎤 Voice'}
              </button>
            ))}
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Q {currentIndex + 1} / {questions.length}
          </span>
          <ThemeToggle />
        </div>
      </div>

      <main style={{ maxWidth: '760px', margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>

            {/* Category badges */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              {currentQ.is_followup ? (
                <span style={{
                  fontSize: '11px', fontWeight: 500, padding: '3px 10px',
                  borderRadius: '99px', background: 'var(--accent-light)', color: '#818CF8'
                }}>🤖 AI Follow-up</span>
              ) : currentQ.is_ai_generated ? (
                <span style={{
                  fontSize: '11px', fontWeight: 500, padding: '3px 10px',
                  borderRadius: '99px', background: 'rgba(139,92,246,0.15)', color: '#A78BFA'
                }}>✨ AI Generated</span>
              ) : (
                <span style={{
                  fontSize: '11px', fontWeight: 500, padding: '3px 10px', borderRadius: '99px',
                  background: currentQ.category === 'behavioral' ? 'rgba(139,92,246,0.15)' : 'rgba(59,130,246,0.15)',
                  color: currentQ.category === 'behavioral' ? '#A78BFA' : '#60A5FA'
                }}>
                  {currentQ.category === 'behavioral' ? '💬 Behavioral' : '⚙️ Technical'}
                </span>
              )}
              <span style={{
                fontSize: '11px', fontWeight: 500, padding: '3px 10px', borderRadius: '99px',
                background: currentQ.difficulty === 'easy' ? 'rgba(16,185,129,0.15)' : currentQ.difficulty === 'medium' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                color: currentQ.difficulty === 'easy' ? '#34D399' : currentQ.difficulty === 'medium' ? '#FCD34D' : '#FCA5A5'
              }}>
                {currentQ.difficulty}
              </span>
            </div>

            {/* Follow-up indicator */}
            {currentQ.is_followup && (
              <div style={{
                background: 'var(--accent-light)', border: '0.5px solid var(--border-accent)',
                borderRadius: '12px', padding: '10px 14px', marginBottom: '14px',
                fontSize: '13px', color: '#818CF8'
              }}>
                🎯 Based on your previous answer, the interviewer wants to know more...
              </div>
            )}

            {/* Question */}
            <div className="dark-card" style={{ padding: '20px', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.6 }}>
                {currentQ.question_text}
              </h2>
            </div>

            {/* Status banners */}
            {generatingFollowUp && (
              <div style={{
                background: 'rgba(59,130,246,0.1)', border: '0.5px solid rgba(59,130,246,0.3)',
                borderRadius: '10px', padding: '10px 14px', marginBottom: '12px',
                display: 'flex', alignItems: 'center', gap: '8px',
                fontSize: '13px', color: '#60A5FA'
              }}>
                <div style={{ width: '14px', height: '14px', border: '2px solid #60A5FA', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', flexShrink: 0 }} />
                AI is generating a follow-up question...
              </div>
            )}
            {isAutoSubmitting && (
              <div style={{
                background: 'rgba(245,158,11,0.1)', border: '0.5px solid rgba(245,158,11,0.3)',
                borderRadius: '10px', padding: '10px 14px', marginBottom: '12px',
                fontSize: '13px', color: '#FCD34D'
              }}>⏰ Time's up — submitting your answer...</div>
            )}
            {recordingError && (
              <div style={{
                background: 'var(--danger-bg)', border: '0.5px solid var(--danger-border)',
                borderRadius: '10px', padding: '10px 14px', marginBottom: '12px',
                fontSize: '13px', color: 'var(--danger-text)'
              }}>{recordingError}</div>
            )}

            {/* Voice mode */}
            {mode === 'voice' && (
              <div className="dark-card" style={{ padding: '16px', marginBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>Voice answer</p>
                  {isRecording && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#EF4444', animation: 'blink 1s ease-in-out infinite' }} />
                      <span style={{ fontSize: '11px', color: '#FCA5A5' }}>Recording</span>
                    </div>
                  )}
                </div>

                <video ref={videoRef} className="w-full max-w-xs rounded-xl mx-auto block mb-3"
                  style={{ border: '0.5px solid var(--border)', borderRadius: '12px' }}
                  muted autoPlay playsInline />

                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  {!isTranscribing ? (
                    <button onClick={startVoiceAnswer} style={{
                      flex: 1, padding: '10px', borderRadius: '10px', border: 'none',
                      background: '#EF4444', color: '#fff', fontSize: '13px',
                      fontWeight: 500, cursor: 'pointer', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', gap: '6px'
                    }}>🎤 Speak answer</button>
                  ) : (
                    <button onClick={() => {
                      const text = stopVoiceAnswer()
                      if (text) { setAnswer(text); answerRef.current = text }
                    }} style={{
                      flex: 1, padding: '10px', borderRadius: '10px', border: 'none',
                      background: 'var(--bg-primary)', color: 'var(--text-primary)',
                      fontSize: '13px', fontWeight: 500, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                      border: '0.5px solid var(--border)'
                    }}>
                      <div style={{ width: '12px', height: '12px', border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                      Listening... tap to stop
                    </button>
                  )}
                </div>

                {(answer || isTranscribing) && (
                  <div style={{ background: 'var(--bg-primary)', borderRadius: '10px', padding: '12px', border: '0.5px solid var(--border)' }}>
                    <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      {isTranscribing ? '🔴 Listening...' : 'Transcript (you can edit):'}
                    </p>
                    <textarea value={answer}
                      onChange={(e) => { setAnswer(e.target.value); answerRef.current = e.target.value }}
                      rows={4} style={{
                        width: '100%', background: 'transparent', border: 'none',
                        outline: 'none', resize: 'none', fontSize: '13px',
                        color: 'var(--text-primary)', lineHeight: 1.6
                      }} />
                  </div>
                )}
              </div>
            )}

            {/* Text mode */}
            {mode === 'text' && (
              <div className="dark-card" style={{ padding: '16px', marginBottom: '14px' }}>
                <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                  Your answer
                </label>
                <textarea value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer here. Be specific and give examples where possible..."
                  rows={6} disabled={submitting || isAutoSubmitting}
                  style={{
                    width: '100%', background: 'transparent', border: 'none',
                    outline: 'none', resize: 'none', fontSize: '13px',
                    color: 'var(--text-primary)', lineHeight: 1.7,
                    opacity: submitting || isAutoSubmitting ? 0.5 : 1
                  }} placeholder-style={{ color: 'var(--text-muted)' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{answer.length} chars</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{answer.split(' ').filter(w => w).length} words</span>
                </div>
              </div>
            )}

            {/* Next button */}
            <button onClick={handleNext}
              disabled={submitting || isAutoSubmitting || generatingFollowUp || isTranscribing}
              className="btn-accent"
              style={{ width: '100%', padding: '13px', fontSize: '14px', borderRadius: '12px' }}>
              {generatingFollowUp ? 'Generating follow-up...'
                : submitting || isAutoSubmitting ? 'Saving...'
                : isTranscribing ? 'Stop speaking first'
                : currentIndex === questions.length - 1 ? 'Finish Interview ✓'
                : 'Next Question →'}
            </button>

            <p style={{ fontSize: '11px', textAlign: 'center', color: 'var(--text-muted)', marginTop: '10px' }}>
              Timer auto-submits when it reaches 0
            </p>
          </div>

          {/* Timer sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', paddingTop: '4px' }}>
            <div style={{ position: 'relative', width: '72px', height: '72px' }}>
              <svg style={{ width: '72px', height: '72px', transform: 'rotate(-90deg)' }} viewBox="0 0 72 72">
                <circle cx="36" cy="36" r="30" fill="none" stroke="var(--border)" strokeWidth="5" />
                <circle cx="36" cy="36" r="30" fill="none"
                  stroke={timerColor} strokeWidth="5" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 30}`}
                  strokeDashoffset={`${2 * Math.PI * 30 * (1 - timerPct / 100)}`}
                  style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s' }} />
              </svg>
              <div style={{
                position: 'absolute', inset: 0, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: '16px', fontWeight: 600, color: timerColor
              }}>{timeLeft}</div>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textAlign: 'center' }}>
              seconds<br />remaining
            </span>

            {/* Question dots */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
              {questions.map((q, i) => (
                <div key={i} style={{
                  width: '8px', height: '8px', borderRadius: '50%',
                  background: i < currentIndex ? 'var(--success)' : i === currentIndex ? '#4F46E5' : 'var(--border)',
                  transition: 'background 0.3s'
                }} />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default InterviewRoom