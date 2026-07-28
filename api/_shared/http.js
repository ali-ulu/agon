const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function splitEnvList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getRequestHeader(req, name) {
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(req.headers || {})) {
    if (key.toLowerCase() === target) return Array.isArray(value) ? value[0] : value;
  }
  return undefined;
}

export function isProductionRuntime() {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
}

const RATE_LIMIT_WINDOW_MS = Number(process.env.AGON_RATE_LIMIT_WINDOW_MS || 60_000);
const RATE_LIMIT_MAX = Number(process.env.AGON_RATE_LIMIT_MAX || 60);
const rateLimitBuckets = new Map();

function getClientIp(req) {
  // The platform proxy (e.g. Vercel's edge) appends the real client IP as the
  // last entry; earlier entries can be forged by the client via a spoofed header.
  const forwardedFor = getRequestHeader(req, 'x-forwarded-for');
  if (forwardedFor) {
    const parts = forwardedFor.split(',').map((part) => part.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(req, res) {
  const key = getClientIp(req);
  const now = Date.now();
  const bucket = rateLimitBuckets.get(key) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }
  bucket.count += 1;
  rateLimitBuckets.set(key, bucket);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX));
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, RATE_LIMIT_MAX - bucket.count)));
  if (bucket.count > RATE_LIMIT_MAX) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return false;
  }
  return true;
}

function applySecurityHeaders(res) {
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => res.setHeader(key, value));
}

function setCorsHeaders(req, res, methods) {
  const origin = getRequestHeader(req, 'origin');
  const allowedOrigins = splitEnvList(process.env.ALLOWED_ORIGINS);
  const isProduction = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';

  if (!origin && !isProduction) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (allowedOrigins.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (origin && !isProduction && allowedOrigins.length === 0) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', [...methods, 'OPTIONS'].join(', '));
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key, X-Ingest-Token');
}

export function corsHeaders(res) {
  applySecurityHeaders(res);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key, X-Ingest-Token');
}

export function allowMethods(req, res, methods = ['GET']) {
  if (req.method === 'OPTIONS') return false;
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    res.status(405).json({ error: 'Method not allowed' });
    return true;
  }
  return false;
}

export function prepareApi(req, res, methods = ['GET']) {
  applySecurityHeaders(res);
  setCorsHeaders(req, res, methods);

  if (!checkRateLimit(req, res)) return false;

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return false;
  }

  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    res.status(405).json({ error: 'Method not allowed' });
    return false;
  }

  return true;
}

function readBearerToken(req) {
  const authorization = getRequestHeader(req, 'authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1];
}

export function requireToken(req, res, expected, options = {}) {
  if (!expected) {
    if (options.required) {
      res.status(options.status || 503).json({ error: options.message || 'Required token is not configured' });
      return false;
    }
    return true;
  }

  const provided = getRequestHeader(req, 'x-api-key') || readBearerToken(req);
  if (provided !== expected) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }

  return true;
}

export function requireApiTokenIfConfigured(req, res) {
  return requireToken(req, res, process.env.AGON_API_TOKEN || '', {
    required: isProductionRuntime(),
    status: 503,
    message: 'AGON_API_TOKEN is required in production',
  });
}

export function requireIngestToken(req, res) {
  const expected = process.env.AGON_EVENT_INGEST_TOKEN || process.env.AGON_API_TOKEN || '';
  if (!expected) {
    if (isProductionRuntime()) {
      res.status(503).json({ error: 'AGON_EVENT_INGEST_TOKEN or AGON_API_TOKEN is required in production' });
      return false;
    }
    return true;
  }

  const provided = getRequestHeader(req, 'x-ingest-token') || getRequestHeader(req, 'x-api-key') || readBearerToken(req);
  if (provided !== expected) {
    res.status(401).json({ error: 'Unauthorized' });
    return false;
  }

  return true;
}

const MAX_BODY_BYTES = Number(process.env.AGON_MAX_BODY_BYTES || 256 * 1024);

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) return JSON.parse(req.body);

  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export function jsonOk(res, data, status = 200) {
  return res.status(status).json(data);
}

export function jsonError(res, status, message) {
  return res.status(status).json({ error: message });
}

export function sendApiError(res, err) {
  console.error('API error:', err);
  const message = err instanceof Error ? err.message : 'Unknown server error';

  if (message.startsWith('Missing required environment variable')) {
    return jsonError(res, 500, message);
  }

  if (message === 'Request body too large') {
    return jsonError(res, 413, message);
  }

  return jsonError(res, 500, 'Internal server error');
}
