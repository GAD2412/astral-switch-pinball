// Review tooling, not part of the game: plays the live page in headless Chrome with real key events
// and records what happens at the Meridian Gate. The demo player's flip logic runs in the page only
// to decide which keys to press; it reads state and never writes it. Then pause, the Codex from the
// pause screen and resume, also by key.
//   node tools/play-keys.mjs <outDir> [baseUrl]
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2];
const base = process.argv[3] ?? 'http://localhost:8080/';
mkdirSync(out, { recursive: true });
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9800 + (process.pid % 90);
const profile = join(tmpdir(), `astral-keys-${process.pid}`);
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {
    await sleep(200);
  }
}
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 1;
const pending = new Map();
const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.id && pending.has(m.id)) pending.get(m.id)(m), pending.delete(m.id);
});
const send = (method, params = {}) => new Promise((res) => {
  const n = id++;
  pending.set(n, res);
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

const KEYS = { Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], KeyZ: ['z', 90], KeyM: ['m', 77], KeyP: ['p', 80], KeyH: ['h', 72] };
const down = new Set();
async function key(code, on) {
  if (on === down.has(code)) return;
  on ? down.add(code) : down.delete(code);
  const [k, vk] = KEYS[code];
  await send('Input.dispatchKeyEvent', { type: on ? 'keyDown' : 'keyUp', code, key: k, windowsVirtualKeyCode: vk });
}
const tap = async (code) => {
  await key(code, true);
  await sleep(60);
  await key(code, false);
};
const release = async () => {
  for (const k of [...down]) await key(k, false);
};
const shoot = async (name) => writeFileSync(join(out, name), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64'));

// One animation frame: what the game shows, and which keys the player would hold.
const FRAME = `new Promise((res) => requestAnimationFrame(() => {
  const s = window.__game.session();
  const dt = Math.max(0, s.time - (window.__last ?? s.time));
  window.__last = s.time;
  const keys = window.__game.state() === 'play' ? window.__bot(s, dt) : {};
  res({ state: window.__game.state(), t: s.time, score: s.score, keys, latches: s.meridian.latches.size,
    open: s.machine.meridian.isOpen(), choosing: s.meridian.choosing(), surge: s.meridian.surge, ballSave: s.ballSave,
    pot: s.meridian.pot, charged: s.meridian.charged, caught: s.tally.meridian, said: s.callouts.map((c) => c.text) });
}))`;

await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
const log = [];
try {
  await send('Page.navigate', { url: base });
  for (let i = 0; i < 100 && !(await evalJs('!!window.__game')); i++) await sleep(100);
  await evalJs(`import('./src/demo/autoplay-player.js').then((m) => { window.__bot = m.makeAutoplay(Math.random); })`);
  await tap('Enter');
  await sleep(300);
  const until = Date.now() + Number(process.env.SECONDS ?? 420) * 1000;
  const courses = ['KeyM', 'KeyZ']; // SURGE first, then STABILIZE
  let opened = false, games = 1;
  while (Date.now() < until && courses.length) {
    const g = await evalJs(FRAME);
    if (!g) break;
    if (g.state !== 'play') {
      await release();
      await sleep(500);
      await tap('Enter');
      await sleep(300);
      games++;
      continue;
    }
    if (g.open && !opened) {
      await shoot('gate-1-open.jpg');
      log.push({ event: 'gate open', game: games, time: +g.t.toFixed(1) });
    }
    opened = g.open;
    if (g.choosing) {
      await release();
      await sleep(700); // the plate ignores presses for its first 0.4 s
      const course = courses.shift();
      const name = course === 'KeyM' ? 'surge' : 'stabilize';
      await shoot(`gate-2-choose-${name}.jpg`);
      await tap(course);
      await sleep(450);
      const after = await evalJs(FRAME);
      await shoot(`gate-3-${name}.jpg`);
      log.push({ event: `caught, chose ${name} with ${course}`, game: games, time: +g.t.toFixed(1), stillChoosing: after.choosing, surgeSeconds: +after.surge.toFixed(1), ballSave: +after.ballSave.toFixed(1), said: after.said });
      continue;
    }
    await key('Space', !!g.keys.plunge);
    await key('KeyZ', !!g.keys.left);
    await key('KeyM', !!g.keys.right);
  }
  await release();

  const before = await evalJs(FRAME);
  if (before.state !== 'play') await tap('Enter'), await sleep(400);
  await tap('KeyP');
  await sleep(300);
  const paused = await evalJs(FRAME);
  await tap('KeyH');
  await sleep(400);
  const codex = await evalJs(FRAME);
  await shoot('codex-from-pause.jpg');
  await tap('KeyH');
  await sleep(300);
  const back = await evalJs(FRAME);
  await tap('KeyP');
  await sleep(600);
  const resumed = await evalJs(FRAME);
  log.push({ event: 'pause, codex, back, resume', states: [paused.state, codex.state, back.state, resumed.state], timeHeld: paused.t === back.t, timeRunsAgain: resumed.t > back.t });
  console.log(JSON.stringify({ games, log, errors }, null, 1));
} finally {
  ws.close();
  proc.kill();
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  } catch {
    // Chrome may still be flushing its profile; the temp folder is harmless.
  }
}
