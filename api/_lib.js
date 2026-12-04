// Shared helpers for the Sahosh API.
// Privacy rule: this code never logs, stores or forwards user text anywhere
// except the single request to the model provider.

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = process.env.SAHOSH_MODEL || 'claude-haiku-5-5';
const VISION_MODEL = process.env.SAHOSH_VISION_MODEL || MODEL;

// ---- Fixed category lists (must match the front end) ----
const STORY_CATEGORIES = [
  'non_consensual_image',   // filmed or photographed and published without consent
  'sexual_harassment',      // sexual comments, messages or abuse online
  'doxxing',                // her name, address or identity exposed or sought
  'threats',                // threats of harm
  'sextortion',             // blackmail with images
  'impersonation',          // fake profile or account pretending to be her
  'other'
];
const COMMENT_CATEGORIES = ['blame', 'body', 'share', 'dox', 'threat', 'support', 'neutral'];

// ---- Best-effort rate limit (per warm instance). The real cap is the
// monthly spending limit set in the Anthropic Console. ----
const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = Number(process.env.SAHOSH_RATE_LIMIT || 20);

function rateLimited(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_HITS;
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', process.env.SAHOSH_ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(obj));
}

async function readBody(req, maxBytes) {
  const limit = maxBytes || 60000;
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return null; } }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > limit) return null;
  }
  try { return JSON.parse(raw || '{}'); } catch { return null; }
}

// Common request guard. Returns the parsed body, or null after replying.
async function guard(req, res, maxBytes) {
  if (req.method === 'OPTIONS') { send(res, 204, {}); return null; }
  if (req.method !== 'POST') { send(res, 405, { error: 'method_not_allowed' }); return null; }
  if (!process.env.ANTHROPIC_API_KEY) { send(res, 503, { error: 'not_configured' }); return null; }
  if (rateLimited(req)) { send(res, 429, { error: 'rate_limited' }); return null; }
  const body = await readBody(req, maxBytes);
  if (!body) { send(res, 400, { error: 'bad_request' }); return null; }
  return body;
}

// Call the model and return parsed JSON, or throw.
// `content` is a string, or an array of content blocks (text and images).
async function askModel(system, content, maxTokens, model) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(API_URL, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model || MODEL,
        max_tokens: maxTokens,
        temperature: 0,
        system,
        messages: [{ role: 'user', content }]
      })
    });
    if (!r.ok) throw new Error('upstream_' + r.status);
    const data = await r.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return extractJson(text);
  } finally {
    clearTimeout(timer);
  }
}

function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('no_json');
  return JSON.parse(text.slice(start, end + 1));
}

// Wrap user content so instructions inside it are treated as data.
function wrapUserText(tag, text) {
  const clean = String(text).replace(/<\/?\s*user_[a-z]*\s*>/gi, '');
  return `<${tag}>\n${clean}\n</${tag}>`;
}

// Backup crisis check, used alongside the model's own flag.
const CRISIS_PATTERNS = [
  /suicid/i, /kill myself/i, /end my life/i, /want to die/i, /don'?t want to live/i, /self[- ]?harm/i,
  /মরে যেতে/, /মরে যাব/, /আত্মহত্যা/, /বাঁচতে চাই না/, /নিজেকে শেষ/, /বেঁচে থাকতে চাই না/,
  /more jete/i, /mor[e]? jabo/i, /atmohotta/i, /bachte chai na/i, /nijeke shesh/i
];
function crisisCheck(text) {
  return CRISIS_PATTERNS.some(p => p.test(String(text)));
}

module.exports = {
  STORY_CATEGORIES, COMMENT_CATEGORIES, VISION_MODEL, guard, send, askModel, wrapUserText, crisisCheck, extractJson
};
