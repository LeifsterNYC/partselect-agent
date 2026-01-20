const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: require('path').join(__dirname, '.env') });

const { classifyIntent } = require('./services/intentClassifier');
const { validateScope } = require('./services/scopeValidator');
const { generateResponse } = require('./services/agent');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'PartSelect agent backend is running' });
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`\n[${new Date().toISOString()}] Query: "${message}"`);

    // step 1: validate scope (refrigerator/dishwasher only)
    const scopeValidation = await validateScope(message);
    console.log(`Scope: ${scopeValidation.isValid ? 'Valid' : 'Invalid'}`);

    if (!scopeValidation.isValid) {
      return res.json({
        role: 'assistant',
        content: scopeValidation.message,
        intent: 'out_of_scope',
        metadata: { scope: 'rejected' }
      });
    }

    // step 2: classify intent
    const intent = await classifyIntent(message, conversationHistory);
    console.log(`Intent: ${intent}`);

    // step 3: generate response using agent
    const response = await generateResponse(message, intent, conversationHistory);
    console.log(`Response: ${response.content.length} chars`);

    res.json({
      role: 'assistant',
      content: response.content,
      intent: intent,
      metadata: response.metadata || {}
    });

  } catch (error) {
    console.error('Error processing chat request:', error);
    res.status(500).json({
      error: 'Failed to process request',
      message: error.message
    });
  }
});

app.get('/api/parts/:partNumber', (req, res) => {
  const { partNumber } = req.params;
  const parts = require('./data/parts.json');
  
  const part = parts.find(p => p.partNumber === partNumber);
  
  if (part) {
    res.json(part);
  } else {
    res.status(404).json({ error: 'Part not found' });
  }
});

app.post('/api/compatibility', (req, res) => {
  const { partNumber, modelNumber } = req.body;
  const parts = require('./data/parts.json');
  
  const part = parts.find(p => p.partNumber === partNumber);
  
  if (!part) {
    return res.status(404).json({ error: 'Part not found' });
  }
  
  const isCompatible = part.compatibleModels?.includes(modelNumber);
  
  res.json({
    compatible: isCompatible,
    part: part,
    modelNumber: modelNumber
  });
});

app.get('/api/orders/:orderNumber', (req, res) => {
  const { orderNumber } = req.params;
  const orders = require('./data/orders.json');
  
  const order = orders.find(o => o.orderNumber === orderNumber);
  
  if (order) {
    res.json(order);
  } else {
    res.status(404).json({ error: 'Order not found' });
  }
});

app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log(`PartSelect Agent Backend running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Chat endpoint: http://localhost:${PORT}/api/chat`);
  console.log('='.repeat(60));
});
