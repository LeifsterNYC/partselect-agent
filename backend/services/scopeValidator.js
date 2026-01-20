const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// validates that user queries are about refrigerators or dishwashers only
async function validateScope(userMessage) {
  try {
    const prompt = `You are a scope validator for a PartSelect chat agent that ONLY handles refrigerator and dishwasher parts.

Analyze this user message and determine if it's within scope:
"${userMessage}"

Rules:
- IN SCOPE: Questions about refrigerator parts, dishwasher parts, installation, troubleshooting, compatibility, purchasing, or ANY follow-up responses to previous questions (like "not sure", "yes", "no", model numbers, single letters, greetings like "hi" or "hello", random text, gibberish, etc.)
- OUT OF SCOPE: ONLY mark as invalid if the user is CLEARLY and EXPLICITLY asking about a different appliance (washing machines, dryers, ovens, microwaves, etc.) or a completely unrelated topic (politics, weather, etc.)

Important: 
- Short messages, greetings, single letters, random strings, gibberish, or unclear messages should be marked VALID (they may be follow-ups, conversation starters, or just testing)
- Only mark INVALID if it's CLEARLY and EXPLICITLY about a different appliance or completely off-topic
- Random text like "aaaaaaa" or gibberish should be VALID
- When in doubt, mark as VALID

Respond with ONLY "VALID" or "INVALID"`;

    const message = await anthropic.messages.create({
      model: 'claude-3-7-sonnet-20250219',
      max_tokens: 10,
      messages: [{
        role: 'user',
        content: prompt
      }]
    });

    const result = message.content[0].text.trim().toUpperCase();
    const isValid = result === 'VALID';

    if (!isValid) {
      return {
        isValid: false,
        message: "I apologize, but I can only assist with refrigerator and dishwasher parts. For other appliances or topics, please contact PartSelect customer service directly at 1-866-319-8402 (Mon-Sat 8am-8pm EST)."
      };
    }

    return { isValid: true };

  } catch (error) {
    console.error('Error in scope validation:', error);
    // allow the request to proceed if validation fails
    return { isValid: true };
  }
}

module.exports = { validateScope };
