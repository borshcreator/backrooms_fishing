// Энкаунтеры: враги и препятствия на реке. Логика идёт на сервере, браузер берёт отсюда названия и подсказки.
// E.u — части: {x, s, a, st, hp}; x и s абсолютные, a — куда смотрит (0 вдоль реки), st — состояние для отрисовки
(function (root) {
  'use strict';
  const T = Math, cl = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // n имя, t что делать, dur длительность, w нужная полуширина воды, from с какого этапа, slow множитель течения, hit: 1 удар E, 2 удочка
  const D = [
    { id: 'pike', n: 'Щука-таран', t: 'Встала к вам носом: гребите в сторону. Поплавком её можно прогнать.', dur: 26, w: 4.4, from: 2, slow: .45, hit: 3 },
    { id: 'jelly', n: 'Плесневые медузы', t: 'Не задевайте их плотом: бьют током. Можно сбивать поплавком.', dur: 40, w: 4.4, from: 1, slow: .8, hit: 3 },
    { id: 'tent', n: 'Щупальце из слива', t: 'Держит плот. Бейте его все вместе.', dur: 20, w: 3.7, from: 2, slow: 0, hit: 3 },
    { id: 'gull', n: 'Чайка-воровка', t: 'Утащит рыбу. Сбейте её поплавком или ударом.', dur: 22, w: 3.7, from: 1, slow: .6, hit: 3 },
    { id: 'croc', n: 'Надувной крокодил', t: 'Догоняет и кусает. Гребите прочь или проткните крючком.', dur: 28, w: 3.7, from: 1, slow: .6, hit: 3 },
    { id: 'smile', n: 'Улыбка', t: 'Включите фонарь и светите ей в лицо.', dur: 30, w: 3.7, from: 2, slow: .5, hit: 0 },
    { id: 'mine', n: 'Плавучие мины', t: 'Обходите или подрывайте поплавком издалека.', dur: 40, w: 4.4, from: 2, slow: .8, hit: 2 },
    { id: 'junk', n: 'Завал из шезлонгов', t: 'Проход закрыт. Разбейте завал, под ним рыба.', dur: 30, w: 3.7, from: 1, slow: 1, hit: 3 },
    { id: 'robot', n: 'Робот-чистильщик', t: 'Режет лески и крутит плот. Выключите его ударами.', dur: 28, w: 4.4, from: 1, slow: .4, hit: 3 },
    { id: 'net', n: 'Канат с поплавками', t: 'Натянут поперёк. Перережьте его.', dur: 24, w: 3.7, from: 1, slow: 1, hit: 1 },
    { id: 'geys', n: 'Паровые гейзеры', t: 'Вода закипает перед ударом. Проходите между выбросами.', dur: 45, w: 4.4, from: 2, slow: .75, hit: 0 },
    { id: 'gas', n: 'Хлорное облако', t: 'Крутите плот, чтобы его развеять, или гребите прочь.', dur: 24, w: 3.7, from: 1, slow: .5, hit: 0 },
    { id: 'pira', n: 'Стая пираний', t: 'Гребите не останавливаясь: стоячий плот они обгладывают.', dur: 18, w: 3.7, from: 1, slow: .4, hit: 1 },
    { id: 'siren', n: 'Сирена', t: 'Не смотрите на неё. Отвернитесь, пока не допоёт.', dur: 20, w: 3.7, from: 3, slow: .35, hit: 2 },
    { id: 'mann', n: 'Манекен', t: 'Не сводите с него глаз. Он идёт, пока никто не смотрит.', dur: 22, w: 3.7, from: 3, slow: .3, hit: 0 },
    { id: 'wind', n: 'Вентиляция', t: 'Сносит к стене. Гребите против ветра.', dur: 17, w: 4.4, from: 1, slow: .5, hit: 0 },
    { id: 'tile', n: 'Падает потолок', t: 'Тень на воде показывает, куда упадёт плитка. Уводите плот.', dur: 17, w: 4.4, from: 2, slow: .5, hit: 0 },
    { id: 'insp', n: 'Контролёр', t: 'Требует билет.', dur: 16, w: 3.7, from: 2, slow: 0, hit: 3 },
    { id: 'eel', n: 'Электрический угорь', t: 'Светится: сматывайте удочку. Погас: бейте.', dur: 26, w: 3.7, from: 2, slow: .4, hit: 3 },
    { id: 'leech', n: 'Пиявки', t: 'Присосались к бортам и сосут рыбу. Сбейте всех.', dur: 26, w: 3.7, from: 1, slow: .7, hit: 1 }];
  const REACH = 4.4, by = {}; D.forEach((d, i) => { d.k = i; by[d.id] = i; });
  const api = { D, by, REACH };
  if (typeof module === 'undefined' || !module.exports) { root.Enc = api; return; }

  const RIV = require('./river.js'), SEG = RIV.SEG, rnd = (a, b) => a + T.random() * (b - a), sg = () => T.random() < .5 ? -1 : 1;
  const half = (R, s) => T.min(5.2, RIV.DIM[R.riv.type(T.floor(s / SEG))][0]); // полуширина свободной воды (без островов)
  const inX = (R, s, x, m = .8) => { const c = R.riv.center(s), w = half(R, s) - m; return cl(x, c - w, c + w); };
  const need = R => T.max(1, R.need || 1);
  // потеря рыбы: собранную квоту не отнимаем, только запас сверх неё
  const lose = (R, f) => { const floor = R.have >= R.need ? R.need : 0, E = R.enc, room = T.max(1, T.ceil(need(R) * .25)) - (E ? E.lost || 0 : 0), l = T.max(0, T.min(R.have - floor, room, T.max(1, T.ceil(need(R) * f)))); R.have -= l; if (E) E.lost = (E.lost || 0) + l; return l; };
  const gain = (R, f) => { const g = T.max(1, T.ceil(need(R) * f)); R.have += g; return g; };
  const okSeg = i => i > 2 && [0, 2, 3, 5, 9, 10, 11].includes(RIV.mod ? RIV.mod(i, RIV.STAGE) : ((i % RIV.STAGE) + RIV.STAGE) % RIV.STAGE);
  const fits = (R, i) => { const V = R.riv, t = V.type(i), m = V.mod(i, RIV.STAGE); return okSeg(i) && ![2, 3, 7, 8, 9, 10, 11, 12].includes(t) && !V.whirl(i) && !(R.stage % 3 === 0 && (m === 10 || m === 11)); };
  const budget = st => st < 2 ? 1 : st < 3 ? 2 : st < 5 ? 3 : 4;
  const force = process.env.ENC_ONLY;

  function choose(R, i) { const w = RIV.DIM[R.riv.type(i)][0]; if (!R.bag || !R.bag.length) { R.bag = D.map(d => d.k); for (let a = 19; a > 0; a--) { const b = T.floor(T.random() * (a + 1));[R.bag[a], R.bag[b]] = [R.bag[b], R.bag[a]]; } }
    const j = R.bag.findIndex(k => D[k].w <= w && D[k].from <= R.stage); if (j < 0) { const L = D.filter(d => d.w <= w && d.from <= R.stage); return L[T.floor(T.random() * L.length)].k; } return R.bag.splice(j, 1)[0]; }

  function start(R, k, n) {
    const V = R.riv, s = R.s, sc = T.min(1.8, 1 + .06 * (R.stage - 1)), E = R.enc = { id: R.encN = (R.encN || 0) + 1, k, t: 0, dur: D[k].dur, ph: 0, v: 0, u: [], sc, n, hits: 0, q: 0 }, c = V.center(s), U = (x, s, a = 0, hp = 1, st = 0) => { const u = { n: E.n = (E.n || 0) + 1, x, s, a, hp, max: hp, st, q: 0 }; E.u.push(u); return u; };
    const end = (T.floor(s / SEG) + 1) * SEG - 4, L = T.max(12, end - s - 8), hpN = h => T.ceil(h * n ** .7);
    switch (D[k].id) {
      case 'pike': U(c + 3, s + 9, 3, hpN(4)); break;
      case 'jelly': for (let i = 0; i < 7; i++) { const S = s + 9 + i / 6 * (L - 4), w = half(R, S) - .7; U(V.center(S) + [-.8, .75, .1, -.45, .9, -.95, .45][i] * w, S, rnd(0, 6)); } break;
      case 'tent': U(R.x + sg() * 2.7, s + .6, 0, hpN(10)); break;
      case 'gull': U(c + sg() * 5, s + 14, 3, 1); break;
      case 'croc': U(inX(R, s - 9, c + rnd(-2, 2)), s - 9, 0, hpN(5)); break;
      case 'smile': { const a = rnd(-1, 1); U(R.x + T.sin(a) * 11, s + T.cos(a) * 11, a + 3.14, 3); break; }
      case 'mine': for (let i = 0; i < 6; i++) { const S = s + 10 + i / 5 * (L - 6), w = half(R, S) - .8; U(V.center(S) + [.7, -.7, 0, .95, -.95, .3][i] * w, S, rnd(0, 6)); } break;
      case 'junk': { const S = s + 13, w = half(R, S); E.stop = S; for (let i = 0; i < 3; i++)U(V.center(S) + (i - 1) * w * .66, S + rnd(-.3, .3), rnd(-.4, .4), 2 + (n > 2 ? 1 : 0)); break; }
      case 'robot': U(c - 3, s + 9, 1.57, hpN(5)); break;
      case 'net': E.stop = s + 12; U(V.center(s + 12), s + 12, 0, hpN(8)); break;
      case 'geys': for (let i = 0; i < 5; i++) { const S = s + 9 + i / 4 * (L - 5); U(V.center(S) + [-.5, .5, 0, -.6, .55][i] * (half(R, S) - 1), S, i * 1.3); } break;
      case 'gas': U(R.x, s + 10, 0, 1); break;
      case 'pira': for (let i = 0; i < 7; i++)U(R.x + T.cos(i) * 7, s + 6 + T.sin(i) * 3, i * .9); break;
      case 'siren': U(inX(R, s + 11, c + sg() * 3.4), s + 11, 3.14, hpN(4)); break;
      case 'mann': U(inX(R, s + 13, c), s + 13, 3.14); break;
      case 'wind': E.side = sg(); U(c + E.side * (half(R, s + 8) + .2), s + 8, 0); break;
      case 'tile': break;
      case 'insp': U(inX(R, s + 7, c + 2.6), s + 7, 3.14, 4); E.cost = T.max(1, T.ceil(need(R) * .1)); break;
      case 'eel': U(R.x + 4, s, 0, hpN(6)); break;
      case 'leech': for (let i = 0; i < 6; i++)U(0, 0, i * 1.047 + rnd(-.2, .2), 1); break;
    }
    return { t: 'en', k, a: 'start', c: E.cost };
  }
  // смотрит ли игрок в точку; f — нужен ли включённый фонарь
  const looks = (R, p, x, s, cos, lit) => { const q = p.s; if (!q || lit && !(q[12] & 1)) return false; const dx = x - R.x - q[0], ds = s - R.s + q[2], d = T.hypot(dx, ds) || 1; return (T.sin(q[3]) * dx + T.cos(q[3]) * ds) / d > cos; };
  const dist = (R, u) => T.hypot(u.x - R.x, u.s - R.s);
  const shove = (R, u, v) => { const d = dist(R, u) || 1; R.vs -= (u.s - R.s) / d * v; R.vx -= (u.x - R.x) / d * v; };
  const move = (u, x, s, v, dt) => { const dx = x - u.x, ds = s - u.s, d = T.hypot(dx, ds); if (d > .05) { const k = T.min(1, v * dt / d); u.x += dx * k; u.s += ds * k; u.a += wrap(T.atan2(dx, ds) - u.a) * T.min(1, dt * 5); } return d; };

  // влияние на течение: k — множитель, fx — боковой снос, hold — плот держат
  function flow(R) { const E = R.enc; if (!E) return null; const d = D[E.k]; let k = d.slow, fx = 0; if (d.id === 'leech') k = 1 - .11 * E.u.length; if (d.id === 'wind') fx = E.gust ? E.side * 2.5 * E.sc ** .5 : 0; if (d.id === 'insp' && E.ph !== 1) k = .6; return { k, fx, hold: d.id === 'tent' || d.id === 'insp' && E.ph === 1, stop: E.stop && E.stop > R.s - 1 ? E.stop - 2.5 : 0 }; }

  // удар: c=0 рукой (E), 1 поплавком, 2 гранатой
  function strike(R, p, i, c, now) {
    const E = R.enc; if (!E) return null; const d = D[E.k], u = E.u.find(q => q.n === i); if (!u || u.hp <= 0) return null;
    if (c < 2) { if (!(d.hit & (c ? 2 : 1)) && !(d.id === 'insp' && !c)) return null; if (now - (p.lastX || 0) < (c ? .5 : .22)) return null; p.lastX = now; const X = p.s ? p.s[0] : 0, Z = p.s ? p.s[2] : 0, q = T.hypot(u.x - R.x - X, u.s - R.s + Z); if (!c && d.id !== 'leech' && d.id !== 'net' && q > REACH + .8) return null; if (c && q > 24) return null; }
    if (d.id === 'insp' && !c) { if (E.ph !== 1) return null; const paid = T.min(R.have, E.cost); R.have -= paid; R.encFree = R.stage; R.enc = null; return { t: 'en', k: E.k, a: 'paid', lost: paid }; }
    if (d.id === 'eel' && E.ph === 2 && !c) { return { t: 'en', k: E.k, a: 'zap', id: p.id, lost: lose(R, .04) }; }
    if (d.id === 'mine') { if (dist(R, u) < 3.4) { u.boom = 1; } u.hp = 0; E.hits += u.boom ? 1 : 0; const l = u.boom ? lose(R, .1) : 0; if (u.boom) shove(R, u, 3); return { t: 'en', k: E.k, a: u.boom ? 'boom' : 'pop', x: u.x, s: u.s, lost: l }; }
    u.hp -= c === 2 ? 5 : c ? 2 : 1; u.hurt = 1; E.v = E.u.length === 1 ? 1 - T.max(0, u.hp) / u.max : E.v;
    if (u.hp > 0) return { t: 'en', k: E.k, a: 'dmg', i };
    if (d.id === 'net' || d.id === 'junk') { if (d.id === 'net') E.stop = 0; }
    return { t: 'en', k: E.k, a: 'kill', i, x: u.x, s: u.s };
  }

  function step(R, alive, dt, now, act, I) {
    const ev = [], V = R.riv, i = T.floor(R.s / SEG), f = R.s - i * SEG, m = V.mod(i, RIV.STAGE);
    if (R.encOff) return ev;
    let E = R.enc;
    if (!E) {
      if (R.encSt !== R.stage) { R.encSt = R.stage; R.encDone = 0; }
      const call = R.encCall; // вызвали клавишей
      if (alive.length && !R.boss && !R.moor && !R.boost && f > 1.5 && f < (call !== undefined ? 24 : 14) && (call !== undefined || R.encSeg !== i)) {
        const t = V.type(i), good = ![2, 3, 7, 8, 9, 10, 11, 12].includes(t); let go = false, k;
        if (call !== undefined) { if (good && RIV.DIM[t][0] >= D[call].w) { go = true; k = call; } }
        else if (force) { R.encSeg = i; if (good && RIV.DIM[t][0] >= D[by[force]].w) { go = true; k = by[force]; } }
        else if (R.encFree !== R.stage && fits(R, i)) { let left = 0; for (let j = i; j < (T.floor(i / RIV.STAGE) + 1) * RIV.STAGE - 2; j++)if (fits(R, j)) left++; R.encSeg = i; go = T.random() < (budget(R.stage) - (R.encDone || 0)) / T.max(1, left); if (go) k = choose(R, i); }
        else R.encSeg = i;
        if (go) { R.encCall = undefined; R.encSeg = i; if (call === undefined) R.encDone++; ev.push(start(R, k, alive.length)); }
      }
      return ev;
    }
    const d = D[E.k], say = (a, o) => ev.push({ t: 'en', k: E.k, a, ...o }), over = (a, o) => { say(a, o); R.enc = null; }, hurt = (a, fr, o) => { E.hits++; say(a, { lost: lose(R, fr), ...o }); };
    E.t += dt; const u = E.u[0], left = E.dur - E.t, away = [2, 3, 7, 8, 10, 11, 12].includes(V.type(i)) || I.inA;
    if (!alive.length || R.boss) { R.enc = null; return ev; }
    if (R.boost) { over('fled'); return ev; }
    // общий исход: всех перебили, время вышло, уплыли из зала
    const win = fr => over('win', { got: gain(R, fr) }), safe = () => E.hits ? over('end') : over('dodge', { got: gain(R, .05) });
    if (away || R.moor) { safe(); return ev; }
    switch (d.id) {
      case 'pike': { if (u.hp <= 0) { win(.12); break; } E.q += dt; const c = V.center(u.s);
        if (E.ph === 0) { const a = E.t * 1.1; u.st = 0; move(u, c + T.sin(a * 1.7) * (half(R, u.s) - 1), R.s + 8.5 + T.cos(a) * 1.5, 4.5, dt); if (E.q > 3.2 / E.sc) { E.ph = 1; E.q = 0; say('warn'); } }
        else if (E.ph === 1) { u.st = 1; const x = R.x + R.vx * .5, s = R.s + R.vs * .5; u.a += wrap(T.atan2(x - u.x, s - u.s) - u.a) * T.min(1, dt * 6); if (E.q > 1.25) { E.ph = 2; E.q = 0; const l = T.hypot(x - u.x, s - u.s) || 1; E.d = [(x - u.x) / l, (s - u.s) / l]; } }
        else { u.st = 2; const sp = 9.5; u.x += E.d[0] * sp * dt; u.s += E.d[1] * sp * dt; u.a = T.atan2(E.d[0], E.d[1]); if (dist(R, u) < 2.15 && !E.bit) { E.bit = 1; shove(R, u, 3.5); R.om += 1.5; hurt('ram', .1); } if (E.q > 1.7) { E.ph = 0; E.q = 0; E.bit = 0; E.c = (E.c || 0) + 1; u.x = inX(R, u.s, u.x); if (E.c >= 3) safe(); } } break; }
      case 'jelly': case 'mine': { let ahead = false; for (const q of E.u) { if (q.hp <= 0) continue; if (d.id === 'jelly') { q.x = inX(R, q.s, q.x + T.sin(now * .7 + q.a) * .45 * dt, .6); q.s += T.cos(now * .5 + q.a) * .3 * dt; } if (q.s > R.s - 3) ahead = true; if (dist(R, q) < (d.id === 'jelly' ? 2.35 : 2.45)) { q.hp = 0; if (d.id === 'mine') shove(R, q, 3.2); hurt(d.id === 'jelly' ? 'zap' : 'boom', d.id === 'jelly' ? .05 : .1, { x: q.x, s: q.s }); } }
        E.u = E.u.filter(q => q.hp > 0); if (!E.u.length || !ahead || left < 0) safe(); break; }
      case 'tent': { if (u.hp <= 0) { win(.12); break; } const a = T.atan2(u.x - R.x, u.s - R.s); u.x = R.x + T.sin(a) * 2.7; u.s = R.s + T.cos(a) * 2.7; u.a = a + 3.14; u.st = left < 5 ? 1 : 0; if (left < 0) { hurt('drag', .18); over('end'); } break; }
      case 'gull': { if (u.hp <= 0) { const g = (E.bag || 0) + gain(R, .05); R.have += E.bag || 0; over('win', { got: g }); break; } E.q += dt;
        if (E.ph === 0) { u.st = 0; if (move(u, R.x, R.s, 4.2 * E.sc ** .5, dt) < 1) { E.ph = 1; E.q = 0; E.bag = lose(R, .15); E.hits++; say('steal', { lost: E.bag }); } }
        else { u.st = 1; const a = E.t * .8; move(u, R.x + T.sin(a) * 5.5, R.s + 2 + T.cos(a) * 5, 5, dt); if (E.q > 11) { over('gone', { lost: E.bag }); } } break; }
      case 'croc': { if (u.hp <= 0) { win(.1); break; } E.q += dt; const q = dist(R, u); if (q > 2.5) move(u, inX(R, u.s, R.x), R.s, 1.75 * E.sc ** .5, dt); else u.a += wrap(T.atan2(R.x - u.x, R.s - u.s) - u.a) * dt * 4; u.st = q < 2.9 ? 1 : 0; if (q < 2.9 && E.q > 3.6) { E.q = 0; hurt('bite', .07); } if (left < 0 || away) safe(); break; }
      case 'smile': { const q = dist(R, u), lit = alive.some(p => looks(R, p, u.x, u.s, .93, 1)); u.st = lit ? 1 : 0; if (lit) { E.v += dt / 1.7 / u.max; u.x += (u.x - R.x) / q * dt * 1.2; u.s += (u.s - R.s) / q * dt * 1.2; } else move(u, R.x, R.s, 1.7 * E.sc ** .6, dt); u.a = T.atan2(R.x - u.x, R.s - u.s);
        if (E.v >= (E.c || 0) / 3 + 1 / 3 && E.v < 1) { E.c = (E.c || 0) + 1; const a = rnd(0, 6.28); u.x = R.x + T.sin(a) * 9.5; u.s = R.s + T.cos(a) * 9.5; say('blink'); } if (E.v >= 1) { win(.12); break; }
        if (q < 2.4) { hurt('bite', .12); const a = rnd(0, 6.28); u.x = R.x + T.sin(a) * 11; u.s = R.s + T.cos(a) * 11; } if (left < 0) safe(); break; }
      case 'junk': { E.u.forEach(q => { if (q.hp <= 0 && !q.done) { q.done = 1; say('fish', { got: gain(R, .05) }); } }); const free = E.u.filter(q => q.hp > 0); E.v = 1 - free.length / 3; if (free.length < 2) E.stop = 0; if (!free.length || left < 0 || R.s > E.u[0].s + 3) { E.stop = 0; over(free.length < 3 ? 'open' : 'end'); } break; }
      case 'net': { u.x = inX(R, u.s, R.x, 0); u.st = R.s > E.stop - 4 ? 1 : 0; if (u.hp <= 0) win(.06); else if (left < 0) { hurt('snap', .05); over('end'); } break; }
      case 'robot': { if (u.hp <= 0) { win(.18); break; } E.q -= dt; const c = V.center(R.s), w = half(R, R.s) - .9; E.dir = E.dir || 1; if (E.q <= 0) { u.st = 0; u.x += E.dir * 2.6 * E.sc ** .5 * dt; if ((u.x - c) * E.dir > w) E.dir *= -1; u.s += cl(R.s + .8 - u.s, -1.1, 1.1) * dt; u.a = E.dir * 1.57; } if (dist(R, u) < 2.6 && E.q <= 0) { E.q = 2.6; u.st = 1; R.om += 2.4 * E.dir; shove(R, u, 1.8); u.s = R.s + 5.5; E.dir *= -1; hurt('cut', .04); } if (left < 0 || away) safe(); break; }
      case 'geys': { let ahead = false; for (const q of E.u) { if (q.hp <= 0) { q.st = 3; continue; } const z = (E.t + q.a) % 4.2; q.st = z > 3.3 ? 2 : z > 2.2 ? 1 : 0; if (q.s > R.s - 3) ahead = true; if (q.st === 2 && dist(R, q) < 2.25 && now - (q.last || 0) > 2) { q.last = now; shove(R, q, 2.4); hurt('steam', .06); } } if (!ahead || left < 0) safe(); break; }
      case 'gas': { const q = dist(R, u); move(u, R.x, R.s, q > 6 ? 1.6 : .75, dt); if (T.abs(R.om) > .35) E.v += dt * T.min(1.4, T.abs(R.om)) / 6; E.in = q < 4.6 ? (E.in || 0) + dt : T.max(0, (E.in || 0) - dt); u.st = 1 - E.v; if (E.in > 4) { E.in = 0; hurt('cough', .05); } if (E.v >= 1) win(.06); else if (left < 0) safe(); break; }
      case 'pira': { E.still = act ? T.max(0, (E.still || 0) - dt * 2) : (E.still || 0) + dt; E.u = E.u.filter(q => q.hp > 0); E.u.forEach((q, j) => { const a = now * (1.1 + j * .07) + j * .9, r = E.still > .6 ? 2.2 : 4.2; q.st = E.still > .6 ? 1 : 0; move(q, R.x + T.sin(a) * r, R.s + T.cos(a) * r, 5, dt); }); if (E.still > 2.2 && E.u.length) { E.still = .8; hurt('bite', .05); } if (!E.u.length) win(.1); else if (left < 0) safe(); break; }
      case 'siren': { if (u.hp <= 0) { win(.12); break; } u.s = T.max(u.s, R.s + 7.5); u.x = inX(R, u.s, u.x); u.a = T.atan2(R.x - u.x, R.s - u.s); const L = alive.filter(p => looks(R, p, u.x, u.s, .8)); E.look = L.map(p => p.id); E.v = cl(E.v + (L.length ? dt / 4.5 * T.min(1.5, L.length / alive.length + .4) : -dt / 9), 0, 1); u.st = L.length ? 1 : 0; if (E.v >= 1) { E.v = .2; hurt('charm', .14); } if (left < 0) safe(); break; }
      case 'mann': { const w = alive.some(p => looks(R, p, u.x, u.s, .74)); u.st = w ? 0 : 1; if (!w) { move(u, R.x, R.s, 2.7 * E.sc ** .5, dt); u.a = T.atan2(R.x - u.x, R.s - u.s); } if (!w && dist(R, u) < 2.3) { hurt('grab', .16); over('end'); } else if (left < 0) safe(); break; }
      case 'wind': { const z = E.t % 5.2; E.gust = z > 1.6 && E.t < 15.6; if (E.gust && !E.was) say('gust'); E.was = E.gust; u.st = E.gust ? 1 : 0; const c = V.center(R.s); u.s = cl(R.s + 5, i * SEG + 4, i * SEG + 32); u.x = V.center(u.s) - E.side * (RIV.DIM[V.type(i)][2] - .7); E.q -= dt; if (E.gust && (R.x - c) * E.side > half(R, R.s) - 2.25 && E.q <= 0) { E.q = 3; hurt('wall', .06); } if (left < 0 || away) safe(); break; }
      case 'tile': { E.q -= dt; if (E.q <= 0 && E.t < 14.5) { E.q = 1.7 / E.sc ** .5; E.u.push({ n: E.n = (E.n || 0) + 1, x: inX(R, R.s, R.x + R.vx * .4 + rnd(-1.5, 1.5), .5), s: R.s + R.vs * 1.2 + rnd(-1.3, 1.3), a: rnd(0, 6), hp: 1, st: 0, q: 0 }); } for (const q of E.u) { q.q += dt; q.st = T.min(1, q.q / 1.7); if (q.q >= 1.7 && !q.f) { q.f = 1; if (dist(R, q) < 1.9) hurt('drop', .06, { x: q.x, s: q.s }); else say('miss', { x: q.x, s: q.s }); } } E.u = E.u.filter(q => q.q < 1.85); if (left < 0) safe(); break; }
      case 'insp': { if (u.hp <= 0) { win(.15); break; } if (E.ph === 0) { u.st = 0; if (move(u, R.x + 2.5, R.s + 1.6, 2.4, dt) < .3 || E.t > 6) { E.ph = 1; E.t = 0; say('ask', { c: E.cost }); } } else { u.x = R.x + 2.5; u.s = R.s + 1.6; u.a = T.atan2(R.x - u.x, R.s - u.s); u.st = 1; if (R.have < 1) { R.encFree = R.stage; over('poor'); } else if (E.dur - E.t < 0) { hurt('fine', .25); over('end'); } } break; }
      case 'eel': { if (u.hp <= 0) { win(.15); break; } E.q += dt; const a = E.t * 1.15; move(u, R.x + T.sin(a) * 3.1, R.s + T.cos(a) * 3.1, 6, dt); if (E.ph === 0 && E.q > 3.4) { E.ph = 1; E.q = 0; say('warn'); } else if (E.ph === 1 && E.q > 1.5) { E.ph = 2; E.q = 0; const Z = alive.filter(p => p.s && p.s[5] >= 4 && p.s[5] <= 6); if (Z.length) hurt('shock', .04 * Z.length, { ids: Z.map(p => p.id) }); else say('miss'); } else if (E.ph === 2 && E.q > .7) { E.ph = 0; E.q = 0; } u.st = E.ph; if (left < 0) safe(); break; }
      case 'leech': { E.v = 1 - E.u.filter(q => q.hp > 0).length / 6; E.u = E.u.filter(q => q.hp > 0); for (const q of E.u) { q.st = 0; q.x = R.x + T.sin(q.a) * 2.05; q.s = R.s + T.cos(q.a) * 2.05; } E.q += dt; if (!E.u.length) { win(.08); break; } if (E.q > 6.5) { E.q = 0; hurt('suck', .02 * E.u.length); } if (left < 0) over('end'); break; }
    }
    return ev;
  }
  // граната: бьёт всё рядом
  function blast(R, x, s, now) { const E = R.enc; if (!E) return []; const o = []; [...E.u].forEach(u => { if (u.hp > 0 && T.hypot(u.x - x, u.s - s) < 5) { const id = D[E.k].id; if (['wind', 'tile', 'mann', 'smile', 'gas'].includes(id)) { if (id === 'gas') E.v += .5; else if (id === 'smile' || id === 'mann') { u.x = R.x + 9; u.s = R.s + 9; } return; } const e = strike(R, {}, u.n, 2, now); if (e) o.push(e); } }); return o; }
  const r2 = v => T.round(v * 100) / 100;
  const pack = (R, now) => { const E = R.enc, d = D[E.k], o = [E.id, E.k, E.ph, r2(cl(E.v, 0, 1)), T.max(0, T.ceil(E.dur - E.t)), E.gust ? E.side : 0, E.cost || 0]; E.u.forEach(u => { if (u.hp > 0) o.push(u.n, r2(u.x), r2(u.s), r2(wrap(u.a)), r2(u.st)); }); return o; };
  Object.assign(api, { step, flow, strike, blast, pack, start }); module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
