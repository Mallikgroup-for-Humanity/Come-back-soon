const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const path = require('node:path');

const app = express();
const port = Number(process.env.PORT) || 3000;
const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_MESSAGES = 20;
const MAX_TEXT_CHARS = 12_000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SYSTEM_INSTRUCTION = [
  'You are Shikshya Global AI, a helpful educational assistant.',
  'Explain ideas clearly and compassionately, adapt to the learner, and encourage curiosity.',
  'Be honest about uncertainty and do not claim to be a human or to have capabilities you do not have.'
].join(' ');

if (!/^[\w.-]+$/.test(model)) {
  throw new Error('GEMINI_MODEL contains unsupported characters.');
}

app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  },
  referrerPolicy: { policy: 'no-referrer' }
}));
app.use(express.json({ limit: '6mb', strict: true }));
app.use(express.static(__dirname, { index: 'index.html', dotfiles: 'ignore' }));

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a little before trying again.' }
});

function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > MAX_MESSAGES) {
    return 'Send between 1 and 20 conversation messages.';
  }

  for (const message of messages) {
    if (!message || !['user', 'model'].includes(message.role) || !Array.isArray(message.parts) || message.parts.length > 3) {
      return 'The conversation format is invalid.';
    }

    for (const part of message.parts) {
      if (typeof part?.text === 'string') {
        if (part.text.length > MAX_TEXT_CHARS) return 'A message is too long.';
        continue;
      }

      const image = part?.inlineData;
      if (!image || !ALLOWED_IMAGE_TYPES.has(image.mimeType) || typeof image.data !== 'string') {
        return 'Only text and JPEG, PNG, or WebP images are supported.';
      }
      if (image.data.length > Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 8 || !/^[A-Za-z0-9+/]*={0,2}$/.test(image.data)) {
        return 'The image is too large or invalid.';
      }
      const decodedSize = Math.floor(image.data.length * 3 / 4) - (image.data.endsWith('==') ? 2 : image.data.endsWith('=') ? 1 : 0);
      if (decodedSize > MAX_IMAGE_BYTES) return 'Images must be 4 MB or smaller.';
    }
  }

  if (messages[messages.length - 1].role !== 'user') return 'The last conversation message must be from the user.';
  return null;
}

app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, configured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post('/api/chat', chatLimiter, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const validationError = validateMessages(req.body?.messages);
  if (validationError) return res.status(400).json({ error: validationError });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI service is not configured on the server.' });

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: req.body.messages
        }),
        signal: AbortSignal.timeout(45_000)
      }
    );

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      // Do not return provider response details or credentials to the browser.
      console.error(`AI provider request failed with status ${upstream.status}`);
      return res.status(502).json({ error: 'The AI service could not complete that request. Please try again.' });
    }

    const reply = result?.candidates?.[0]?.content?.parts
      ?.filter((part) => typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n');
    if (!reply) return res.status(502).json({ error: 'The AI service returned no text. Please try again.' });
    return res.json({ reply });
  } catch (error) {
    console.error('AI request failed:', error.name === 'TimeoutError' ? 'provider timeout' : 'network/server error');
    return res.status(502).json({ error: 'The AI service is temporarily unavailable. Please try again.' });
  }
});

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  if (error instanceof SyntaxError && 'body' in error) return res.status(400).json({ error: 'Invalid JSON request.' });
  console.error('Request handling error:', error.message);
  return res.status(500).json({ error: 'Internal server error.' });
});

app.listen(port, () => {
  console.log(`Shikshya Global AI listening on port ${port}`);
  if (!process.env.GEMINI_API_KEY) console.warn('GEMINI_API_KEY is not set; chat is disabled until configured.');
});
