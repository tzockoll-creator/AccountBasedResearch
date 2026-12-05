/**
 * Server-side Vercel Serverless Function proxy for Anthropic Messages API.
 * Keeps ANTHROPIC_API_KEY strictly on the server (never exposed to browser bundles).
 */

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

const ALLOWED_MODELS = new Set([
  'claude-haiku-4-5-20251001',
  'claude-sonnet-4-20250514',
  'claude-3-5-sonnet-20241022',
  'claude-3-5-haiku-20241022',
]);

const MAX_ALLOWED_TOKENS = 8192;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitStore = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX_REQUESTS;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }

  // Optional shared access token guard for private deployments
  const requiredToken = process.env.APP_ACCESS_TOKEN;
  if (requiredToken) {
    const provided = req.headers['x-app-token'] || '';
    if (provided !== requiredToken) {
      return res.status(401).json({ error: { message: 'Unauthorized' } });
    }
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : (forwardedFor || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();

  if (isRateLimited(clientIp)) {
    return res.status(429).json({ error: { message: 'Too many requests. Please try again shortly.' } });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: { message: 'Server is missing ANTHROPIC_API_KEY environment variable.' },
    });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const model = typeof body.model === 'string' && ALLOWED_MODELS.has(body.model)
    ? body.model
    : 'claude-haiku-4-5-20251001';

  const maxTokens = Math.min(
    Math.max(1, Number(body.max_tokens) || 4096),
    MAX_ALLOWED_TOKENS
  );

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return res.status(400).json({ error: { message: 'Invalid request: messages array is required.' } });
  }

  const payload = {
    model,
    max_tokens: maxTokens,
    messages: body.messages,
  };

  if (typeof body.system === 'string' && body.system.length > 0) {
    payload.system = body.system;
  }

  if (Array.isArray(body.tools)) {
    payload.tools = body.tools.filter(
      (t) => t && t.type === 'web_search_20250305' && t.name === 'web_search'
    );
  }

  try {
    const upstream = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'anthropic-version': ANTHROPIC_VERSION,
        'x-api-key': apiKey,
      },
      body: JSON.stringify(payload),
    });

    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
    return res.send(text);
  } catch (_err) {
    return res.status(502).json({ error: { message: 'Failed to reach upstream Anthropic API.' } });
  }
}
