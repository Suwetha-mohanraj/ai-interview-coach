import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api/axios'
import useMediaRecorder from '../hooks/useMediaRecorder'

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
    isRecording,
    transcript,
    isTranscribing,
    error: recordingError,
    videoRef,
    startSessionRecording,
    stopSessionRecording,
    startVoiceAnswer,
    stopVoiceAnswer,
    resetTranscript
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
    if (transcript) {
      setAnswer(transcript)
      answerRef.current = transcript
    }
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
    if (typeof resetTranscript === 'function') {
      resetTranscript()
    }
  }

  const submitAnswer = useCallback(async (questionsList, index, answerText, autoSubmit = false) => {
    if (isSubmittingRef.current) return
    isSubmittingRef.current = true
    clearInterval(timerRef.current)

    if (isTranscribing && typeof stopVoiceAnswer === 'function') {
      stopVoiceAnswer()
    }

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
        if (typeof stopSessionRecording === 'function') {
          stopSessionRecording()
        }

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
          category: 'follow-up',
          difficulty: 'medium',
          is_followup: true
        }
        setQuestions(nextQuestions)
        questionsRef.current = nextQuestions
        sessionStorage.setItem('interview_questions', JSON.stringify(nextQuestions))
      }

      setAnswer('')
      answerRef.current = ''
      safeResetTranscript()
      setCurrentIndex(index + 1)
      currentIndexRef.current = index + 1
      setTimeLeft(TIMER_SECONDS)
      startTimeRef.current = Date.now()
      setSubmitting(false)
      setIsAutoSubmitting(false)
      setGeneratingFollowUp(false)
      isSubmittingRef.current = false

    } catch (err) {
      console.error('Submit error:', err)
      setSubmitting(false)
      setIsAutoSubmitting(false)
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
      setTimeLeft((prev) => {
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const currentQ = questions[currentIndex]
  const progress = (currentIndex / questions.length) * 100
  const timerPct = (timeLeft / TIMER_SECONDS) * 100
  const timerColor = timeLeft > 30 ? '#4F46E5' : timeLeft > 10 ? '#F59E0B' : '#EF4444'

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🎯</span>
          <span className="font-semibold text-gray-900 text-sm">AI Interview Coach</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            <button onClick={() => handleModeSwitch('text')} className={`text-xs px-3 py-1.5 rounded-md transition-all ${mode === 'text' ? 'bg-white shadow-sm font-medium text-gray-900' : 'text-gray-500'}`}>⌨️ Text</button>
            <button onClick={() => handleModeSwitch('voice')} className={`text-xs px-3 py-1.5 rounded-md transition-all ${mode === 'voice' ? 'bg-white shadow-sm font-medium text-gray-900' : 'text-gray-500'}`}>🎤 Voice</button>
          </div>
          <span className="text-sm text-gray-500">Q {currentIndex + 1} / {questions.length}</span>
        </div>
      </div>

      <div className="h-1.5 bg-gray-200">
        <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="flex gap-6 items-start">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-4">
              {currentQ.is_followup ? (
                <span className="text-xs font-medium px-3 py-1 rounded-full bg-indigo-100 text-indigo-700">🤖 AI Follow-up</span>
              ) : (
                <span className={`text-xs font-medium px-3 py-1 rounded-full ${currentQ.category === 'behavioral' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  {currentQ.category === 'behavioral' ? '💬 Behavioral' : '⚙️ Technical'}
                </span>
              )}
              <span className={`text-xs font-medium px-3 py-1 rounded-full ${currentQ.difficulty === 'easy' ? 'bg-green-100 text-green-700' : currentQ.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                {currentQ.difficulty}
              </span>
            </div>

            {currentQ.is_followup && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 mb-4 text-sm text-indigo-700">
                🎯 Based on your previous answer, the interviewer wants to know more...
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-4">
              <h2 className="text-lg font-medium text-gray-900 leading-relaxed">{currentQ.question_text}</h2>
            </div>

            {generatingFollowUp && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-4 flex items-center gap-2 text-sm text-blue-700">
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                AI is generating a follow-up question...
              </div>
            )}
            {isAutoSubmitting && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4 text-sm text-amber-700">
                ⏰ Time's up — submitting your answer...
              </div>
            )}
            {recordingError && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700">
                {recordingError}
              </div>
            )}

            {mode === 'voice' && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-gray-700">Voice answer</p>
                  {isRecording && (
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="text-xs text-red-600">Session recording</span>
                    </div>
                  )}
                </div>

                <video ref={videoRef} className="w-full max-w-xs rounded-xl border border-gray-200 mx-auto block mb-3" muted autoPlay playsInline />

                <div className="flex gap-3 mb-3">
                  {!isTranscribing ? (
                    <button onClick={startVoiceAnswer} className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">
                      🎤 Speak answer
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        const text = stopVoiceAnswer()
                        if (text) { setAnswer(text); answerRef.current = text }
                      }}
                      className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-800 text-white font-medium py-2.5 rounded-xl text-sm transition-colors"
                    >
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Listening... tap to stop
                    </button>
                  )}
                </div>

                {(answer || isTranscribing) && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500 mb-1">{isTranscribing ? '🔴 Listening...' : 'Transcript (you can edit):'}</p>
                    <textarea
                      value={answer}
                      onChange={(e) => { setAnswer(e.target.value); answerRef.current = e.target.value }}
                      rows={4}
                      className="w-full text-sm text-gray-900 bg-transparent resize-none focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {mode === 'text' && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-4">
                <label className="text-sm font-medium text-gray-700 mb-2 block">Your answer</label>
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer here..."
                  rows={6}
                  disabled={submitting || isAutoSubmitting}
                  className="w-full text-sm text-gray-900 placeholder-gray-400 resize-none focus:outline-none disabled:opacity-50"
                />
                <div className="flex justify-between mt-2">
                  <span className="text-xs text-gray-400">{answer.length} chars</span>
                  <span className="text-xs text-gray-400">{answer.split(' ').filter(w => w).length} words</span>
                </div>
              </div>
            )}

            <button
              onClick={handleNext}
              disabled={submitting || isAutoSubmitting || generatingFollowUp || isTranscribing}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium py-3 rounded-xl text-sm transition-colors"
            >
              {generatingFollowUp ? 'Generating follow-up...'
                : submitting || isAutoSubmitting ? 'Saving...'
                : isTranscribing ? 'Stop speaking first'
                : currentIndex === questions.length - 1 ? 'Finish Interview ✓'
                : 'Next Question →'}
            </button>

            <p className="text-xs text-center text-gray-400 mt-3">Timer auto-submits when it reaches 0</p>
          </div>

          <div className="flex flex-col items-center gap-3 pt-2">
            <div className="relative w-20 h-20">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="34" fill="none" stroke="#E5E7EB" strokeWidth="6" />
                <circle cx="40" cy="40" r="34" fill="none" stroke={timerColor} strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 34}`}
                  strokeDashoffset={`${2 * Math.PI * 34 * (1 - timerPct / 100)}`}
                  style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s' }} />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-semibold" style={{ color: timerColor }}>{timeLeft}</span>
              </div>
            </div>
            <span className="text-xs text-gray-400 text-center">seconds<br />remaining</span>
            <div className="flex flex-col gap-2 mt-4">
              {questions.map((q, i) => (
                <div key={i} className={`w-2.5 h-2.5 rounded-full ${i < currentIndex ? 'bg-green-400' : i === currentIndex ? 'bg-indigo-500' : q.is_followup ? 'bg-indigo-200' : 'bg-gray-200'}`} />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default InterviewRoom