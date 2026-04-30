const axios = require('axios')

async function generateEventFromPrompt(prompt) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not set in .env')
  }

  const fullPrompt = `You are an event creation assistant for EventHub, a UK event management platform.
Generate complete event details for this idea: "${prompt}"
The event is in the UK.

Respond with ONLY a valid JSON object, no extra text, no markdown, no backticks.
The JSON must have exactly these fields:
{
  "title": "string - catchy professional event title",
  "description": "string - 3-4 sentence engaging event description",
  "category": "string - one of: Music, Sports, Arts, Technology, Food & Drink, Business, Health, Education, Community, Entertainment",
  "suggested_price": number - suggested ticket price in GBP as a number (0 for free events),
  "suggested_capacity": number - suggested max attendees as a number,
  "price_reasoning": "string - one sentence explaining the suggested price",
  "capacity_reasoning": "string - one sentence explaining the suggested capacity"
}`

  // retry up to 3 times with a delay between each attempt
  // handles the free tier rate limit of 15 requests per minute
  const maxRetries = 3
  let lastError

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
        },
        { headers: { 'Content-Type': 'application/json' } }
      )

      const text = response.data.candidates[0].content.parts[0].text.trim()
      const clean = text.replace(/```json|```/g, '').trim()
      return JSON.parse(clean)

    } catch (err) {
      lastError = err
      const status = err.response?.status

      if (status === 429) {
        // rate limited - wait 5 seconds before retrying
        console.log(`gemini rate limited on attempt ${attempt}, waiting 5s...`)
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 5000))
          continue
        }
      }

      // any other error - dont retry
      throw err
    }
  }

  throw lastError
}

module.exports = { generateEventFromPrompt }