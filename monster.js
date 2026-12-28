// Спасатель: карта, поиск пути и поведение монстра. Всё считается на сервере.
'use strict';

/* ---------- карта (та же, что floorAt в index.html) ---------- */
function floorAt(x, z) { // высота дна или null, если стена
  if (Math.abs(x) < 13 && Math.abs(z) < 16) {
    const cz = Math.max(-12.5, Math.min(12.5, Math.floor(z / 5) * 5 + 2.5));
    if (Math.hypot(Math.abs(x) - 10, z - cz) < .5) return null;
    return Math.abs(x) < 8 && Math.abs(z) < 11 ? -3.1 : 0;
  }
  const rb = Math.hypot(x, z + 40);
  if (rb < 12) return rb < 7 ? -9.2 : 0;
  if (Math.abs(x) < 1.6 && z < -15 && z > -29.2) return 0;
  if (Math.abs(x - 38) < 16 && Math.abs(z) < 16) {
    const q = x - 38, c = v => Math.max(-12.5, Math.min(12.5, Math.floor(v / 5) * 5 + 2.5));
    if (Math.hypot(q - c(q), z - c(z)) < .42) return null;
    return Math.abs(q) < 1.9 && Math.abs(z) < 1.9 ? -14.2 : -.75;
  }
  if (Math.abs(x - 38) < 12 && Math.abs(z + 40) < 12) {
    if (Math.hypot(x - 38, z + 40) < 2) return null;
    return Math.abs(x - 38) < 7.5 && Math.abs(z + 40) < 7.5 ? -3 : 0;
  }
  if (Math.abs(z) < 1.6 && x > 12 && x < 23) return x > 18 ? -.4 : 0;
  if (Math.abs(z + 40) < 1.6 && x > 10.8 && x < 27) return 0;
  if (Math.abs(x - 38) < 1.6 && z > -29 && z < -15) return z > -21 ? -.4 : 0;
  return null;
}
const water = (x, z) => { const h = floorAt(x, z); return h !== null && h < -1; };

/* ---------- сетка проходимости: 0 стена, 1 пол, 2 вода ---------- */
const S = .5, X0 = -14, Z0 = -53, NX = 138, NZ = 140, grid = new Uint8Array(NX * NZ);
const cx = x => Math.floor((x - X0) / S), cz = z => Math.floor((z - Z0) / S), wx = i => X0 + (i + .5) * S, wz = j => Z0 + (j + .5) * S;
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = wx(i), z = wz(j); let ok = floorAt(x, z) !== null;
  for (let k = 0; k < 8 && ok; k++) ok = floorAt(x + Math.cos(k * .785) * .42, z + Math.sin(k * .785) * .42) !== null;
  grid[j * NX + i] = ok ? (water(x, z) ? 2 : 1) : 0;
}
const cell = (x, z) => { const i = cx(x), j = cz(z); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
const open = (x, z) => { const c = cell(x, z); return c >= 0 && grid[c] > 0; };
function nearest(x, z) { // ближайшая проходимая клетка
  const i = cx(x), j = cz(z); let best = -1, bd = 1e9;
  for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NX || J >= NZ || !grid[J * NX + I]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = J * NX + I; } }
  return best;
}
// поле расстояний до цели; плыть дороже, чем идти
function field(x, z, out) {
  out = out || new Uint16Array(NX * NZ); out.fill(65535); const s = nearest(x, z); if (s < 0) return out;
  const Q = [[s]]; out[s] = 0;
  for (let d = 0; d < Q.length; d++) { const L = Q[d]; if (!L) continue;
    for (const c of L) { if (out[c] !== d) continue; const i = c % NX, j = (c - i) / NX;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NX || J >= NZ) continue;
        const n = J * NX + I; if (!grid[n] || (a && b && (!grid[j * NX + I] || !grid[J * NX + i]))) continue;
        const w = d + (a && b ? 7 : 5) * (grid[n] === 2 ? 1.6 : 1) | 0; if (w < out[n]) { out[n] = w; (Q[w] || (Q[w] = [])).push(n); } } }
    Q[d] = null; }
  return out;
}
const pathDist = (f, x, z) => { const c = nearest(x, z); return c < 0 ? 1e9 : f[c] / 10; }; // примерно метры
function clear(x0, z0, x1, z1, test) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .3); for (let i = 1; i < n; i++) if (!test(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; }
const sees = (x0, z0, x1, z1) => clear(x0, z0, x1, z1, (x, z) => floorAt(x, z) !== null);

/* ---------- поведение ---------- */
const HALL = [[0, 0], [0, -40], [38, 0], [38, -40]];
const POST = [[[0, 13.5], [0, -13.5], [-11.5, 5]], [[9.5, -40], [-9.5, -40], [0, -30.5]], [[30, 5], [46, -5], [38, 10]], [[38, -30], [47.5, -49], [28, -31]]];
const START = [[-9, 13.6], [0, -50], [52, 14], [48, -50]]; // куда возвращаются пойманные
const HIDE = 0, WALK = 1, SPOT = 2, CHASE = 3, GRAB = 4;
const WALK_V = 2.2, CHASE_V = 3.5, SWIM_V = 2.7, SEE = 16;
const DELAY = +(process.env.MONSTER_DELAY || 40), pick = a => a[Math.random() * a.length | 0];
const hall = (x, z) => x > 17.5 ? (z < -22 ? 3 : 2) : z < -22 ? 1 : 0;
const create = () => ({ x: 0, z: -40, a: 0, m: HIDE, t: 0, wait: DELAY, tgt: null, f: null, buf: null, cool: 0, lost: 0, path: 0, rest: 0 });
const farHall = (P, x, z) => { let b = 0, bd = -1; HALL.forEach((h, i) => { const d = Math.min(...P.map(p => Math.hypot(p.s[0] - h[0], p.s[2] - h[1])), x === undefined ? 1e9 : Math.hypot(x - h[0], z - h[1])); if (d > bd) { bd = d; b = i; } }); return b; };
function goTo(m, h, at) { // h: зал, at: точное место
  let p = at; if (!p) do p = pick(POST[h]); while (Math.hypot(p[0] - m.x, p[1] - m.z) < 2);
  m.dest = p; m.f = m.buf = field(p[0], p[1], m.buf); m.m = WALK; m.t = 0; m.tgt = null; m.rest = 0;
}
// после передышки идёт туда, где кто-то из игроков стоит прямо сейчас
function hunt(m, prey) { if (m.cool > 0 || !prey.length) return goTo(m, Math.random() * 4 | 0); const p = pick(prey).s; goTo(m, hall(p[0], p[2]), Math.random() < .7 ? [p[0], p[2]] : null); }
function walk(m, dt, v) { // вниз по полю расстояний, срезая углы
  const c0 = nearest(m.x, m.z); if (c0 < 0) return; let c = c0, gx = wx(c % NX), gz = wz((c / NX) | 0);
  for (let k = 0; k < 9; k++) { const i = c % NX, j = (c / NX) | 0; let b = c;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const n = (j + y) * NX + i + x; if (grid[n] && m.f[n] < m.f[b] && (!x || !y || (grid[j * NX + i + x] && grid[(j + y) * NX + i]))) b = n; }
    if (b === c) break; c = b; const X = wx(c % NX), Z = wz((c / NX) | 0); if (k && !clear(m.x, m.z, X, Z, open)) break; gx = X; gz = Z; }
  steer(m, gx, gz, dt, v);
}
function steer(m, gx, gz, dt, v) {
  const dx = gx - m.x, dz = gz - m.z, d = Math.hypot(dx, dz); if (d < .02) return;
  if (water(m.x, m.z)) v = Math.min(v, SWIM_V);
  const s = Math.min(d, v * dt); m.x += dx / d * s; m.z += dz / d * s;
  const to = Math.atan2(dx, -dz), da = Math.atan2(Math.sin(to - m.a), Math.cos(to - m.a)); m.a += da * Math.min(1, dt * 9);
}
// P — живые игроки {s:[x,y,z,...], safe}, now — секунды. Возвращает {caught, at} или null
function step(m, P, dt, now) {
  if (!P.length) { m.m = HIDE; m.wait = DELAY; return null; }
  m.t += dt; m.cool -= dt;
  if (m.m === HIDE) { if ((m.wait -= dt) > 0) return null; const h = farHall(P); [m.x, m.z] = h === 3 ? [43, -40] : HALL[h]; m.cool = 0; goTo(m, h); return null; }
  const prey = P.filter(p => !(p.safe > now));
  if (m.m === WALK) {
    let best = null, bd = m.cool > 0 ? 3.5 : SEE;
    for (const p of prey) { const d = Math.hypot(p.s[0] - m.x, p.s[2] - m.z); if (d < bd && sees(m.x, m.z, p.s[0], p.s[2])) { bd = d; best = p; } }
    if (best) { m.m = SPOT; m.t = 0; m.tgt = best; return null; }
    if (Math.hypot(m.dest[0] - m.x, m.dest[1] - m.z) > 1.2 && m.t < 60) walk(m, dt, WALK_V);
    else if ((m.rest += dt) > 1.5) hunt(m, prey);
    return null;
  }
  if (m.m === GRAB) { if (m.t > 1.8) goTo(m, farHall(P)); return null; }
  // цель ушла из игры или её только что поймали
  if (!prey.includes(m.tgt)) { m.cool = 8; goTo(m, farHall(P)); return null; }
  const T = m.tgt.s, d = Math.hypot(T[0] - m.x, T[2] - m.z);
  if (m.m === SPOT) { const to = Math.atan2(T[0] - m.x, -(T[2] - m.z)); m.a += Math.atan2(Math.sin(to - m.a), Math.cos(to - m.a)) * Math.min(1, dt * 7); if (m.t > 1.5) { m.m = CHASE; m.t = 0; m.lost = 0; m.path = 0; } return null; }
  const vis = sees(m.x, m.z, T[0], T[2]); m.lost = vis ? 0 : m.lost + dt;
  if ((m.path -= dt) <= 0) { m.path = .4;
    for (const p of prey) { const e = Math.hypot(p.s[0] - m.x, p.s[2] - m.z); if (p !== m.tgt && e < d * .6 && sees(m.x, m.z, p.s[0], p.s[2])) { m.tgt = p; m.path = 0; return null; } }
    m.f = m.buf = field(T[0], T[2], m.buf); }
  if (d < 1.15) { m.m = GRAB; m.t = 0; m.cool = 20; const p = m.tgt; m.tgt = null; p.safe = now + 9; const h = farHall(P.filter(q => q !== p).concat({ s: [m.x, 0, m.z] })); return { caught: p, at: START[h] }; }
  if (m.t > 38 || (m.lost > 4 && pathDist(m.f, m.x, m.z) > 8)) { m.cool = 16; goTo(m, farHall(P)); return null; }
  if (d < 3 && clear(m.x, m.z, T[0], T[2], open)) steer(m, T[0], T[2], dt, CHASE_V); else walk(m, dt, CHASE_V);
  return null;
}
module.exports = { walk, floorAt, water, create, step, open, field, pathDist, HIDE, WALK, SPOT, CHASE, GRAB };
