import express from 'express'
import multer from 'multer'
import {
  createSession,
  submitResponse,
  completeSession,
  getSession,
  getUserSessions,
  transcribeAudio
} from '../controllers/session.controller.js'
import { protect } from '../middleware/auth.middleware.js'

// Multer for audio uploads
const audioStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `audio-${Date.now()}.webm`)
})

const audioUpload = multer({
  storage: audioStorage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB max
})

const router = express.Router()

router.post('/', protect, createSession)
router.get('/', protect, getUserSessions)
router.get('/:id', protect, getSession)
router.post('/:id/response', protect, submitResponse)
router.patch('/:id/complete', protect, completeSession)
router.post('/transcribe', protect, audioUpload.single('audio'), transcribeAudio)

export default router