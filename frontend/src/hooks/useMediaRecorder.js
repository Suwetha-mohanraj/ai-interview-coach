import { useState, useRef, useCallback } from 'react'

const useMediaRecorder = () => {
  const [isRecording, setIsRecording] = useState(false)
  const [videoURL, setVideoURL] = useState(null)
  const [transcript, setTranscript] = useState('')
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [error, setError] = useState(null)

  const mediaRecorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const videoRef = useRef(null)
  const recognitionRef = useRef(null)
  const transcriptRef = useRef('')

  // Start full session recording — call ONCE at interview start
  const startSessionRecording = useCallback(async () => {
    try {
      setError(null)
      chunksRef.current = []

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: true
      })

      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }

      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
          ? 'video/webm;codecs=vp8,opus'
          : 'video/webm'
      })

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' })
        const url = URL.createObjectURL(blob)
        setVideoURL(url)
        sessionStorage.setItem('session_video_url', url)
      }

      mediaRecorderRef.current = recorder
      recorder.start(1000)
      setIsRecording(true)
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError('Camera/microphone permission denied. Please allow access.')
      } else {
        setError('Could not start recording: ' + err.message)
      }
    }
  }, [])

  // Stop full session recording — call ONCE at interview end
  const stopSessionRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state !== 'inactive') {
      mediaRecorderRef.current?.stop()
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsRecording(false)
  }, [])

  // Start voice recognition for ONE answer using Web Speech API
  const startVoiceAnswer = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setError('Your browser does not support speech recognition. Please use Chrome.')
      return
    }

    setTranscript('')
    transcriptRef.current = ''
    setIsTranscribing(true)

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()

    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (event) => {
      let finalTranscript = ''
      let interimTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += text + ' '
        } else {
          interimTranscript += text
        }
      }

      const combined = transcriptRef.current + finalTranscript
      transcriptRef.current = combined
      setTranscript(combined + interimTranscript)
    }

    recognition.onerror = (e) => {
      console.error('Speech recognition error:', e.error)
      if (e.error !== 'no-speech') {
        setError('Speech recognition error: ' + e.error)
      }
      setIsTranscribing(false)
    }

    recognition.onend = () => {
      setIsTranscribing(false)
    }

    recognitionRef.current = recognition
    recognition.start()
  }, [])

  // Stop voice recognition
  const stopVoiceAnswer = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsTranscribing(false)
    return transcriptRef.current.trim()
  }, [])

  const resetTranscript = useCallback(() => {
    setTranscript('')
    transcriptRef.current = ''
  }, [])

  return {
    isRecording,
    videoURL,
    transcript,
    isTranscribing,
    error,
    videoRef,
    startSessionRecording,
    stopSessionRecording,
    startVoiceAnswer,
    stopVoiceAnswer,
    resetTranscript
  }
}

export default useMediaRecorder