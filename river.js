// Бесконечная река: из чего состоит русло. Один и тот же файл работает и на сервере, и в браузере.
// Всё считается в «развёрнутых» координатах: s вдоль русла, x поперёк. Повороты (bend) видны только при отрисовке.
(function (root) {
  'use strict';
  const SEG = 36;      // длина участка, м
  const STAGE = 14;    // участков от ворот до ворот, два последних занимает заводь
  const FORK = 6;      // проёмы развилки: столько метров влево и вправо от оси
  // 0 галерея, 1 озеро, 2 поворот-тоннель, 3 спуск, 4 водопады, 5 лес колонн, 6 ночной зал, 7 причал, 8 и 9 заводь,
  // 10 развилка, 11 два рукава, 12 горка-труба, 13 мосты, 14 двор под небом, 15 бассейн с шариками, 16 лестницы в никуда
  const NAMES = ['Белая галерея', 'Озеро островов', 'Крутой поворот', 'Спуск', 'Зал водопадов', 'Лес колонн', 'Ночной зал', 'Причал торговца', 'Заводь', 'Заводь',
    'Развилка', 'Рукав', 'Водная горка', 'Зал мостов', 'Двор под крышей', 'Бассейн с шариками', 'Лестницы в никуда'];
  // необычные места: 14 двор и 17–26 из themes.js, по одному на участках 3 и 10 каждого этапа
  const TH = typeof module !== 'undefined' && module.exports ? require('./themes.js') : root.Themes;
  const ODD = [14, ...TH.ids];
  const HALLS = [0, 1, 4, 5, 6, 13, 15, 16];
  const DIM = { 0: [4, 5, 13], 1: [12.5, 7, 14], 2: [3.4, 0, 3.4], 3: [3.4, 0, 3.4], 4: [5, 9, 5.4], 5: [12.5, 3.1, 13], 6: [12, 9, 13], 7: [4, 5, 13], 8: [22, 10, 22], 9: [22, 10, 22],
    10: [9.5, 6, 12], 11: [3.4, 0, 3.4], 12: [3.4, 0, 3.4], 13: [8, 9, 13], 14: [6, 8.5, 16], 15: [12, 6, 13], 16: [7, 10, 12] }; // полуширина воды, высота, полуширина зала
  for (const t of TH.ids) { NAMES[t] = TH.T[t].name; DIM[t] = TH.T[t].dim; }
  // колонны заводи: x, z внутри половины, радиус
  const PILLARS = { 8: [[-11, -4, 1.3], [10, 2, 1.6], [-6.5, 11, 1.1], [15, 12, 1.4]], 9: [[-14, -6, 1.5], [6.5, -9, 1.2], [13, 2, 1.5], [-7, 5, 1.3]] };
  const DROPS = { 3: [12, 22, 2.6], 12: [5, 31, 4.6] }; // спуск: откуда, докуда, на сколько метров
  // рукава развилки
  const KINDS = [
    { name: 'Тёмный путь', text: 'света нет, рыба дороже в 1,6 раза, больше водоворотов' },
    { name: 'Аквапарк', text: 'быстрая горка и крутой поворот, рыбачить почти негде' },
    { name: 'Тихая вода', text: 'водоворотов нет, клюёт быстрее' }];
  const fr = x => x - Math.floor(x), mod = (a, b) => ((a % b) + b) % b;
  function make(run) { // у каждого заплыва своё зерно, поэтому русло всегда разное
    const hash = (i, k) => fr(Math.sin(i * 127.1 + k * 311.7 + run * 17.31) * 43758.5453);
    const C = {}, K = [0], L = [0], PM = {}; // выбранные рукава, ось на стыках, уровень воды, порядок залов
    const perm = (c, H = HALLS, q = '') => { const id = q + c; if (PM[id]) return PM[id]; const a = H.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(hash(c * 31 + i, q ? 13 : 11) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      if (c > 0) { const p = perm(c - 1, H, q); if (p[p.length - 1] === a[0]) a.push(a.shift()); } return PM[id] = a; };
    const odd = n => perm(Math.floor(n / ODD.length), ODD, 'o')[mod(n, ODD.length)];
    const hall = n => perm(Math.floor(n / HALLS.length))[mod(n, HALLS.length)];
    const opts = c => { const a = Math.floor(hash(c, 21) * 3), b = (a + 1 + Math.floor(hash(c, 22) * 2)) % 3; return [a, b]; }; // что слева и что справа
    const ch = c => C[c] || 1, has = c => !!C[c], kind = c => opts(c)[ch(c) > 0 ? 1 : 0];
    function type(i) {
      if (i === 0 || i === 2) return (hash(1, 33) < .5) === (i === 0) ? 0 : 1; // первые залы простые: они грузятся быстрее всего
      const m = mod(i, STAGE), c = Math.floor(i / STAGE), k = m > 8 && m < 12 ? kind(c) : -1;
      if (m === 1) return 2; if (m === 4) return hash(i, 12) < .5 ? 3 : 12; if (m === 6) return 7; if (m === 7) return 10; if (m === 8) return 11; if (m === 12) return 8; if (m === 13) return 9;
      if (k === 1 && m === 9) return 12; if (k === 1 && m === 10) return 2;
      if ((m === 3 || m === 10) && hash(i, 14) < .88) return odd(c * 2 + (m === 3 ? 0 : 1));
      return hall(c * 7 + { 0: 0, 2: 1, 3: 2, 5: 3, 9: 4, 10: 5, 11: 6 }[m]);
    }
    const branch = i => { const m = mod(i, STAGE); return m > 8 && m < 12 ? kind(Math.floor(i / STAGE)) : -1; };
    const isHall = t => HALLS.includes(t) || ODD.includes(t);
    const dark = i => HALLS.includes(type(i)) && i > 2 && (branch(i) === 0 || (branch(i) < 0 && type(i) !== 6 && hash(i, 5) < .26)); // свет отключён
    const seed = i => (Math.floor(hash(i, 1) * 999) + .5) / 1000;
    const bend = i => { const t = type(i), g = hash(i, 3) < .5 ? -1 : 1; return t === 2 ? g / (13 + 8 * hash(i, 4)) : t === 11 ? .07 : t === 12 ? g * .085 : 0; };
    // ось русла на стыке перед участком i
    function knot(i) { if (i < 0) return 0; for (let k = K.length; k <= i; k++) { const t = type(k - 1), p = K[k - 1]; K[k] = t === 11 ? p + FORK * ch(Math.floor((k - 1) / STAGE)) : isHall(t) ? p + Math.max(-12, Math.min(12, (hash(k, 2) - .5) * 14 - p)) : p; } return K[i]; }
    function choose(c, v) { if (C[c] === v) return false; C[c] = v; K.length = Math.min(K.length, c * STAGE + 9); L.length = Math.min(L.length, c * STAGE + 9); return true; }
    function center(s) { const i = Math.floor(s / SEG), f = s / SEG - i; if (type(i) === 11) return knot(i) + FORK * ch(Math.floor(i / STAGE)); const u = f * f * (3 - 2 * f), a = knot(i); return a + (knot(i + 1) - a) * u; }
    const drop = i => DROPS[type(i)] || null;
    const base = i => { for (let k = L.length; k <= i; k++) { const d = drop(k - 1); L[k] = L[k - 1] - (d ? d[2] : 0); } return i < 0 ? 0 : L[i]; };
    const ramp = s => { const i = Math.floor(s / SEG), d = drop(i); return d ? Math.max(0, Math.min(1, (s - i * SEG - d[0]) / (d[1] - d[0]))) : 0; };
    const level = s => { const i = Math.floor(s / SEG), d = drop(i); return base(i) - (d ? d[2] * ramp(s) : 0); };
    const slope = s => { const i = Math.floor(s / SEG), d = drop(i), f = s - i * SEG; return d && f > d[0] && f < d[1] ? -d[2] / (d[1] - d[0]) : 0; };
    function isle(sd, j) { const h = fr(sd * (7.3 + j * 5.1) + j * .37), side = mod(j + Math.floor(sd * 10), 2) * 2 - 1; return { x: side * (6.6 + 2 * h), z: -12 + j * 8 + (h - .5) * 1.5, r: 1.5 + .9 * h }; }
    // высота дна в точке (s вдоль реки, x от оси): null стена, 0 берег, -2.2 вода
    function floor(s, x) {
      const i = Math.floor(s / SEG), z = s - i * SEG - 18, t = type(i), ax = Math.abs(x), D = DIM[t];
      if (t === 2 || t === 3 || t === 11 || t === 12) return ax < 3.3 ? -2.2 : null;
      if (t === 10 && z > 17.2) return Math.abs(ax - FORK) < 3.3 ? -2.2 : null;
      if (t === 8 ? z < -17.2 : t === 9 ? z > 17.2 : Math.abs(z) > 17.2) return ax < 3.3 ? -2.2 : null;
      if (ax > D[2] - .1) return null;
      if (t === 8 || t === 9) { for (const p of PILLARS[t]) if (Math.hypot(x - p[0], z - p[1]) < p[2]) return null; return -2.2; }
      if (t === 10 && Math.hypot(x, z - 16.5) < 2.05) return null; // нос между проёмами
      if (t === 7 && x > 7.1 && x < 9.6 && Math.abs(z) < 1.6) return null; // прилавок
      if (t === 0 || t === 7) { const c = Math.max(-15, Math.min(15, Math.floor(z / 6) * 6 + 3)); if (Math.abs(ax - 6.6) < .45 && Math.abs(z - c) < .45) return null; }
      if (t === 1 || t === 6) for (let j = 0; j < 4; j++) { const I = isle(seed(i), j); if (Math.hypot(x - I.x, z - I.z) < I.r) return 0; }
      if (t === 4 && ax > 4.4) return 0;
      if (t === 5) { const a = Math.max(1, Math.min(2, Math.round(ax / 5.5))) * 5.5, c = Math.max(-3, Math.min(3, Math.round(z / 5.5))) * 5.5; if (Math.hypot(ax - a, z - c) < .45) return null; }
      return ax < D[0] - .1 ? -2.2 : 0;
    }
    // то же по абсолютному x; пока рукав не выбран, открыты оба
    function at(s, x) { const i = Math.floor(s / SEG); if (type(i) === 11 && !has(Math.floor(i / STAGE))) return Math.abs(Math.abs(x - knot(i)) - FORK) < 3.3 ? -2.2 : null; return floor(s, x - center(s)); }
    // скорость течения
    function speed(s) {
      const i = Math.floor(s / SEG), f = s - i * SEG, t = type(i), d = drop(i);
      if (d) return f < d[0] - 3 ? 2.6 : f < d[1] ? (t === 12 ? 8.5 : 7) : 5;
      if (drop(i - 1) && f < 10) return 3.6;
      return [2.4, 1.8, 3, 3, 2.3, 2.1, 1.8, 1, 1, 1, 1.9, 3, 3, 2.1, 2.2, 1.9, 2.1][t] || 2;
    }
    // водоворот на участке: x от оси, s вдоль реки
    const whirl = i => i > 2 && [1, 5, 6, 15].includes(type(i)) && branch(i) !== 2 && hash(i, 6) < (branch(i) === 0 ? .85 : .5) ? { i, x: hash(i, 7) < .5 ? -2.7 : 2.7, s: i * SEG + 18 } : null;
    return { SEG, STAGE, FORK, ODD, NAMES, DIM, PILLARS, KINDS, run, make, type, opts, has, choose, kind, branch, dark, seed, bend, knot, center, drop, ramp, level, slope, isle, floor, at, speed, whirl, hash, mod };
  }
  const api = make(0);
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.River = api;
})(typeof window !== 'undefined' ? window : globalThis);
