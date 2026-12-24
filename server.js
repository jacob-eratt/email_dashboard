import http from 'node:http';
import fs from 'node:fs/promises';
import { createAgent, MODEL } from './lib/agent.js';

const PORT = Number(process.env.PORT) || 3000;
const at = p => new URL(p, import.meta.url);
const db = JSON.parse(await fs.readFile(at('data/db.json'), 'utf8'));
const SAVED = at('data/saved-preferences.json');
const agent = createAgent(db);

const saved = async () => { try { return JSON.parse(await fs.readFile(SAVED, 'utf8')); } catch { return db.preferences; } };
const send = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
async function body(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 100_000) throw new Error('Request too large'); }
  return JSON.parse(s);
}

const routes = {
  'GET /': async (req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(await fs.readFile(at('public/index.html'))); },
  'GET /api/data': async (req, res) => { agent.reset(); send(res, 200, { ...db, preferences: await saved() }); },
  'PUT /api/preferences': async (req, res) => {
    const list = await body(req);
    if (!Array.isArray(list) || list.length > 50) return send(res, 400, { error: 'Bad preferences' });
    const clean = list.map(r => ({ label: String(r.label).slice(0, 60), days: Array.isArray(r.days) ? r.days.map(Number) : null, from: Number(r.from), to: Number(r.to), ...(r.on === false ? { on: false } : {}) }));
    await fs.writeFile(SAVED, JSON.stringify(clean, null, 2)); send(res, 200, {});
  },
  'DELETE /api/preferences': async (req, res) => { await fs.rm(SAVED, { force: true }); send(res, 200, {}); },
  'POST /api/command': async (req, res) => {
    const { text, state } = await body(req);
    if (typeof text !== 'string' || !text.trim() || text.length > 1000) return send(res, 400, { error: 'Type a request of up to 1,000 characters.' });
    const t = Date.now();
    try { const out = await agent.ask(text, state); console.log(`${Date.now() - t} ms  ${text}`); send(res, 200, out); }
    catch (e) { console.error('Assistant error:', e.message); send(res, 502, { error: 'The assistant isn’t available right now. Clicking still works. Details are in the terminal.' }); }
  },
};

http.createServer(async (req, res) => {
  // This runs on your own Claude login, so only pages served from this computer may call it.
  const hosts = [`localhost:${PORT}`, `127.0.0.1:${PORT}`], o = req.headers.origin;
  if (!hosts.includes(req.headers.host) || (o && !hosts.includes(o.replace('http://', '')))) return send(res, 403, { error: 'Local use only' });
  const h = routes[`${req.method} ${req.url.split('?')[0]}`];
  if (!h) return send(res, 404, { error: 'Not found' });
  try { await h(req, res); } catch (e) { if (!res.headersSent) send(res, 400, { error: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`Dashboard: http://localhost:${PORT}  (assistant: ${MODEL})`));
process.on('SIGINT', () => { agent.close(); process.exit(); });
