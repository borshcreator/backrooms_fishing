// Бесконечная река: из чего состоит русло. Один и тот же файл работает и на сервере, и в браузере.
(function (root) {
  'use strict';
  const SEG = 36;      // длина участка, м
  const DROP = 2.6;    // высота спуска
  const R0 = 12, R1 = 22; // где на участке-спуске наклон
  // 0 галерея, 1 озеро с островами, 2 тоннель, 3 спуск, 4 водопады, 5 лес колонн, 6 ночной зал
  const NAMES = ['Белая галерея', 'Озеро островов', 'Тоннель', 'Спуск', 'Зал водопадов', 'Лес колонн', 'Ночной зал'];
  const HALLS = [0, 1, 4, 5, 6];
  const DIM = { 0: [4, 5, 13], 1: [12.5, 7, 14], 2: [3.4, 0, 3.4], 3: [3.4, 0, 3.4], 4: [5, 9, 5.4], 5: [12.5, 3.1, 13], 6: [12, 9, 13] }; // полуширина воды, высота, полуширина зала
  const fr = x => x - Math.floor(x), hash = (i, k) => fr(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
  const mod = (a, b) => ((a % b) + b) % b;
  function type(i) { // каждые 6 участков: зал, тоннель, зал, зал, спуск, зал
    const m = mod(i, 6), c = Math.floor(i / 6); if (m === 1) return 2; if (m === 4) return 3;
    const n = c * 4 + [0, 0, 1, 2, 0, 3][m], cyc = Math.floor(n / 5), j = mod(n, 5);
    return HALLS[mod(cyc, 2) ? (j * 3) % 5 : (j * 2) % 5];
  }
  const seed = i => (Math.floor(hash(i, 1) * 999) + .5) / 1000;
  // поворот русла: смещение оси на стыках; спуск всегда прямой
  const knot = i => type(i - 1) === 3 ? knot(i - 1) : i === 0 ? 0 : (hash(i, 2) - .5) * 14;
  function center(s) { const i = Math.floor(s / SEG), f = s / SEG - i, u = f * f * (3 - 2 * f), a = knot(i); return a + (knot(i + 1) - a) * u; }
  function isle(sd, j) { const h = fr(sd * (7.3 + j * 5.1) + j * .37), side = mod(j + Math.floor(sd * 10), 2) * 2 - 1; return { x: side * (6.6 + 2 * h), z: -12 + j * 8 + (h - .5) * 1.5, r: 1.5 + .9 * h }; }
  // высота дна в точке (s вдоль реки, x от оси): null стена, 0 берег, -2.2 вода
  function floor(s, x) {
    const i = Math.floor(s / SEG), z = s - i * SEG - 18, t = type(i), ax = Math.abs(x), D = DIM[t];
    if (Math.abs(z) > 17.2 || t === 2 || t === 3) return ax < 3.3 ? -2.2 : null;
    if (ax > D[2] - .1) return null;
    if (t === 0) { const c = Math.max(-15, Math.min(15, Math.floor(z / 6) * 6 + 3)); if (Math.abs(ax - 6.6) < .45 && Math.abs(z - c) < .45) return null; }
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
    return [2.4, 1.8, 3, 3, 2.3, 2.1, 1.8][t];
  }
  // пройденная доля спуска на этом участке, 0..1
  const ramp = s => { const i = Math.floor(s / SEG); return type(i) === 3 ? Math.max(0, Math.min(1, (s - i * SEG - R0) / (R1 - R0))) : 0; };
  const api = { SEG, DROP, R0, R1, NAMES, DIM, type, seed, knot, center, isle, floor, speed, ramp, hash, mod };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.River = api;
})(typeof window !== 'undefined' ? window : globalThis);
