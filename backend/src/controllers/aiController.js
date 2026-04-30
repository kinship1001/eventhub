const { generateEventFromPrompt } = require('../services/aiService')

const generateEvent = async (req, res) => {
  const { prompt } = req.body

  if (!prompt || prompt.trim().length < 3) {
    return res.status(400).json({ message: 'please provide a short description of your event' })
  }

  if (prompt.length > 200) {
    return res.status(400).json({ message: 'description too long - keep it under 200 characters' })
  }

  try {
    console.log(`generating event from prompt: "${prompt}"`)
    const event = await generateEventFromPrompt(prompt.trim())
    res.json({ success: true, event })
  } catch (err) {
    console.error('generateEvent error:', err.message)
    if (err.message.includes('GEMINI_API_KEY')) {
      return res.status(500).json({ message: 'AI service not configured - add GEMINI_API_KEY to .env' })
    }
    res.status(500).json({ message: 'AI is busy right now — wait 30 seconds and try again' })
  }
}

module.exports = { generateEvent }
