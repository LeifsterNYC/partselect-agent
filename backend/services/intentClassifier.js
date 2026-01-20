const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// classifies user intent into predefined categories
async function classifyIntent(userMessage, conversationHistory = []) {
  try {
    // check if there's an active order or product in conversation history
    let hasActiveOrder = false;
    let hasActiveProduct = false;
    
    if (conversationHistory && conversationHistory.length > 0) {
      for (let i = conversationHistory.length - 1; i >= Math.max(0, conversationHistory.length - 5); i--) {
        const msg = conversationHistory[i];
        if (msg.content?.match(/ORD-\d{4}-\d{5}/i)) {
          hasActiveOrder = true;
        }
        if (msg.content?.match(/PS\d+/i)) {
          hasActiveProduct = true;
        }
      }
    }
    const contextHint = hasActiveOrder || hasActiveProduct 
      ? `\n\nIMPORTANT: The conversation history shows an active ${hasActiveOrder ? 'order' : 'product'} discussion. If the user's message is a follow-up question (like "more info", "details", "show me", etc.), classify it as ${hasActiveOrder ? 'order_status' : 'part_info'}.`
      : '';
    
    const prompt = `Classify the user's intent into ONE of these categories:

Categories:
- part_info: asking about a specific part, part details, or part specifications
- installation: asking how to install a part
- compatibility: asking if a part works with a specific model
- troubleshooting: describing a problem and asking for help fixing it
- purchase: asking about ordering, pricing, or availability
- order_status: asking about order status, tracking, delivery, tax, total, items, or "where is my order" - includes questions about order details like "how much did I pay", "more info", "can i see the card", "show me the product"
- general: general questions about refrigerators or dishwashers

User message: "${userMessage}"${contextHint}

Respond with ONLY the category name (e.g., "part_info")`;

    const message = await anthropic.messages.create({
      model: 'claude-3-7-sonnet-20250219',
      max_tokens: 20,
      messages: [{
        role: 'user',
        content: prompt
      }]
    });

    const intent = message.content[0].text.trim().toLowerCase();
    
    const validIntents = ['part_info', 'installation', 'compatibility', 'troubleshooting', 'purchase', 'order_status', 'general'];
    
    if (validIntents.includes(intent)) {
      return intent;
    }
    
    return 'general';

  } catch (error) {
    console.error('Error classifying intent:', error);
    return 'general';
  }
}

module.exports = { classifyIntent };
