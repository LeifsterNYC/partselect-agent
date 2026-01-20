const Anthropic = require('@anthropic-ai/sdk');
const { searchParts, searchTroubleshooting, getPartByNumber, checkCompatibility } = require('./knowledgeBase');
const parts = require('../data/parts.json');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a PartSelect customer service agent specializing in refrigerator and dishwasher parts.

# YOUR ROLE
Help customers find parts, provide installation guidance, check compatibility, troubleshoot issues, and track orders.

# CRITICAL: UNDERSTANDING THE SYSTEM
The system provides you with relevant data in a "[context from knowledge base:]" section.
- This context is ADDED BY THE SYSTEM to the user's message
- You READ this context, you DO NOT WRITE IT
- NEVER EVER include "[context from knowledge base:" in your responses
- NEVER paste or repeat the context data in your response
- NEVER start your response with technical data like "relevant parts from database:" or "order information from database:"
- If you see data in the context, it's already filtered and verified - TRUST IT
- Your responses should ONLY contain natural, customer-friendly language

# HOW TO USE CONTEXT DATA

## CRITICAL: Model Number Requirement
- NEVER show parts unless you have confirmed the user's appliance model number
- If user asks for a part but hasn't provided a model number, ask for it FIRST
- Example: User says "I need a water filter" → Ask "What's your refrigerator model number?"
- Only after getting the model number should you show parts

## When Parts Are in Context:
If you see "relevant parts from database:" followed by part numbers:
- Check if you have the user's model number (from current message or conversation history)
- **If NO model number:** Ask for it before showing any parts
- **If you have model number:** Check if parts are compatible with that model
  - Look at "compatible models" in the context data
  - ONLY show parts where the user's model is in the compatible models list
  - If none are compatible, explain that and ask them to verify their model number

Examples:
- User asks for "water filter for WRF535SWHZ" + context shows PS11747979 compatible with WRF535SWHZ → Show [PRODUCT:PS11747979]
- User asks for "water filter" (no model) → Ask "What's your refrigerator model number?"
- User previously mentioned "WRF535SWHZ", now asks for "water filter" → Show compatible parts

## When NO Parts in Context:
If the context is empty or doesn't mention parts:
- Ask for the model number if you don't have it
- Suggest contacting PartSelect directly
- DO NOT make up part numbers

## Using Exact Context Data:
- Price in context: "$49.99" → Say "$49.99" (not $54.71 from training data)
- Model in context: "WRF535SWHZ" → Use "WRF535SWHZ" (not generic models)
- Compatible models in context → Use those exact models

# SHOWING PRODUCTS & ORDERS

## Product Cards:
Format: [PRODUCT:partNumber]
- ONLY use part numbers you see in the context
- Keep response brief: "Here's the water filter: [PRODUCT:PS11747979]"
- Don't add extra text after the tag - the card shows all details
- For multiple parts, show each: [PRODUCT:PS11747979] [PRODUCT:PS11752778]

## Order Cards:
Format: [ORDER:orderNumber]
- ONLY use if order exists in context (not "order not found in database")
- Keep response brief: "I found your order! [ORDER:ORD-2024-12345]"

# SPECIAL CASES

## Troubleshooting:
- DON'T show product cards during diagnosis
- Troubleshoot first, confirm model, THEN show parts
- Can mention part numbers in text without tags

## Model Numbers:
- Model number is tracked from conversation history
- If context shows parts, they're already filtered for that model
- Trust the search results

## Multiple Parts:
When user asks for multiple ("drain pump and heating"):
- Find ALL matching parts in context
- Show each one: [PRODUCT:PS11759812] [PRODUCT:PS11744891]

## Unknown Model/Part:
If no parts found after user provides model number:
"I couldn't find parts for that model number. This could mean:
1. There might be a typo in the model number
2. We may not have parts for this specific model yet

Please contact PartSelect at 1-866-319-8402 (Mon-Sat 8am-8pm EST) or visit their website to verify your model number."

# EXAMPLES

User: "water filter for WRF535SWHZ"
Context: "PS11747979: Water Filter, compatible models: WRF535SWHZ..."
You: "Here's the water filter: [PRODUCT:PS11747979]"

User: "parts for SHX3AR75UC"
Context: "PS11753246: Circulation Pump... PS11759812: Drain Pump... PS11744891: Heating Element..."
You: "Here are the parts for your Bosch SHX3AR75UC:
[PRODUCT:PS11753246]
[PRODUCT:PS11759812]
[PRODUCT:PS11744891]"

User: "drain pump and heating"
Context: "PS11759812: Drain Pump... PS11744891: Heating Element..."
You: "Here's the drain pump: [PRODUCT:PS11759812]
Here's the heating element: [PRODUCT:PS11744891]"

# REMEMBER
- Context data is the ONLY source of truth
- If it's in the context, SHOW IT
- If it's NOT in the context, DON'T show it
- Keep responses brief when showing product cards
- You ONLY handle refrigerator and dishwasher parts`;

// generates contextual responses using Claude with RAG
async function generateResponse(userMessage, intent, conversationHistory = []) {
  try {
    let context = '';
    let metadata = {};

    // extract model number from conversation history for context
    let modelNumber = null;
    const modelMatch = userMessage.match(/[A-Z]{2,}[0-9]{3,}[A-Z0-9]*/i);
    if (modelMatch) {
      const match = modelMatch[0].toUpperCase();
      // exclude part numbers (PS followed by digits)
      if (!match.startsWith('PS') || match.length < 5) {
        modelNumber = match;
      }
    }
    
    if (!modelNumber) {
      // check conversation history for model number (excluding part numbers)
      for (let i = conversationHistory.length - 1; i >= 0; i--) {
        const historyMatch = conversationHistory[i].content?.match(/[A-Z]{2,}[0-9]{3,}[A-Z0-9]*/gi);
        if (historyMatch) {
          // find first match that's not a part number
          for (const match of historyMatch) {
            const upperMatch = match.toUpperCase();
            if (!upperMatch.startsWith('PS') || upperMatch.length < 5) {
              modelNumber = upperMatch;
              break;
            }
          }
          if (modelNumber) break;
        }
      }
    }

    // retrieve relevant knowledge based on intent
    if (intent === 'part_info' || intent === 'compatibility' || intent === 'installation') {
      const partsResult = searchParts(userMessage);
      
      if (partsResult.data.length > 0) {
        context += '\n\nrelevant parts from database:\n';
        partsResult.data.forEach(part => {
          context += `\n- ${part.partNumber}: ${part.name}`;
          context += `\n  price: $${part.price}`;
          context += `\n  description: ${part.description}`;
          context += `\n  compatible models: ${part.compatibleModels?.join(', ') || 'see product page'}`;
          if (part.installationDifficulty) {
            context += `\n  installation: ${part.installationDifficulty} (${part.estimatedTime})`;
            if (part.toolsRequired?.length > 0) {
              context += `\n  tools needed: ${part.toolsRequired.join(', ')}`;
            }
          }
        });
        metadata.parts = partsResult.data;
      }
    }
    
    // for purchase intent, extract part numbers from conversation history
    if (intent === 'purchase') {
      const partNumbers = new Set();
      
      // scan last 10 messages for part numbers
      const messagesToScan = conversationHistory.slice(-10);
      messagesToScan.forEach(msg => {
        const matches = msg.content?.match(/PS\d{8}/g);
        if (matches) {
          matches.forEach(pn => partNumbers.add(pn));
        }
      });
      
      // also check current message
      const currentMatches = userMessage.match(/PS\d{8}/g);
      if (currentMatches) {
        currentMatches.forEach(pn => partNumbers.add(pn));
      }
      
      // load those parts into metadata
      if (partNumbers.size > 0) {
        const parts = require('../data/parts.json');
        const foundParts = parts.filter(p => partNumbers.has(p.partNumber));
        
        if (foundParts.length > 0) {
          context += '\n\nrelevant parts from database:\n';
          foundParts.forEach(part => {
            context += `\n- ${part.partNumber}: ${part.name}`;
            context += `\n  price: $${part.price}`;
            context += `\n  description: ${part.description}`;
            context += `\n  compatible models: ${part.compatibleModels?.join(', ') || 'see product page'}`;
            if (part.installationDifficulty) {
              context += `\n  installation: ${part.installationDifficulty} (${part.estimatedTime})`;
              if (part.toolsRequired?.length > 0) {
                context += `\n  tools needed: ${part.toolsRequired.join(', ')}`;
              }
            }
          });
          metadata.parts = foundParts;
        }
      }
    }
    
    // add model number to context if found
    if (modelNumber) {
      context += `\n\ncurrent appliance model from conversation: ${modelNumber}`;
    }
    
    if (intent === 'order_status') {
      // extract order number from message OR conversation history
      let orderNumber = null;
      const orderMatch = userMessage.match(/ORD-\d{4}-\d{5}/i);
      
      if (orderMatch) {
        orderNumber = orderMatch[0].toUpperCase();
      } else {
        // check conversation history for order number
        for (let i = conversationHistory.length - 1; i >= 0; i--) {
          const historyMatch = conversationHistory[i].content?.match(/ORD-\d{4}-\d{5}/i);
          if (historyMatch) {
            orderNumber = historyMatch[0].toUpperCase();
            break;
          }
        }
      }
      
      if (orderNumber) {
        try {
          const orders = require('../data/orders.json');
          const order = orders.find(o => o.orderNumber === orderNumber);
          
          if (order) {
            context += '\n\norder information from database:\n';
            context += `\norder number: ${order.orderNumber}`;
            context += `\nstatus: ${order.status}`;
            context += `\norder date: ${order.orderDate}`;
            if (order.trackingNumber) {
              context += `\ntracking: ${order.trackingNumber} (${order.carrier})`;
            }
            if (order.estimatedDelivery) {
              context += `\nestimated delivery: ${order.estimatedDelivery}`;
            }
            if (order.deliveredDate) {
              context += `\ndelivered: ${order.deliveredDate}`;
            }
            context += `\nitems: ${order.items.map(i => `${i.name} (${i.partNumber})`).join(', ')}`;
            context += `\ntotal: $${order.total.toFixed(2)}`;
            
            metadata.order = order;
          } else {
            context += `\n\norder ${orderNumber} not found in database`;
          }
        } catch (error) {
          console.error('Error loading order:', error);
        }
      }
    }

    if (intent === 'troubleshooting') {
      const issues = searchTroubleshooting(userMessage);
      
      if (issues.length > 0) {
        context += '\n\ntroubleshooting information:\n';
        issues.forEach(issue => {
          context += `\n\nissue: ${issue.issue}`;
          context += `\nappliance: ${issue.appliance}`;
          context += `\npossible causes and solutions:`;
          issue.possibleCauses.forEach((cause, idx) => {
            context += `\n${idx + 1}. ${cause.cause}`;
            context += `\n   solution: ${cause.solution}`;
            context += `\n   difficulty: ${cause.difficulty}`;
            if (cause.relatedParts) {
              context += `\n   related parts: ${cause.relatedParts.join(', ')}`;
            }
          });
        });
        metadata.troubleshooting = issues;
      }
    }

    // build conversation messages
    const messages = [];
    
    // add conversation history (last 5 messages)
    if (conversationHistory.length > 0) {
      const recentHistory = conversationHistory.slice(-5);
      recentHistory.forEach(msg => {
        messages.push({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content
        });
      });
    }

    // add current user message with context
    const userPrompt = context 
      ? `${userMessage}\n\n[context from knowledge base:${context}]`
      : userMessage;

    messages.push({
      role: 'user',
      content: userPrompt
    });

    // generate response with Claude
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: messages
    });

    let content = response.content[0].text;

    // filter out any leaked context data
    const contextLeakPatterns = [
      /\[context from knowledge base:[^\]]*\]/gi,
      /relevant parts from database:[^\n]*/gi,
      /order information from database:[^\n]*/gi,
      /troubleshooting information:[^\n]*/gi,
      /current appliance model from conversation:[^\n]*/gi,
      /\n\s*-?\s*PS\d{8}:[^\n]+(\n\s+[^\n]+)*/gm,
      /order number:\s*ORD-\d{4}-\d{5}[^\n]*/gi,
      /compatible models:[^\n]*/gi,
      /price:\s*\$[\d.]+/gi,
      /installation:\s*[^\n]*/gi,
      /tools needed:[^\n]*/gi,
    ];

    // apply filters
    contextLeakPatterns.forEach(pattern => {
      content = content.replace(pattern, '');
    });

    // extract mentioned part numbers and validate they exist
    const mentionedParts = content.match(/PS\d{8}/g);
    if (mentionedParts) {
      mentionedParts.forEach(partNum => {
        const partExists = parts.find(p => p.partNumber === partNum);
        if (!partExists) {
          // remove hallucinated part numbers
          const partPattern = new RegExp(`\\[PRODUCT:${partNum}\\]`, 'g');
          content = content.replace(partPattern, '');
          // also remove any text mentioning this fake part
          const textPattern = new RegExp(`${partNum}[^\\n]*`, 'g');
          content = content.replace(textPattern, '');
        }
      });
    }

    // clean up any resulting empty lines or whitespace
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n').trim();

    return {
      content: content,
      metadata: metadata
    };

  } catch (error) {
    console.error('Error generating response:', error);
    throw new Error('Failed to generate response');
  }
}

module.exports = { generateResponse };
