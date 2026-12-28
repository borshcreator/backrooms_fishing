// Окно игры для Windows. Сама игра загружается с сервера, поэтому обновляется без пересборки.
'use strict';
const { app, BrowserWindow, Menu, net, session } = require('electron');
const fs = require('fs'), path = require('path');
const URL_ = process.env.TV_URL || 'https://backrooms-fishing.onrender.com/', ORIGIN = new URL(URL_).origin;
const smoke = process.argv.find(a => a.startsWith('--smoke=')); // проверка при сборке: --smoke=файл

app.commandLine.appendSwitch('force_high_performance_gpu'); // на ноутбуках брать мощную видеокарту
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (smoke) app.commandLine.appendSwitch('enable-unsafe-swiftshader');

let win = null, waiting = false;
const pause = ms => new Promise(r => setTimeout(r, ms));
async function awake() { // бесплатный сервер засыпает, ждём, пока он ответит
  try { const r = await net.fetch(ORIGIN + '/healthz', { cache: 'no-store', signal: AbortSignal.timeout(20000) }); return r.ok && (await r.text()).trim() === 'ok'; } catch (e) { return false; }
}
async function enter() {
  if (waiting || !win) return; waiting = true;
  await win.loadFile(path.join(__dirname, 'loading.html')).catch(() => {});
  while (win && !(await awake())) await pause(2000);
  waiting = false;
  if (win) await win.loadURL(URL_).catch(() => {});
}
function create() {
  win = new BrowserWindow({
    width: 1280, height: 760, minWidth: 640, minHeight: 480, show: !smoke, backgroundColor: '#07383d', title: 'Тихая вода', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  if (!smoke) win.maximize();
  const w = win.webContents;
  // программа открывает только саму игру
  w.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.on('will-navigate', (e, to) => { if (new URL(to).origin !== ORIGIN) e.preventDefault(); });
  w.on('did-fail-load', (e, code, text, url, main) => { if (main && code !== -3 && url.startsWith('http')) enter(); });
  w.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown' || i.isAutoRepeat) return;
    if (i.key === 'F11' || (i.key === 'Enter' && i.alt)) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (i.key === 'F5') { enter(); e.preventDefault(); }
  });
  win.on('closed', () => { win = null; });
  return enter();
}
async function check(file) {
  let res = 'нет ответа', ok = false; const t0 = Date.now();
  while (Date.now() - t0 < 150000) {
    await pause(2000);
    try { res = await win.webContents.executeJavaScript(`(()=>{const e=document.getElementById('err');return JSON.stringify({url:location.href,title:document.title,game:!!window.game,upgrades:!!(window.Upg&&Upg.U.length===50),error:e&&!e.hidden?e.textContent:''})})()`); } catch (e) { res = String(e); continue; }
    const r = JSON.parse(res); if (r.error) break; if (r.game && r.upgrades) { ok = true; break; }
  }
  fs.writeFileSync(file, (ok ? 'OK ' : 'FAIL ') + res); app.exit(ok ? 0 : 1);
}
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const allow = new Set(['pointerLock', 'fullscreen', 'clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(allow.has(p)));
  create(); if (smoke) check(smoke.slice(8));
});
app.on('window-all-closed', () => app.quit());
