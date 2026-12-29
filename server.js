// Сервер «Тихой воды»: отдаёт страницу и пересылает состояние игроков по WebSocket.
// Без зависимостей, нужен только Node.js 18+. Запуск: node server.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const MON = require('./monster.js'), RIV = require('./river.js'), RAFT = require('./raft.js'), UPG = require('./upgrades.js'), ENC = require('./enc.js');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 8;   // в одной комнате
const MAX_ROOMS = 20;
const TICK = 1000 / 15;  // рассылок в секунду
const MAX_MSG = 2048;    // байт в одном сообщении от игрока

/* ---------- страница ---------- */
const page = fs.readFileSync(path.join(__dirname, 'index.html')), pageGz = zlib.gzipSync(page), riverJs = fs.readFileSync(path.join(__dirname, 'river.js')), upgJs = fs.readFileSync(path.join(__dirname, 'upgrades.js')), encJs = Buffer.from(fs.readFileSync(path.join(__dirname, 'enc.js'), 'utf8').split("  const RIV = require('./river.js')")[0] + '})(window);'), encGz = zlib.gzipSync(encJs), themeJs = zlib.gzipSync(fs.readFileSync(path.join(__dirname, 'themes.js')));
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/' || url === '/index.html') {
    const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding', ...(gz ? { 'Content-Encoding': 'gzip' } : {}) });
    res.end(gz ? pageGz : page);
  } else if (url === '/enc.js') { const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || ''); res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding', ...(gz ? { 'Content-Encoding': 'gzip' } : {}) }); res.end(gz ? encGz : encJs); }
  else if (url === '/themes.js') { const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || ''); res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding', ...(gz ? { 'Content-Encoding': 'gzip' } : {}) }); res.end(gz ? themeJs : zlib.gunzipSync(themeJs)); }
  else if (url === '/upgrades.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(upgJs); }
  else if (url === '/river.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(riverJs); }
  else if (url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); }
  else { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
});

/* ---------- WebSocket (RFC 6455, короткие текстовые сообщения) ---------- */
function frame(op, data) {
  const n = data.length; let h;
  if (n < 126) h = Buffer.from([0x80 | op, n]);
  else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, data]);
}
const text = obj => frame(1, Buffer.from(JSON.stringify(obj)));
const write = (p, buf) => { if (p.sock.writable && p.sock.writableLength < 65536) p.sock.write(buf); };

server.on('upgrade', (req, sock, head) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') return sock.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true); sock.setTimeout(0);
  const p = { sock, id: 0, room: null, slot: 0, name: '', s: null, alive: true, n: 0, t0: Date.now() };
  conns.add(p);
  let buf = Buffer.alloc(0);
  const onData = d => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    while (buf.length >= 2) {
      const op = buf[0] & 15, fin = buf[0] & 128, masked = buf[1] & 128; let n = buf[1] & 127, o = 2;
      if (!fin || !masked || n === 127) return sock.destroy();
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; }
      if (n > MAX_MSG) return sock.destroy();
      if (buf.length < o + 4 + n) return;
      const m = buf.subarray(o, o + 4), body = Buffer.from(buf.subarray(o + 4, o + 4 + n));
      for (let i = 0; i < n; i++) body[i] ^= m[i & 3];
      buf = buf.subarray(o + 4 + n);
      p.alive = true;
      if (op === 8) { sock.end(frame(8, Buffer.alloc(0))); return; }
      if (op === 9) write(p, frame(10, body));
      if (op === 1) {
        const now = Date.now(); if (now - p.t0 > 1000) { p.t0 = now; p.n = 0; }
        if (++p.n > 60) continue; // лишнее просто отбрасываем
        let j; try { j = JSON.parse(body.toString()); } catch (e) { continue; }
        if (j && typeof j === 'object') message(p, j);
      }
    }
  };
  sock.on('data', onData);
  sock.on('error', () => sock.destroy());
  sock.on('close', () => { conns.delete(p); leave(p); });
  if (head && head.length) onData(head);
});

/* ---------- комнаты ---------- */
const conns = new Set(), rooms = new Map(); let nextId = 1;
const clean = (v, n, d) => (typeof v === 'string' ? v : '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, n) || d;
const send = (room, obj, but) => { const b = text(obj); for (const q of room.players) if (q !== but) write(q, b); };
const names = room => send(room, { t: 'n', p: [...room.players].map(q => [q.id, q.slot, q.name]) });

const ups = u => { const o = {}; if (u && typeof u === 'object') for (const id of UPG.TEAM) { const v = u[id]; if (Number.isInteger(v)) o[id] = Math.max(0, Math.min(UPG.by[id].max, v)); } return o; };
const newRaft = P => RAFT.create(1 + Math.random() * 900 | 0, Math.max(0, ...P.map(p => (p.up && p.up.chart) || 0)));
function message(p, j) {
  if (j.t === 'hi' && !p.room) p.up = ups(j.u);
  if (j.t === 'hi' && !p.room) {
    const ride = j.m === 'ride', key = (ride ? 'ride:' : 'walk:') + clean(j.r, 24, 'main'); let room = rooms.get(key);
    if (!room) { if (rooms.size >= MAX_ROOMS) { write(p, text({ t: 'full' })); return; } room = { key, players: new Set(), fish: ride ? [makeFish()[1].map((q, i) => ({ ...q, x: i % 2 ? 2.8 : -2.8, z: i * 3 - 6 }))] : makeFish(), k: 0, mon: MON.create(), ride: ride ? newRaft([p]) : null }; rooms.set(key, room); }
    if (room.players.size >= MAX_PLAYERS) { write(p, text({ t: 'full' })); return; }
    const used = new Set([...room.players].map(q => q.slot)); while (used.has(p.slot)) p.slot++;
    p.id = nextId++; p.name = clean(j.n, 16, 'Рыбак ' + (p.slot + 1)); p.room = room; p.safe = Date.now() / 1000 + 12; room.players.add(p);
    write(p, text({ t: 'me', id: p.id, slot: p.slot })); names(room);
    console.log(`+ игрок ${p.id}, комната "${key}", всего ${room.players.size}`);
  }
  if (!p.room) return;
  // s: x y z yaw pitch режим bx by bz натяжение рыба доКлёва флаги(1 фонарь, 2 съеден)
  if (j.t === 's' && Array.isArray(j.s) && j.s.length === 13 && j.s.every(Number.isFinite)) p.s = j.s.map(v => Math.round(Math.max(-1000, Math.min(1000, v)) * 100) / 100);
  if (j.t === 'u') p.up = ups(j.u);
  // улов: f — рыба (-1: сеть, уточки, граната), n — сколько штук
  if (j.t === 'c' && Number.isInteger(j.f) && j.f >= -1 && j.f < 25 && Number.isFinite(j.w)) {
    const n = Number.isFinite(j.n) ? Math.max(1, Math.min(1e12, Math.floor(j.n))) : 1;
    if (Date.now() - (p.lastC || 0) > 150) { p.lastC = Date.now(); if (p.room.ride && !p.out) p.room.ride.have += n; if (j.f >= 0) send(p.room, { t: 'c', id: p.id, f: j.f, n, w: Math.max(0, Math.min(1000, j.w)) }, p); }
  }
  if (j.t === 'b' && Number.isFinite(j.x) && Number.isFinite(j.z) && Date.now() - (p.lastB || 0) > 200) { p.lastB = Date.now(); send(p.room, { t: 'b', x: r2(j.x), z: r2(j.z) }, p); const h = p.room.ride && RAFT.blast(p.room.ride, j.x, j.z); if (h) send(p.room, { t: h }); if (p.room.ride) for (const e of ENC.blast(p.room.ride, p.room.ride.x + j.x, p.room.ride.s - j.z, Date.now() / 1000)) send(p.room, e); }
  // удар по энкаунтеру: u — часть, c — поплавком
  if (j.t === 'x' && p.room.ride && !p.out && Number.isInteger(j.u)) { const e = ENC.strike(p.room.ride, p, j.u, j.c ? 1 : 0, Date.now() / 1000); if (e) send(p.room, e); }
  // вызов следующего энкаунтера клавишей, для проверки
  if (j.t === 'ec' && p.room.ride && !p.room.ride.enc && Date.now() - (p.room.ec || 0) > 800) { p.room.ec = Date.now(); const R = p.room.ride; if (R.encCall === undefined) R.encCall = R.encK = Number.isInteger(j.k) && ENC.D[j.k] ? j.k : ((R.encK ?? -1) + 1) % ENC.D.length; write(p, text({ t: 'ec', k: R.encCall })); }
  if (j.t === 'h' && p.room.ride && p.room.ride.boss && !p.out && Number.isFinite(j.d) && Date.now() - (p.lastH || 0) > 150) { p.lastH = Date.now(); p.room.ride.boss.hp -= Math.max(0, Math.min(.6, j.d)); }
  if (j.t === 'i' && typeof j.k === 'string' && p.room.ride && RAFT.goods(p.room.ride, j.k)) send(p.room, { t: 'buy', id: p.id, k: j.k }, p);
  if (j.t === 'p' && p.room.ride && [j.s, j.x, j.d].every(Number.isFinite)) { p.ps = Math.max(-1, Math.min(1, j.s)); p.px = Math.max(-1, Math.min(1, j.x)); p.spin = Math.sign(j.d); p.boost = !!j.b; p.pt = Date.now() / 1000; }
  if (j.t === 'd' && Date.now() - (p.room.dark || 0) > 9000) { p.room.dark = Date.now(); send(p.room, { t: 'd', id: p.id }, p); }
}
function leave(p) {
  const r = p.room; if (!r) return; p.room = null; r.players.delete(p);
  console.log(`- игрок ${p.id}, осталось ${r.players.size}`);
  if (r.players.size) names(r); else rooms.delete(r.key);
}

/* ---------- общие рыбы ---------- */
const HALLS = [
  (x, z) => Math.abs(x) < 7.7 && Math.abs(z) < 10.7,
  (x, z) => Math.hypot(x, z + 40) < 6.7,
  (x, z) => Math.abs(x - 38) < 1.8 && Math.abs(z) < 1.8,
  (x, z) => Math.abs(x - 38) < 7.2 && Math.abs(z + 40) < 7.2 && Math.hypot(x - 38, z + 40) > 2.4];
const C = [[0, 0, 5, 9], [0, -40, 4, 4], [38, 0, 1, 1], [43, -40, 1.5, 5]], rnd = (a, b) => a + Math.random() * (b - a);
const makeFish = () => C.map(c => Array.from({ length: 5 }, () => ({ x: c[0] + rnd(-c[2], c[2]), z: c[1] + rnd(-c[3], c[3]), a: rnd(0, 6.28), to: 0, s: rnd(.35, .7) })));
// рыбы реки живут в системе отсчёта плота
const riverPool = R => [(x, z) => { const s = R.s - z, h = R.riv.at(s, x + R.x); return h !== null && h < -1 && Math.hypot(x, z) > 2.2 && Math.hypot(x, z) < 11; }];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function swim(room, dt) {
  const POOL = room.ride ? riverPool(room.ride) : HALLS;
  const lead = new Map();
  for (const p of room.players) { const s = p.s; if (!s || s[5] < 4 || s[5] > 6) { p.lead = null; continue; }
    const z = POOL.findIndex(f => f(s[6], s[8])); if (z < 0) continue;
    if (!p.lead || lead.has(p.lead) || !room.fish[z].includes(p.lead)) p.lead = room.fish[z].filter(q => !lead.has(q)).sort((a, b) => Math.hypot(a.x - s[6], a.z - s[8]) - Math.hypot(b.x - s[6], b.z - s[8]))[0] || null;
    if (p.lead) lead.set(p.lead, s); }
  room.fish.forEach((L, z) => L.forEach(q => {
    const s = lead.get(q); let sp = q.s;
    if (s) { const d = Math.hypot(s[6] - q.x, s[8] - q.z); q.to = Math.atan2(s[8] - q.z, s[6] - q.x); sp = d < .3 ? 0 : s[5] === 4 ? Math.min(1.4, d / Math.max(.4, s[11])) : 2.5; }
    else if (Math.random() < dt * .35) q.to = q.a + rnd(-1.2, 1.2);
    q.a += wrap(q.to - q.a) * Math.min(1, dt * (s ? 5 : 1.3));
    const m = s ? 0 : z === 2 ? .3 : .8, X = q.x + Math.cos(q.a) * sp * dt, Z = q.z + Math.sin(q.a) * sp * dt;
    if (POOL[z](X + Math.cos(q.a) * m, Z + Math.sin(q.a) * m)) { q.x = X; q.z = Z; } else if (room.ride && !POOL[z](q.x, q.z)) { const s0 = room.ride.s, ax = room.ride.riv.center(s0 - q.z) - room.ride.x, l = Math.hypot(q.x, q.z) || 1; if (l < 2.3) { q.x *= 1 + dt; q.z *= 1 + dt; } else if (l > 10.9) { q.x *= 1 - dt; q.z *= 1 - dt; } else q.x += (ax - q.x) * Math.min(1, dt * 4); q.a += dt; } else if (!s) { q.to = q.a + 2.2; q.a += dt * 2; }
  }));
}
const r2 = v => Math.round(v * 100) / 100;
let prev = Date.now();
setInterval(() => {
  const now = Date.now(), dt = Math.min(.2, (now - prev) / 1000); prev = now;
  for (const room of rooms.values()) {
    if (room.ride) for (const e of RAFT.step(room.ride, [...room.players].filter(p => p.s), dt, now / 1000)) {
      if (e.t === 'eat') send(room, { t: 'k', id: e.p.id, x: 0, z: 0 });
      if (e.t === 'pass') send(room, { t: 'pass', g: e.g, need: room.ride.need });
      if (e.t === 'block') send(room, { t: 'block', left: e.left });
      if (e.t === 'suck') send(room, { t: 'suck', lost: e.lost });
      if (e.t === 'en') send(room, e);
      if (e.t === 'way') send(room, { t: 'way', k: e.k });
      if (e.t === 'wend') send(room, { t: 'wend' });
      if (e.t === 'boss' || e.t === 'bwin' || e.t === 'bgone') send(room, { t: e.t, k: e.k });
      if (e.t === 'over') send(room, { t: 'over', g: e.g });
      if (e.t === 'run') { room.ride = newRaft([...room.players]); for (const p of room.players) p.out = false; }
    }
    swim(room, dt);
    const w = { t: 'w', p: [...room.players].filter(p => p.s).map(p => [p.id, ...p.s]) };
    if (room.k++ % 3 === 0) w.f = room.fish.flat().flatMap(q => [r2(q.x), r2(q.z), r2(wrap(q.a))]);
    const alive = [...room.players].filter(p => p.s), hit = room.ride ? null : MON.step(room.mon, alive, dt, now / 1000), m = room.mon;
    if (hit) { send(room, { t: 'k', id: hit.caught.id, x: hit.at[0], z: hit.at[1] }); hit.caught.s[0] = hit.at[0]; hit.caught.s[2] = hit.at[1]; hit.caught.hold = now + 3000; }
    if (room.ride) { const R = room.ride; w.r = [r2(R.s), Math.round(R.yaw * 1000) / 1000, r2(R.vs), r2(R.om), r2(R.x), r2(R.vx), R.boost ? 1 : 0]; if (R.pick) w.c = R.pick; const D = R.duck; w.q = [R.stage, R.have, R.need, R.have >= R.need ? 1 : 0, R.seed, Math.floor(UPG.quota(Math.max(1, R.n), R.stage + 1, (R.M || {}).brib) * (.5 + .25 * ((R.M || {}).cage || 0)))]; if (R.boss) w.b = [r2(R.boss.x), r2(R.boss.s), r2(R.boss.a), Math.round(Math.max(0, R.boss.hp / R.boss.max) * 1000) / 1000, R.boss.k, Math.ceil(R.boss.t)]; if (R.moor) w.k = R.moor; if (R.enc) w.e = ENC.pack(R); w.h = R.whDone || 0; if (D.m) w.u = [r2(D.x), r2(D.s), r2(D.a), D.m]; const o = [...room.players].filter(p => p.out).map(p => p.id); if (o.length) w.o = o; }
    else if (m.m !== MON.HIDE) w.m = [r2(m.x), r2(m.z), r2(wrap(m.a)), m.m, m.tgt ? m.tgt.id : 0];
    send(room, w);
  }
}, TICK);
// отключаем тех, кто пропал без закрытия соединения или не вошёл в комнату
setInterval(() => { for (const p of conns) { if (!p.alive || (!p.room && Date.now() - p.t0 > 60000)) { p.sock.destroy(); continue; } p.alive = false; write(p, frame(9, Buffer.alloc(0))); } }, 20000);

server.listen(PORT, '0.0.0.0', () => console.log('Тихая вода: http://localhost:' + PORT));
process.on('SIGTERM', () => { for (const p of conns) p.sock.end(frame(8, Buffer.alloc(0))); server.close(); setTimeout(() => process.exit(0), 1000).unref(); });
