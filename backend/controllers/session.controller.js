import Session from '../models/session.model.js'
import Response from '../models/response.model.js'
import Question from '../models/question.model.js'
import User from '../models/user.model.js'
import axios from 'axios'
import fs from 'fs'

// ── Helper — evaluate a single answer with AI ───────────
const evaluateAnswer = async (question, answer) => {
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'openrouter/free',
        messages: [
          {
            role: 'user',
            content: `You are an expert interview coach. Evaluate this interview answer and respond ONLY with valid JSON, no markdown, no extra text.

Question: ${question}

Answer: ${answer || 'No answer provided'}

Evaluate and return this exact JSON:
{
  "score": <number 0-100>,
  "star_detected": <true or false>,
  "filler_words": <number of filler words like um, uh, basically, literally>,
  "strengths": "<one sentence about what was good>",
  "improvements": "<one sentence about what could be better>",
  "improved_answer": "<a better version of the answer in 3-4 sentences>",
  "keywords_hit": ["keyword1", "keyword2"]
}`
          }
        ]
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'AI Interview Coach'
        }
      }
    )

    let text = response.data.choices[0].message.content.trim()
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) text = jsonMatch[0]

    return JSON.parse(text)
  } catch (err) {
    console.error('Evaluate answer error:', err.message)
    return {
      score: 50,
      star_detected: false,
      filler_words: 0,
      strengths: 'Unable to evaluate at this time.',
      improvements: 'Please try again.',
      improved_answer: answer,
      keywords_hit: []
    }
  }
}

// ── Helper — generate follow-up question using AI ───────
const generateFollowUp = async (role, previousQuestion, previousAnswer) => {
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'openrouter/free',
        messages: [
          {
            role: 'user',
            content: `You are an expert ${role} interviewer conducting a real job interview. 

The candidate just answered this question:
Question: ${previousQuestion}
Their answer: ${previousAnswer || 'No answer provided'}

Generate ONE natural follow-up interview question that:
- Probes deeper into what they just said
- Tests understanding of concepts they mentioned
- Feels like a real interviewer would ask it
- Is specific to ${role} role

Respond with ONLY the question text. No explanation, no numbering, no quotes. Just the question itself.`
          }
        ]
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'AI Interview Coach'
        }
      }
    )

    return response.data.choices[0].message.content.trim()
  } catch (err) {
    console.error('Generate follow-up error:', err.message)
    return null
  }
}

// ── Helper — generate extra questions with AI when seed is short ──
const generateExtraQuestions = async (role, difficulty, count) => {
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'openrouter/free',
        messages: [
          {
            role: 'user',
  content: `You are an expert technical interviewer. Generate exactly ${count} interview questions for a ${role} role candidate.

Difficulty: ${difficulty === 'mixed' ? 'mix of easy, medium and hard' : difficulty}

Requirements:
- Mix behavioral and technical questions
- Questions must be specific to ${role} responsibilities and skills
- Each question should be unique and realistic
- Include questions about tools, concepts, and scenarios relevant to ${role}

Respond ONLY with a valid JSON array, no extra text, no markdown:
[
  { "question_text": "...", "category": "behavioral" or "technical", "ideal_keywords": ["keyword1", "keyword2"] }
]`
          }
        ]
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'AI Interview Coach'
        }
      }
    )

    let text = response.data.choices[0].message.content.trim()
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (jsonMatch) text = jsonMatch[0]

    const generated = JSON.parse(text)

    return generated.map((q) => ({
      _id: `ai-generated-${Date.now()}-${Math.random()}`,
      question_text: q.question_text,
      category: q.category || 'technical',
      difficulty: difficulty,
      ideal_keywords: q.ideal_keywords || [],
      is_ai_generated: true
    }))
  } catch (err) {
    console.error('Generate extra questions error:', err.message)
    return []
  }
}

// ── POST /api/sessions ──────────────────────────────────
export const createSession = async (req, res) => {
  try {
    const { role, difficulty, question_count } = req.body

    if (!role) {
      return res.status(400).json({ success: false, message: 'Role is required' })
    }

    const count = question_count || 5
    let selectedQuestions = []

    // Step 1 — Try AI generation first (works for ANY role)
    console.log(`Generating ${count} questions for ${role} (${difficulty || 'mixed'}) with AI...`)

    const aiQuestions = await generateExtraQuestions(role, difficulty || 'mixed', count)

    if (aiQuestions.length >= count) {
      // AI gave us enough questions — use them
      selectedQuestions = aiQuestions.slice(0, count)
      console.log(`✅ AI generated ${selectedQuestions.length} questions for ${role}`)
    } else {
      // Step 2 — AI didn't give enough, fill with seed questions
      console.log(`AI only gave ${aiQuestions.length}/${count}. Filling from seed...`)

      const query = { role_tag: role }
      if (difficulty && difficulty !== 'mixed') {
        query.difficulty = difficulty
      }

      const seedQuestions = await Question.find(query)
      const shuffledSeed = seedQuestions.sort(() => Math.random() - 0.5)

      // Combine AI + seed, remove duplicates
      const combined = [...aiQuestions]
      for (const q of shuffledSeed) {
        if (combined.length >= count) break
        combined.push(q)
      }

      // Step 3 — If still not enough, try any role from seed
      if (combined.length < count) {
        const fallbackSeed = await Question.find({})
          .sort(() => Math.random() - 0.5)
          .limit(count - combined.length)
        combined.push(...fallbackSeed)
      }

      selectedQuestions = combined.slice(0, count)
      console.log(`✅ Final: ${selectedQuestions.length} questions (AI + seed combined)`)
    }

    if (selectedQuestions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Could not generate questions. Please try again.'
      })
    }

    const session = await Session.create({
      user_id: req.user._id,
      role_applied: role,
      difficulty: difficulty || 'mixed',
      question_count: selectedQuestions.length,
      questions_answered: 0,
      status: 'active'
    })

    res.status(201).json({
      success: true,
      session,
      questions: selectedQuestions.map((q, i) => ({
        _id: q._id || `ai-${i}-${Date.now()}`,
        question_text: q.question_text,
        category: q.category || 'technical',
        difficulty: q.difficulty || difficulty || 'medium',
        ideal_keywords: q.ideal_keywords || [],
        question_number: i + 1,
        is_ai_generated: q.is_ai_generated || false
      }))
    })
  } catch (error) {
    console.error('Create session error:', error.message)
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ── POST /api/sessions/:id/response ────────────────────
export const submitResponse = async (req, res) => {
  try {
    const {
      question_text,
      answer_text,
      question_number,
      time_taken_seconds,
      total_questions,
      role,
      generate_followup
    } = req.body

    if (!question_text || question_number === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Question text and number are required'
      })
    }

    const response = await Response.create({
      session_id: req.params.id,
      user_id: req.user._id,
      question_text,
      answer_text: answer_text || '',
      question_number,
      time_taken_seconds: time_taken_seconds || 0
    })

    await Session.findByIdAndUpdate(req.params.id, {
      $inc: { questions_answered: 1 }
    })

    let followUpQuestion = null
    const isLastQuestion = question_number >= total_questions

    if (generate_followup && !isLastQuestion && answer_text?.trim().length > 10) {
      followUpQuestion = await generateFollowUp(role, question_text, answer_text)
    }

    res.status(201).json({
      success: true,
      response,
      follow_up_question: followUpQuestion
    })
  } catch (error) {
    console.error('Submit response error:', error.message)
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ── PATCH /api/sessions/:id/complete ───────────────────
export const completeSession = async (req, res) => {
  try {
    const session = await Session.findByIdAndUpdate(
      req.params.id,
      { status: 'done', completed_at: new Date() },
      { new: true }
    )

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' })
    }

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { total_sessions: 1 }
    })

    evaluateSession(req.params.id).catch(console.error)

    res.status(200).json({ success: true, session })
  } catch (error) {
    console.error('Complete session error:', error.message)
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ── Background — evaluate all responses in a session ───
const evaluateSession = async (sessionId) => {
  try {
    console.log('Starting AI evaluation for session:', sessionId)

    const responses = await Response.find({ session_id: sessionId })

    let totalScore = 0
    const evaluations = []

    for (const response of responses) {
      console.log(`Evaluating Q${response.question_number}...`)

      const evaluation = await evaluateAnswer(
        response.question_text,
        response.answer_text
      )

      await Response.findByIdAndUpdate(response._id, {
        score: evaluation.score,
        ai_feedback: `Strengths: ${evaluation.strengths} | Improvements: ${evaluation.improvements}`,
        improved_answer: evaluation.improved_answer,
        keywords_hit: evaluation.keywords_hit || []
      })

      totalScore += evaluation.score
      evaluations.push(evaluation)

      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    const avgScore = Math.round(totalScore / responses.length)

    await Session.findByIdAndUpdate(sessionId, {
      overall_score: avgScore
    })

    const session = await Session.findById(sessionId)
    const allSessions = await Session.find({
      user_id: session.user_id,
      status: 'done',
      overall_score: { $gt: 0 }
    })

    const userAvgScore = Math.round(
      allSessions.reduce((sum, s) => sum + s.overall_score, 0) / allSessions.length
    )

    await User.findByIdAndUpdate(session.user_id, {
      avg_score: userAvgScore
    })

    console.log(`✅ Evaluation complete. Avg score: ${avgScore}`)
  } catch (err) {
    console.error('Evaluate session error:', err.message)
  }
}

// ── GET /api/sessions/:id ───────────────────────────────
export const getSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' })
    }

    const responses = await Response.find({
      session_id: req.params.id
    }).sort({ question_number: 1 })

    res.status(200).json({ success: true, session, responses })
  } catch (error) {
    console.error('Get session error:', error.message)
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ── GET /api/sessions ───────────────────────────────────
export const getUserSessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      user_id: req.user._id
    }).sort({ createdAt: -1 })

    res.status(200).json({ success: true, sessions })
  } catch (error) {
    console.error('Get sessions error:', error.message)
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ── POST /api/sessions/transcribe ──────────────────────
export const transcribeAudio = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No audio file uploaded' })
    }

    const audioBuffer = fs.readFileSync(req.file.path)
    const base64Audio = audioBuffer.toString('base64')

    fs.unlinkSync(req.file.path)

    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'openrouter/free',
        messages: [
          {
            role: 'user',
            content: `Please transcribe this audio recording of an interview answer. 
Return ONLY the transcribed text, nothing else. 
If you cannot transcribe it, return: "Could not transcribe audio."
Audio is base64 encoded: ${base64Audio.slice(0, 1000)}`
          }
        ]
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'AI Interview Coach'
        }
      }
    )

    const transcript = response.data.choices[0].message.content.trim()
    res.status(200).json({ success: true, transcript })
  } catch (error) {
    console.error('Transcribe error:', error.response?.data || error.message)
    res.status(500).json({ success: false, message: 'Failed to transcribe audio' })
  }
}