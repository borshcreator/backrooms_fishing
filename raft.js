// Плот: течение, вёсла, столкновения, квоты, ворота и Мать уточек. Считается на сервере.
'use strict';
const RIV = require('./river.js'), UPG = require('./upgrades.js'), ENC = require('./enc.js');
const SEG = RIV.SEG, RAD = 1.95, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = (x, a, b) => Math.min(b, Math.max(a, x));
// общие прокачки: по каждой берётся лучший уровень среди тех, кто на плоту
const mods = P => { const M = {}; for (const id of UPG.TEAM) { M[id] = 0; for (const p of P) M[id] = Math.max(M[id], (p.up && p.up[id]) || 0); } return M; };
const quota = (n, stage, M) => UPG.quota(n, stage, M ? M.brib : 0);
const HIDE = 0, SWIM = 1, BITE = 2, SINK = 3;
const create = (seed, chart) => { const k0 = Math.max(0, Math.min(12, chart || 0)), riv = RIV.make(seed), s0 = +(process.env.RAFT_START || 18) + k0 * RIV.STAGE * SEG; return { seed, riv, s: s0, x: riv.center(s0), bites: 0, vs: 2, vx: 0, yaw: 0, om: 0, stage: k0 + 1, have: 0, need: UPG.quota(1, k0 + 1, 0), n: 0, stuck: 0, over: 0, duck: { x: 0, s: 0, a: 0, m: HIDE, t: 0, wait: 7 } }; };
const info = R => { const k = Math.floor(R.s / SEG / RIV.STAGE), gate = (k + 1) * RIV.STAGE * SEG; return { k, gate, a0: gate - 2 * SEG, inA: R.s > gate - 2 * SEG + 1, open: R.have >= R.need }; };
const water = (R, s, x) => { const h = R.riv.at(s, x); return h !== null && h < -1; };

// P: игроки {s, out, ps, px, spin}. Возвращает события [{t:'pass'|'eat'|'over'|'run', ...}]
function step(R, P, dt, now) {
  const ev = [], alive = P.filter(p => !p.out), V = R.riv, M = R.M = mods(P);
  if (P.length && !alive.length) { if (!R.over) { R.over = now; ev.push({ t: 'over', g: R.stage - 1 }); } else if (now - R.over > 7) ev.push({ t: 'run' }); }
  let I = info(R);
  // число игроков изменилось
  if (alive.length !== R.n && alive.length) { const q = Math.max(1, Math.ceil(quota(alive.length, R.stage, M) * (R.permitOn ? .8 : 1))); if (!I.open || R.n === 0) { if (alive.length < R.n) R.need = Math.min(R.need, q); else if (!I.inA) R.need = q; } R.n = alive.length; }
  // течение
  const i = Math.floor(R.s / SEG), f = R.s - i * SEG, ty = V.type(i), c = V.center(R.s), dx = R.x - c, slope = (V.center(R.s + .5) - c) / .5, dr = V.drop(i), rapid = !!dr && f > dr[0] - 4 && f < dr[1] + 4;
  let fs = V.speed(R.s), fx = fs * slope;
  if (I.inA) {
    const a = R.s - I.a0;
    if (I.open) { fs = 1.8; const left = I.gate - R.s; fx = -dx * (left < 24 ? .55 : .12); if (left < 9 && Math.abs(dx) > 1.3) fs = .1; }
    else if (a < 7) { fs = 1.2; fx = 0; }
    else { fs = -dx * .05; fx = (a - 36) * .035; const m = Math.hypot(fs, fx); if (m > .55) { fs *= .55 / m; fx *= .55 / m; } }
  } else if (ty === 10) { // развилка: струя расходится к ближнему проёму
    const left = SEG - f, e = dx - RIV.FORK * (dx < 0 ? -1 : 1); if (left < 20) { fx -= e * (.12 + .7 * (1 - left / 20)); if (left < 6 && Math.abs(e) > 1.3) fs = .2; }
  } else { // к выходу из зала струя сходится в проём
    const left = SEG - f; if (left < 15) { fx -= dx * (.18 + .6 * (1 - left / 15)); if (left < 6 && Math.abs(dx) > 1.3 && RIV.DIM[ty][0] > 3.5) fs = .25; }
    if (rapid || ty === 11) fx -= dx * 1.5;
  }
  if (!I.inA && !rapid) { fs *= 1 - .05 * M.anch; fx *= 1 - .05 * M.anch; }
  // Shift: если квота собрана, течение ускоряется вчетверо
  R.boost = I.open && !R.boss && ty !== 7 && alive.some(p => p.boost && now - (p.pt || 0) < .6);
  if (R.boost) { const k = Math.min(4, 11 / Math.max(fs, .5)); fs *= k; fx *= k; }
  // водоворот тянет к себе и закручивает
  let W = null, wd = 99; if (!R.boost) for (const k of [i - 1, i, i + 1]) { const w = V.whirl(k); if (w && w.i !== R.whDone) { const d = Math.hypot(w.s - R.s, V.center(w.s) + w.x - R.x); if (d < wd) { wd = d; W = w; } } }
  if (R.anchor) W = null;
  let wspin = 0; if (W && wd < 7.5) { const a = (W.s - R.s) / wd, b = (V.center(W.s) + W.x - R.x) / wd, k = 2.5 * (1 - wd / 7.5) ** .6; fs = fs * (1 - .55 * (1 - wd / 7.5)) + a * k - b * k * .45; fx += b * k + a * k * .45; wspin = (1 - wd / 7.5) * 1.5;
    if (wd < 1.15) { const lost = Math.min(R.have, Math.ceil(R.have * .25)); R.have -= lost; R.whDone = W.i; R.vs = 5; R.om = 5; ev.push({ t: 'suck', lost }); W = null; } }
  if (W && wd < 12) { if (R.wi !== W.i) { R.wi = W.i; R.wt = 0; } if ((R.wt += dt) > 20) { R.whDone = W.i; R.wt = 0; ev.push({ t: 'wend' }); } } // водоворот выдыхается за 20 секунд
  // босс держит плот на месте
  const B = R.boss; if (B) fs *= .15;
  // вёсла
  let ps = 0, px = 0, spin = 0, n = 0;
  for (const p of alive) { if (now - (p.pt || 0) > .6) continue; const l = Math.hypot(p.ps, p.px); if (l > .1) { ps += p.ps / Math.max(1, l); px += p.px / Math.max(1, l); n++; } spin += p.spin || 0; }
  const l = Math.hypot(ps, px), pow = Math.min(2.9, 1.9 + .35 * (n - 1)) * (1 + .1 * M.oars) * (R.soda > 0 ? 1.5 : 1) * (rapid ? .25 : 1); if (l > .05) { const k = pow * Math.min(1, l) / l; ps *= k; px *= k; }
  // энкаунтер тормозит, сносит или держит плот
  const EF = R.boost ? null : ENC.flow(R); if (EF) { fs *= EF.k; fx += EF.fx; if (EF.hold) { fs = fx = 0; ps *= .1; px *= .1; } }
  let ts = fs + ps, tx = fx + px; if (!I.inA) ts = Math.max(ts, W && wd < 7.5 ? -1.5 : EF ? (EF.hold ? -.3 : EF.k < .7 ? -.9 : .2) : B ? .1 : .45);
  if (B) ts = Math.min(ts, .6);
  if (R.back > 0) { R.back -= dt; const e = V.center(R.s) - R.x; ts = 0; tx = cl(e * 2, -2.6, 2.6); R.vs *= .8; if (Math.abs(e) < 1) R.back = 0; } // заклинило: снять с мели к середине
  R.soda = Math.max(0, (R.soda || 0) - dt);
  const g = Math.min(1, dt * (rapid || R.boost ? 2.4 : 1.1)); R.vs += (ts - R.vs) * g; R.vx += (tx - R.vx) * g;
  // причал: плот сам швартуется, ждёт и отходит
  R.moor = 0;
  if (ty === 7 && R.docked !== i && f > 5) { const s0 = i * SEG + 18, x0 = c + 1.85; R.vs = cl((s0 - R.s) * .9, -1.5, 2.2); R.vx = cl((x0 - R.x) * .9, -1.2, 1.2);
    if (Math.abs(s0 - R.s) < .2 && Math.abs(x0 - R.x) < .2) { R.dockT = (R.dockT || 0) + dt; R.moor = Math.max(1, Math.ceil(60 - R.dockT)); const ashore = alive.some(p => p.s && p.s[12] & 4); if (R.dockT > 60 || (!ashore && ((R.dockT > 2.5 && l > .3) || R.dockT > 25))) { R.docked = i; R.dockT = 0; R.moor = 0; } } }
  R.s += R.vs * dt; R.x += R.vx * dt;
  if (EF && EF.stop && R.s > EF.stop) { R.s = EF.stop; R.vs = Math.min(0, R.vs); }
  { const j = Math.floor(R.s / SEG), c0 = Math.floor(j / RIV.STAGE); if (V.type(j) === 11 && !V.has(c0)) { V.choose(c0, R.x < V.knot(j) ? -1 : 1); R.pick = [c0, V.has(c0) && R.x < V.knot(j) ? -1 : 1]; ev.push({ t: 'way', k: V.kind(c0) }); } }
  // столкновения: стены, острова, колонны
  let hit = 0;
  for (let it = 0; it < (R.back > 0 ? 0 : 14); it++) { let bs = 0, bx = 0, k = 0;
    for (let j = 0; j < 20; j++) { const a = j * .31416, u = Math.cos(a), w = Math.sin(a); if (!water(R, R.s + u * RAD, R.x + w * RAD)) { bs += u; bx += w; k++; } }
    if (!k) break; const m = Math.hypot(bs, bx); if (m < .01) { R.x += (V.center(R.s) - R.x) * .2; break; }
    bs /= m; bx /= m; R.s -= bs * .06; R.x -= bx * .06; hit = Math.max(hit, R.vs * bs + R.vx * bx); const v = R.vs * bs + R.vx * bx; if (v > 0) { R.vs -= bs * v * 1.3; R.vx -= bx * v * 1.3; }
    if (bs > .8 && l < .05) R.x += Math.sign(V.center(R.s) - R.x || 1) * .05; }
  if (I.inA && !I.open) { if (R.s > I.gate - 2.9) { R.s = I.gate - 2.9; R.vs = Math.min(0, R.vs); } if (R.s > I.a0 + 4) R.deep = 1; if (R.deep && R.s < I.a0 + 3) { R.s = I.a0 + 3; R.vs = Math.max(0, R.vs); } }
  R.hit = hit;
  // страховка: если плот упёрся и не движется, а путь открыт, увести его к оси
  if (R.moor || B || (EF && (EF.hold || EF.stop || EF.k < .7)) || (ty === 7 && R.docked !== i)) R.stuck = 0; else if (!I.inA || I.open) { if (!(R.s <= R.ms + .25)) { R.ms = R.s; R.stuck = 0; } else if (!(W && wd < 7.5) && ps > -.4) { R.stuck += l < .05 ? dt : dt * .4; if (R.stuck > 6) { R.stuck = 0; R.back = 6; } } } else R.stuck = 0;
  R.om += (Math.sin(R.s * .045) * .035 + (rapid ? .4 : 0) + (R.moor ? 0 : cl(spin, -1, 1) * .8) + wspin - R.om) * Math.min(1, dt * 1.4); R.yaw = wrap(R.yaw + R.om * dt);
  // босс на каждом третьем этапе
  if (!R.boss && R.stage % 3 === 0 && R.bossAt !== R.stage && i % RIV.STAGE === 11 && f > 3 && alive.length) { R.bossAt = R.stage; const max = 6 * 1.25 ** Math.min(6, (R.stage - 3) / 3) * alive.length ** .9; R.boss = { hp: max, max, t: 90, k: (R.stage / 3 - 1) % 3, x: R.x, s: R.s + 9, a: 0 }; ev.push({ t: 'boss', k: R.boss.k }); }
  if (R.boss) { const b = R.boss, w = V.type(i) === 8 ? 3 : Math.min(4.2, RIV.DIM[V.type(i)][0] - 1.8), near = f > 22 ? 1.4 : w, q = 90 - b.t; b.t -= dt; const X = V.center(R.s + 6.5) + Math.sin(q * .55) * near, S = R.s + 6.6 + Math.sin(q * .37) * .7; b.a = Math.atan2(X - b.x, S - b.s + .4 * Math.sin(q * .9)); b.x = X; b.s = S;
    if (b.hp <= 0) { R.have += Math.max(2, Math.ceil(R.need * .4)); ev.push({ t: 'bwin', k: b.k }); R.boss = null; } else if (b.t < 0) { ev.push({ t: 'bgone', k: b.k }); R.boss = null; } }
  for (const e of ENC.step(R, alive, dt, now, l > .3, info(R))) ev.push(e);
  // ворота пройдены
  I = info(R);
  if (I.k + 1 > R.stage) { const rest = Math.max(0, R.have - R.need); R.stage = I.k + 1; R.deep = 0; R.bites = 0; R.patch = 0; R.anchor = 0; R.boss = null; R.enc = null; R.need = Math.max(1, Math.ceil(quota(alive.length, R.stage, M) * (R.permit ? .8 : 1))); R.permitOn = R.permit; R.permit = 0; R.have = Math.min(rest, Math.floor(R.need * (.5 + .25 * M.cage))); R.duck = { x: 0, s: 0, a: 0, m: HIDE, t: 0, wait: 7 + 5 * M.bell }; ev.push({ t: 'pass', g: R.stage - 1 }); }
  if (I.open) for (const p of P) if (p.out) { p.out = false; ev.push({ t: 'back', p }); }
  if (M.vest) for (const p of P) if (p.out && alive.length && (p.outT = (p.outT || 0) + dt) > [0, 40, 28, 18][M.vest]) { p.out = false; ev.push({ t: 'back', p }); }
  if (R.n && R.stage === 1 && R.duck.m === HIDE && !R.belled) { R.belled = 1; R.duck.wait = 7 + 5 * M.bell; }
  const e = duck(R, info(R), alive, dt); if (e) { if (e.p) { e.p.out = true; e.p.outT = 0; } ev.push(e); }
  return ev;
}
function duck(R, I, alive, dt) {
  const D = R.duck; D.t += dt; if (R.bread > 0 && I.inA && !I.open) R.bread -= dt;
  if (D.m === HIDE) { if (I.inA && !I.open && R.s > I.a0 + 5 && alive.length && (D.wait -= dt * (R.bread > 0 ? 0 : 1)) < 0) { // всплывает как можно дальше от плота
      const c = R.riv.center(I.a0 + 36); let b = -1; for (const [a, x] of [[10, -15], [10, 16], [62, -15], [62, 16], [36, 0]]) { const d = Math.hypot(I.a0 + a - R.s, c + x - R.x); if (d > b) { b = d; D.s = I.a0 + a; D.x = c + x; } }
      D.a = Math.atan2(R.x - D.x, R.s - D.s); D.m = SWIM; D.t = 0; } return null; }
  if (D.m === SINK) { if (D.t > 2.5) { D.m = HIDE; D.wait = 13; } return null; }
  if (I.open || !alive.length) { D.m = SINK; D.t = 0; return null; }
  if (D.m === BITE) { if (D.t > 1.9) { D.m = SINK; D.t = 0; } return null; }
  if (D.stun > 0) { D.stun -= dt; return null; }
  let us = R.s - D.s, ux = R.x - D.x; const d = Math.hypot(us, ux); us /= d || 1; ux /= d || 1;
  if (d < 4.7 && D.t > 2) { D.m = BITE; D.t = 0; // ближайший к клюву
    if (R.bites < R.M.hull + (R.patch || 0)) { R.bites++; return { t: 'block', left: R.M.hull + (R.patch || 0) - R.bites }; }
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
const blast = (R, x, z) => { const D = R.duck; if (D.m === SWIM && Math.hypot(R.x + x - D.x, R.s - z - D.s) < 7) { D.stun = 4; return 'stun'; }
  if (R.boss && Math.hypot(R.x + x - R.boss.x, R.s - z - R.boss.s) < 5) { R.boss.hp -= .35; return 'bhit'; }
  for (let k = -1; k < 2; k++) { const w = R.riv.whirl(Math.floor(R.s / SEG) + k); if (w && w.i !== R.whDone && Math.hypot(R.x + x - R.riv.center(w.s) - w.x, R.s - z - w.s) < 4) { R.whDone = w.i; return 'plug'; } } return ''; };
// товары торговца, которые действуют на весь плот
const goods = (R, k) => { if (!R.moor) return false;
  if (k === 'crate') R.have += Math.max(1, Math.ceil(R.need * .2)); else if (k === 'bread') R.bread = (R.bread || 0) + 40; else if (k === 'patch') R.patch = (R.patch || 0) + 1; else if (k === 'soda') R.soda = (R.soda || 0) + 180; else if (k === 'anchor') R.anchor = 1; else if (k === 'permit') R.permit = 1; else return false; return true; };
module.exports = { create, blast, goods, step, info, quota, water };
