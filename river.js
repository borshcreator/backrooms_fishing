// Бесконечная река: из чего состоит русло. Один и тот же файл работает и на сервере, и в браузере.
(function (root) {
  'use strict';
  const SEG = 36;      // длина участка, м
  const DROP = 2.6;    // высота спуска
  const R0 = 12, R1 = 22; // где на участке-спуске наклон
  // 0 галерея, 1 озеро с островами, 2 тоннель, 3 спуск, 4 водопады, 5 лес колонн, 6 ночной зал, 7 причал торговца, 8 и 9 половины заводи с воротами
  const STAGE = 12;    // участков от ворот до ворот, два последних занимает заводь
  const NAMES = ['Белая галерея', 'Озеро островов', 'Тоннель', 'Спуск', 'Зал водопадов', 'Лес колонн', 'Ночной зал', 'Причал торговца', 'Заводь', 'Заводь'];
  const HALLS = [0, 1, 4, 5, 6];
  const DIM = { 0: [4, 5, 13], 1: [12.5, 7, 14], 2: [3.4, 0, 3.4], 3: [3.4, 0, 3.4], 4: [5, 9, 5.4], 5: [12.5, 3.1, 13], 6: [12, 9, 13], 7: [4, 5, 13], 8: [22, 10, 22], 9: [22, 10, 22] };
  // колонны заводи: x, z внутри половины, радиус
  const PILLARS = { 8: [[-11, -4, 1.3], [10, 2, 1.6], [-6.5, 11, 1.1], [15, 12, 1.4]], 9: [[-14, -6, 1.5], [6.5, -9, 1.2], [13, 2, 1.5], [-7, 5, 1.3]] }; // полуширина воды, высота, полуширина зала
  const fr = x => x - Math.floor(x);
  const mod = (a, b) => ((a % b) + b) % b;
  function make(run) { // у каждого заплыва своё зерно, поэтому русло всегда разное
  const hash = (i, k) => fr(Math.sin(i * 127.1 + k * 311.7 + run * 17.31) * 43758.5453);
  function type(i) {
    const m = mod(i, STAGE), c = Math.floor(i / STAGE);
    if (m === 1 || m === 7) return 2; if (m === 4) return 3; if (m === 6) return 7; if (m === 10) return 8; if (m === 11) return 9;
    const n = c * 7 + run + [0, 0, 1, 2, 0, 3, 4, 0, 5, 6][m], cyc = Math.floor(n / 5), j = mod(n, 5);
    return HALLS[mod(cyc, 2) ? (j * 3) % 5 : (j * 2) % 5];
  }
  const dark = i => { const t = type(i); return i > 2 && t < 6 && t !== 2 && t !== 3 && hash(i, 5) < .36; }; // свет отключён
  const seed = i => (Math.floor(hash(i, 1) * 999) + .5) / 1000;
  // поворот русла: смещение оси на стыках; спуск всегда прямой
  const knot = i => [3, 7, 8, 9].includes(type(i - 1)) ? knot(i - 1) : i === 0 ? 0 : (hash(i, 2) - .5) * 14;
  function center(s) { const i = Math.floor(s / SEG), f = s / SEG - i, u = f * f * (3 - 2 * f), a = knot(i); return a + (knot(i + 1) - a) * u; }
  function isle(sd, j) { const h = fr(sd * (7.3 + j * 5.1) + j * .37), side = mod(j + Math.floor(sd * 10), 2) * 2 - 1; return { x: side * (6.6 + 2 * h), z: -12 + j * 8 + (h - .5) * 1.5, r: 1.5 + .9 * h }; }
  // высота дна в точке (s вдоль реки, x от оси): null стена, 0 берег, -2.2 вода
  function floor(s, x) {
    const i = Math.floor(s / SEG), z = s - i * SEG - 18, t = type(i), ax = Math.abs(x), D = DIM[t];
    if (t === 2 || t === 3 || (t === 8 ? z < -17.2 : t === 9 ? z > 17.2 : Math.abs(z) > 17.2)) return ax < 3.3 ? -2.2 : null;
    if (ax > D[2] - .1) return null;
    if (t > 7) { for (const p of PILLARS[t]) if (Math.hypot(x - p[0], z - p[1]) < p[2]) return null; return -2.2; }
    if (t === 7 && x > 7.1 && x < 9.6 && Math.abs(z) < 1.6) return null; // прилавок
    if (t === 0 || t === 7) { const c = Math.max(-15, Math.min(15, Math.floor(z / 6) * 6 + 3)); if (Math.abs(ax - 6.6) < .45 && Math.abs(z - c) < .45) return null; }
    if (t === 1 || t === 6) for (let j = 0; j < 4; j++) { const I = isle(seed(i), j); if (Math.hypot(x - I.x, z - I.z) < I.r) return 0; }
    if (t === 4 && ax > 4.4) return 0;
    if (t === 5) { const a = Math.max(1, Math.min(2, Math.round(ax / 5.5))) * 5.5, c = Math.max(-3, Math.min(3, Math.round(z / 5.5))) * 5.5; if (Math.hypot(ax - a, z - c) < .45) return null; }
    return ax < D[0] - .1 ? -2.2 : 0;
  }
  // скорость течения
  function speed(s) {
    const i = Math.floor(s / SEG), f = s - i * SEG, t = type(i);
    if (t === 3) return f < R0 - 3 ? 2.6 : f < R1 ? 7 : 5;
    if (type(i - 1) === 3 && f < 10) return 3.6;
    return [2.4, 1.8, 3, 3, 2.3, 2.1, 1.8, 1, 1, 1][t];
  }
  // пройденная доля спуска на этом участке, 0..1
  const ramp = s => { const i = Math.floor(s / SEG); return type(i) === 3 ? Math.max(0, Math.min(1, (s - i * SEG - R0) / (R1 - R0))) : 0; };
  // водоворот на участке: x от оси, s вдоль реки
  const whirl = i => i > 2 && [1, 5, 6].includes(type(i)) && hash(i, 6) < .55 ? { i, x: hash(i, 7) < .5 ? -2.7 : 2.7, s: i * SEG + 18 } : null;
  // высота воды относительно начала заплыва
  const level = s => { const i = Math.floor(s / SEG); return -DROP * (Math.floor((i + 7) / STAGE) + ramp(s)); };
  return { SEG, DROP, R0, R1, STAGE, NAMES, DIM, PILLARS, run, make, level, whirl, dark, type, seed, knot, center, isle, floor, speed, ramp, hash, mod };
  }
  const api = make(0);
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.River = api;
})(typeof window !== 'undefined' ? window : globalThis);
