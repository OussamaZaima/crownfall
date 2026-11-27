// Crownfall server: zero dependencies. Static files + JSON API + Server-Sent Events.
const http = require('http');
const fs = require('fs');
const path = require('path');
const E = require('./public/engine.js');
const Bot = require('./bot.js');

const PUBLIC = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;
const BOTS = ['Ser Aldric', 'Lady Maren', 'Lord Brannoch', 'Dame Isolde', 'Ser Cedric'];
const ACTIONS = new Set(['roll', 'buy', 'pass', 'end', 'jailpay', 'jailcard', 'pay', 'bank', 'build', 'sell', 'mort', 'unmort', 'tradeOffer', 'tradeYes', 'tradeNo']);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.ico': 'image/x-icon' };

const rooms = new Map();

function cleanName(n) { return String(n || '').replace(/[^\w .'-]/g, '').trim().slice(0, 16) || 'Lord'; }
function genCode() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += a[Math.floor(Math.random() * a.length)];
    if (!rooms.has(c)) return c;
  }
}
function uniq(room, n) { let x = n, k = 2; while (room.seats.some(s => s.n === x)) x = n + ' ' + k++; return x; }
const seatOf = (room, pid) => room.seats.findIndex(s => s.pid === pid);

function payload(room, pid) {
  const me = seatOf(room, pid);
  return JSON.stringify({
    c: room.code,
    seats: room.seats.map(s => ({ n: s.n, k: s.k, on: s.k === 'bot' ? true : room.clients.has(s.pid) })),
    S: room.S, me, host: me === 0
  });
}
function broadcast(room) {
  room.touched = Date.now();
  for (const [pid, res] of room.clients) {
    try { res.write('data: ' + payload(room, pid) + '\n\n'); } catch (e) { room.clients.delete(pid); }
  }
}
function schedule(room) {
  clearTimeout(room.timer);
  if (!room.S || room.S.phase !== 'play') return;
  room.timer = setTimeout(() => {
    const S = room.S;
    if (!S || S.phase !== 'play') return;
    try {
      const tr = Bot.trade(S);
      if (tr) { E.act(S, tr.pi, tr.a); broadcast(room); schedule(room); return; }
      const a = Bot.next(S);
      if (a) { E.act(S, S.t, a); broadcast(room); schedule(room); }
    } catch (e) { console.error('bot error', e); }
  }, 900);
}

function handle(room, pid, b) {
  const si = seatOf(room, pid);
  const inGame = !!room.S;
  switch (b.t) {
    case 'addbot': {
      if (si !== 0 || inGame || room.seats.length >= 6) return { err: 'Cannot add a bot.' };
      const n = BOTS.find(x => !room.seats.some(s => s.n === x)) || 'Bot ' + room.seats.length;
      room.seats.push({ n, k: 'bot', pid: null }); break;
    }
    case 'rmbot': {
      const i = b.i;
      if (si !== 0 || inGame || !room.seats[i] || room.seats[i].k !== 'bot') return { err: 'Cannot remove that.' };
      room.seats.splice(i, 1); break;
    }
    case 'start': {
      if (si !== 0 || inGame || room.seats.length < 2) return { err: 'Need at least two players.' };
      room.S = E.newGame(room.seats.map(s => ({ k: s.k, n: s.n }))); break;
    }
    case 'rematch': {
      if (si !== 0 || !inGame) return { err: 'Not available.' };
      room.S = null; break;
    }
    case 'handbot': {
      const i = b.i;
      if (si !== 0 || !room.seats[i] || i === 0 || room.seats[i].k !== 'human') return { err: 'Cannot do that.' };
      room.seats[i].k = 'bot'; room.seats[i].pid = null;
      if (room.S) room.S.players[i].k = 'bot'; break;
    }
    case 'act': {
      if (!inGame || si < 0) return { err: 'You are not in this game.' };
      const a = b.a;
      if (!a || typeof a.t !== 'string' || !ACTIONS.has(a.t)) return { err: 'Bad action.' };
      if (a.t === 'bank' && !(room.S.t === si && room.S.step === 'debt')) return { err: 'You can only go bankrupt when you cannot pay.' };
      let r;
      try { r = E.act(room.S, si, a); } catch (e) { return { err: 'Bad action.' }; }
      if (r.err) return r;
      break;
    }
    case 'leave': {
      if (si > 0 && !inGame) room.seats.splice(si, 1);
      room.clients.delete(pid); break;
    }
    default: return { err: 'Unknown request.' };
  }
  broadcast(room); schedule(room);
  return { ok: 1 };
}

function readBody(req, cb) {
  let d = '';
  req.on('data', c => { d += c; if (d.length > 20000) req.destroy(); });
  req.on('end', () => { try { cb(JSON.parse(d)); } catch (e) { cb(null); } });
}
function json(res, code, o) { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); }

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/healthz') { res.writeHead(200); return res.end('ok'); }

  if (u.pathname === '/events') {
    const room = rooms.get((u.searchParams.get('c') || '').toUpperCase());
    const pid = (u.searchParams.get('p') || '').slice(0, 40);
    if (!room || !pid) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' });
    res.write('retry: 2000\n\n');
    const old = room.clients.get(pid);
    if (old) { try { old.end(); } catch (e) {} }
    room.clients.set(pid, res);
    res.write('data: ' + payload(room, pid) + '\n\n');
    broadcast(room);
    req.on('close', () => { if (room.clients.get(pid) === res) { room.clients.delete(pid); broadcast(room); } });
    return;
  }

  if (u.pathname === '/api' && req.method === 'POST') {
    return readBody(req, b => {
      if (!b || typeof b.p !== 'string' || !b.p || b.p.length > 40) return json(res, 400, { err: 'Bad request.' });
      const pid = b.p;
      if (b.t === 'create') {
        if (rooms.size > 500) return json(res, 503, { err: 'Server is busy.' });
        const code = genCode();
        const room = { code, seats: [{ n: cleanName(b.name), k: 'human', pid }], S: null, clients: new Map(), timer: null, touched: Date.now() };
        const bots = Math.max(0, Math.min(5, parseInt(b.bots) || 0));
        for (let i = 0; i < bots; i++) room.seats.push({ n: BOTS[i], k: 'bot', pid: null });
        if (b.start && room.seats.length >= 2) room.S = E.newGame(room.seats.map(s => ({ k: s.k, n: s.n })));
        rooms.set(code, room);
        schedule(room);
        return json(res, 200, { c: code });
      }
      if (b.t === 'join') {
        const room = rooms.get(String(b.c || '').toUpperCase());
        if (!room) return json(res, 404, { err: 'No room with that code.' });
        const name = cleanName(b.name);
        if (seatOf(room, pid) >= 0) return json(res, 200, { c: room.code });
        if (!room.S) {
          if (room.seats.length >= 6) return json(res, 400, { err: 'That room is full.' });
          room.seats.push({ n: uniq(room, name), k: 'human', pid });
        } else {
          const i = room.seats.findIndex((s, k) => k > 0 && s.k === 'human' && s.n === name && !room.clients.has(s.pid));
          if (i > 0) room.seats[i].pid = pid; // take over your old seat
        }
        broadcast(room);
        return json(res, 200, { c: room.code });
      }
      const room = rooms.get(String(b.c || '').toUpperCase()) || [...rooms.values()].find(r => seatOf(r, pid) >= 0);
      if (!room) return json(res, 404, { err: 'Room not found.' });
      return json(res, 200, handle(room, pid, b));
    });
  }

  // static files
  let p = decodeURIComponent(u.pathname);
  if (p === '/') p = '/index.html';
  const f = path.normalize(path.join(PUBLIC, p));
  if (!f.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
});

setInterval(() => { for (const r of rooms.values()) res_ping(r); }, 20000);
function res_ping(r) { for (const [pid, res] of r.clients) { try { res.write(': ping\n\n'); } catch (e) { r.clients.delete(pid); } } }
setInterval(() => {
  const cutoff = Date.now() - 3 * 3600 * 1000;
  for (const [c, r] of rooms) if (r.touched < cutoff && r.clients.size === 0) { clearTimeout(r.timer); rooms.delete(c); }
}, 600000);

server.listen(PORT, () => console.log('Crownfall running on http://localhost:' + PORT));
