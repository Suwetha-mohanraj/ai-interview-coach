import { useEffect, useRef, useState } from 'react'
import * as faceapi from 'face-api.js'

const FaceTracker = ({ isActive, onStatsUpdate }) => {
  const canvasRef = useRef(null)
  const videoRef = useRef(null)
  const intervalRef = useRef(null)
  const statsRef = useRef({ looking: 0, away: 0 })
  const [modelsLoaded, setModelsLoaded] = useState(false)
  const [eyeContact, setEyeContact] = useState(100)

  // Load face-api models
  useEffect(() => {
    const loadModels = async () => {
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri('/models')
        await faceapi.nets.faceLandmark68Net.loadFromUri('/models')
        setModelsLoaded(true)
      } catch (err) {
        console.error('Face model load error:', err)
      }
    }
    loadModels()
  }, [])

  // Start face detection when active
  useEffect(() => {
    if (!isActive || !modelsLoaded) return

    const startDetection = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }

        intervalRef.current = setInterval(async () => {
          if (!videoRef.current) return

          const detection = await faceapi
            .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()

          if (detection) {
            statsRef.current.looking++
          } else {
            statsRef.current.away++
          }

          const total = statsRef.current.looking + statsRef.current.away
          const pct = total > 0
            ? Math.round((statsRef.current.looking / total) * 100)
            : 100

          setEyeContact(pct)
          if (onStatsUpdate) onStatsUpdate({ eyeContact: pct })
        }, 1000)
      } catch (err) {
        console.error('Face tracking error:', err)
      }
    }

    startDetection()

    return () => {
      clearInterval(intervalRef.current)
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      }
    }
  }, [isActive, modelsLoaded])

  const color = eyeContact >= 70 ? '#10B981' : eyeContact >= 40 ? '#F59E0B' : '#EF4444'

  if (!isActive) return null

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Hidden video for face detection */}
      <video ref={videoRef} className="w-28 h-20 rounded-lg object-cover border border-gray-200" muted />

      {/* Eye contact meter */}
      <div className="text-center">
        <div className="text-xs text-gray-500 mb-1">Eye contact</div>
        <div className="w-28 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{ width: `${eyeContact}%`, background: color }}
          />
        </div>
        <div className="text-xs font-medium mt-1" style={{ color }}>
          {eyeContact}%
        </div>
      </div>
    </div>
  )
}

export default FaceTracker