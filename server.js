// Local development server: serves index.html and the /api functions.
// Run:  ANTHROPIC_API_KEY=sk-... node server.js   then open http://localhost:3000
// In production, Vercel runs the files in /api directly and this file is not used.

const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env if present (no extra package needed)
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n').forEach(line => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch {}

const routes = {
  '/api/classify': require('./api/classify'),
  '/api/comments': require('./api/comments'),
  '/api/screenshot': require('./api/screenshot')
};

const PORT = Number(process.env.PORT || 3000);

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  if (routes[url]) return routes[url](req, res);
  if (url === '/' || url === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
  }
  res.statusCode = 404;
  res.end('Not found');
}).listen(PORT, () => {
  console.log(`Sahosh running at http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) console.log('No ANTHROPIC_API_KEY set: the app will run in demo mode.');
});
