// Плот: течение, вёсла, столкновения, квоты, ворота и Мать уточек. Считается на сервере.
'use strict';
const RIV = require('./river.js'), UPG = require('./upgrades.js');
const SEG = RIV.SEG, RAD = 1.95, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = (x, a, b) => Math.min(b, Math.max(a, x));
// общие прокачки: по каждой берётся лучший уровень среди тех, кто на плоту
const mods = P => { const M = {}; for (const id of UPG.TEAM) { M[id] = 0; for (const p of P) M[id] = Math.max(M[id], (p.up && p.up[id]) || 0); } return M; };
const quota = (n, stage, M) => UPG.quota(n, stage, M ? M.brib : 0);
const HIDE = 0, SWIM = 1, BITE = 2, SINK = 3;
const create = (seed, chart) => { const k0 = Math.max(0, Math.min(12, chart || 0)), riv = RIV.make(seed), s0 = +(process.env.RAFT_START || 18) + k0 * RIV.STAGE * SEG; return { seed, riv, s: s0, x: riv.center(s0), bites: 0, vs: 2, vx: 0, yaw: 0, om: 0, stage: k0 + 1, have: 0, need: UPG.quota(1, k0 + 1, 0), n: 0, stuck: 0, over: 0, duck: { x: 0, s: 0, a: 0, m: HIDE, t: 0, wait: 7 } }; };
const info = R => { const k = Math.floor(R.s / SEG / RIV.STAGE), gate = (k + 1) * RIV.STAGE * SEG; return { k, gate, a0: gate - 2 * SEG, inA: R.s > gate - 2 * SEG + 1, open: R.have >= R.need }; };
const water = (R, s, x) => { const h = R.riv.floor(s, x - R.riv.center(s)); return h !== null && h < -1; };

// P: игроки {s, out, ps, px, spin}. Возвращает события [{t:'pass'|'eat'|'over'|'run', ...}]
function step(R, P, dt, now) {
  const ev = [], alive = P.filter(p => !p.out), V = R.riv, M = R.M = mods(P);
  if (P.length && !alive.length) { if (!R.over) { R.over = now; ev.push({ t: 'over', g: R.stage - 1 }); } else if (now - R.over > 7) ev.push({ t: 'run' }); }
  let I = info(R);
  // число игроков изменилось
  if (alive.length !== R.n && alive.length) { const q = quota(alive.length, R.stage, M); if (!I.open || R.n === 0) { if (alive.length < R.n) R.need = Math.min(R.need, q); else if (!I.inA) R.need = q; } R.n = alive.length; }
  // течение
  const i = Math.floor(R.s / SEG), f = R.s - i * SEG, ty = V.type(i), c = V.center(R.s), dx = R.x - c, slope = (V.center(R.s + .5) - c) / .5, rapid = ty === 3 && f > 8 && f < 26;
  let fs = V.speed(R.s), fx = fs * slope;
  if (I.inA) {
    const a = R.s - I.a0;
    if (I.open) { fs = 1.8; const left = I.gate - R.s; fx = -dx * (left < 24 ? .55 : .12); if (left < 9 && Math.abs(dx) > 1.3) fs = .1; }
    else if (a < 7) { fs = 1.2; fx = 0; }
    else { fs = -dx * .05; fx = (a - 36) * .035; const m = Math.hypot(fs, fx); if (m > .55) { fs *= .55 / m; fx *= .55 / m; } }
  } else { // к выходу из зала струя сходится в проём
    const left = SEG - f; if (left < 15) { fx -= dx * (.18 + .6 * (1 - left / 15)); if (left < 6 && Math.abs(dx) > 1.3 && RIV.DIM[ty][0] > 3.5) fs = .25; }
    if (rapid) fx -= dx * 1.5;
  }
  if (!I.inA && !rapid) { fs *= 1 - .05 * M.anch; fx *= 1 - .05 * M.anch; }
  // вёсла
  let ps = 0, px = 0, spin = 0, n = 0;
  for (const p of alive) { if (now - (p.pt || 0) > .6) continue; const l = Math.hypot(p.ps, p.px); if (l > .1) { ps += p.ps / Math.max(1, l); px += p.px / Math.max(1, l); n++; } spin += p.spin || 0; }
  const l = Math.hypot(ps, px), pow = Math.min(2.9, 1.9 + .35 * (n - 1)) * (1 + .1 * M.oars) * (rapid ? .25 : 1); if (l > .05) { const k = pow * Math.min(1, l) / l; ps *= k; px *= k; }
  let ts = fs + ps, tx = fx + px; if (!I.inA) ts = Math.max(ts, .45);
  const g = Math.min(1, dt * (rapid ? 2 : 1.1)); R.vs += (ts - R.vs) * g; R.vx += (tx - R.vx) * g;
  R.s += R.vs * dt; R.x += R.vx * dt;
  // столкновения: стены, острова, колонны
  let hit = 0;
  for (let it = 0; it < 8; it++) { let bs = 0, bx = 0, k = 0;
    for (let j = 0; j < 20; j++) { const a = j * .31416, u = Math.cos(a), w = Math.sin(a); if (!water(R, R.s + u * RAD, R.x + w * RAD)) { bs += u; bx += w; k++; } }
    if (!k) break; const m = Math.hypot(bs, bx); if (m < .01) { R.x += (V.center(R.s) - R.x) * .2; break; }
    bs /= m; bx /= m; R.s -= bs * .06; R.x -= bx * .06; hit = Math.max(hit, R.vs * bs + R.vx * bx); const v = R.vs * bs + R.vx * bx; if (v > 0) { R.vs -= bs * v * 1.3; R.vx -= bx * v * 1.3; }
    if (bs > .8 && l < .05) R.x += Math.sign(V.center(R.s) - R.x || 1) * .05; }
  if (I.inA && !I.open) { if (R.s > I.gate - 2.9) { R.s = I.gate - 2.9; R.vs = Math.min(0, R.vs); } if (R.s > I.a0 + 4) R.deep = 1; if (R.deep && R.s < I.a0 + 3) { R.s = I.a0 + 3; R.vs = Math.max(0, R.vs); } }
  R.hit = hit;
  // страховка: если плот упёрся и не движется, а путь открыт, увести его к оси
  if (!I.inA || I.open) { R.ms = Math.max(R.ms || 0, R.s); if (R.s >= R.ms - .001 && R.s > (R.ls || 0) + .25) { R.ls = R.s; R.stuck = 0; } else R.stuck += dt; if (R.stuck > 5) { R.x += cl(V.center(R.s) - R.x, -.8, .8) * dt * 1.5; if (R.stuck > 12) R.s -= dt * .8; if (R.stuck > 15) R.stuck = 5; } } else R.stuck = 0;
  R.om += (Math.sin(R.s * .045) * .035 + (rapid ? .4 : 0) + cl(spin, -1, 1) * .8 - R.om) * Math.min(1, dt * 1.4); R.yaw = wrap(R.yaw + R.om * dt);
  // ворота пройдены
  I = info(R);
  if (I.k + 1 > R.stage) { const rest = Math.max(0, R.have - R.need); R.stage = I.k + 1; R.deep = 0; R.bites = 0; R.need = quota(alive.length, R.stage, M); R.have = Math.min(rest, Math.floor(R.need * (.5 + .25 * M.cage))); R.duck = { x: 0, s: 0, a: 0, m: HIDE, t: 0, wait: 7 + 5 * M.bell }; ev.push({ t: 'pass', g: R.stage - 1 }); }
  if (I.open) for (const p of P) if (p.out) { p.out = false; ev.push({ t: 'back', p }); }
  if (M.vest) for (const p of P) if (p.out && alive.length && (p.outT = (p.outT || 0) + dt) > [0, 40, 28, 18][M.vest]) { p.out = false; ev.push({ t: 'back', p }); }
  if (R.n && R.stage === 1 && R.duck.m === HIDE && !R.belled) { R.belled = 1; R.duck.wait = 7 + 5 * M.bell; }
  const e = duck(R, info(R), alive, dt); if (e) { if (e.p) { e.p.out = true; e.p.outT = 0; } ev.push(e); }
  return ev;
}
function duck(R, I, alive, dt) {
  const D = R.duck; D.t += dt;
  if (D.m === HIDE) { if (I.inA && !I.open && R.s > I.a0 + 5 && alive.length && (D.wait -= dt) < 0) { // всплывает как можно дальше от плота
      const c = R.riv.center(I.a0 + 36); let b = -1; for (const [a, x] of [[10, -15], [10, 16], [62, -15], [62, 16], [36, 0]]) { const d = Math.hypot(I.a0 + a - R.s, c + x - R.x); if (d > b) { b = d; D.s = I.a0 + a; D.x = c + x; } }
      D.a = Math.atan2(R.x - D.x, R.s - D.s); D.m = SWIM; D.t = 0; } return null; }
  if (D.m === SINK) { if (D.t > 2.5) { D.m = HIDE; D.wait = 13; } return null; }
  if (I.open || !alive.length) { D.m = SINK; D.t = 0; return null; }
  if (D.m === BITE) { if (D.t > 1.9) { D.m = SINK; D.t = 0; } return null; }
  if (D.stun > 0) { D.stun -= dt; return null; }
  let us = R.s - D.s, ux = R.x - D.x; const d = Math.hypot(us, ux); us /= d || 1; ux /= d || 1;
  if (d < 4.7 && D.t > 2) { D.m = BITE; D.t = 0; // ближайший к клюву
    if (R.bites < R.M.hull) { R.bites++; return { t: 'block', left: R.M.hull - R.bites }; }
    let best = null, bd = 1e9; for (const p of alive) { const q = p.s ? Math.hypot(R.s - p.s[2] - D.s, R.x + p.s[0] - D.x) : 9; if (q < bd) { bd = q; best = p; } } return { t: 'eat', p: best }; }
  // обход колонн
  let vs = us, vx = ux; const c = R.riv.center(I.a0 + 36), all = RIV.PILLARS[8].map(p => [I.a0 + 18 + p[1], c + p[0], p[2]]).concat(RIV.PILLARS[9].map(p => [I.a0 + 54 + p[1], c + p[0], p[2]]));
  for (const p of all) { const a = D.s - p[0], b = D.x - p[1], q = Math.hypot(a, b), k = cl((p[2] + 5.5 - q) / 3.2, 0, 1); if (k > 0) { const sd = Math.sign(us * b - ux * a) || 1; vs += (a / q * .7 - b / q * sd * -0 + (-ux) * sd * .9) * k; vx += (b / q * .7 + us * sd * .9) * k; } }
  const m = Math.hypot(vs, vx) || 1, sp = Math.min(1.5, 1.0 + .04 * (R.stage - 1)) * (1 - .08 * R.M.bread) * cl(D.t / 3, 0, 1); D.s += vs / m * sp * dt; D.x += vx / m * sp * dt;
  for (const p of all) { const a = D.s - p[0], b = D.x - p[1], q = Math.hypot(a, b), n = p[2] + 2.5; if (q < n) { D.s = p[0] + a / q * n; D.x = p[1] + b / q * n; } }
  D.s = cl(D.s, I.a0 + 3.8, I.gate - 4); D.x = cl(D.x, c - 19, c + 19);
  D.a += wrap(Math.atan2(vx, vs) - D.a) * Math.min(1, dt * 1.3); return null;
}
// граната рядом оглушает утку
const blast = (R, x, z) => { const D = R.duck; if (D.m === SWIM && Math.hypot(R.x + x - D.x, R.s - z - D.s) < 7) { D.stun = 4; return true; } return false; };
module.exports = { create, blast, step, info, quota, water };
