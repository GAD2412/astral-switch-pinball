// Plays the real page in headless Chrome with key events, as a person would, and checks the
// runtime: start, plunge, pause holds time, resume, back to title, restart, sound starts on the
// first key, reduced motion, no console errors, no request leaves the local server.
//   node tools/verify-runtime.mjs http://localhost:8790/
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = process.argv[2] ?? 'http://localhost:8790/';
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9500 + (process.pid % 400);
const profile = join(tmpdir(), `astral-verify-${process.pid}`);
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--autoplay-policy=no-user-gesture-required', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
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
const requests = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' '));
  if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
});
const send = (method, params = {}) => new Promise((r) => {
  const i = id++;
  pending.set(i, r);
  ws.send(JSON.stringify({ id: i, method, params }));
});
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
const VK = { Enter: 13, Space: 32, KeyP: 80, Escape: 27, KeyZ: 90, KeyM: 77 };
const key = async (code, down = true) => send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: VK[code] });
const tap = async (code) => {
  await key(code, true);
  await sleep(40);
  await key(code, false);
};
const checks = [];
const check = (name, ok, detail = '') => checks.push({ name, ok: !!ok, detail });

await send('Runtime.enable');
await send('Network.enable');
await send('Page.navigate', { url: base });
await sleep(1500);
check('title screen after load', (await evalJs('__game.state()')) === 'title');
await tap('Enter');
await sleep(300);
check('Enter starts a game', (await evalJs('__game.state()')) === 'play');
check('sound starts on the first key', ['running', 'suspended'].includes(await evalJs('__game.audio()')), await evalJs('__game.audio()'));
await key('Space', true);
await sleep(900);
await key('Space', false);
await sleep(1200);
check('plunge puts the ball in play', await evalJs("__game.session().machine.world.balls.some((b) => b.active && b.life !== 'plunger')"));
await tap('KeyZ');
await tap('KeyM');
await tap('KeyP');
await sleep(100);
const t0 = await evalJs('__game.session().time');
await sleep(1000);
const t1 = await evalJs('__game.session().time');
check('pause holds game time', (await evalJs('__game.state()')) === 'paused' && t0 === t1, `${t0} → ${t1}`);
await tap('KeyP');
await sleep(600);
check('resume advances game time', (await evalJs('__game.session().time')) > t1);
await tap('KeyP');
await sleep(100);
await tap('Escape');
await sleep(300);
check('Escape from pause returns to the title', (await evalJs('__game.state()')) === 'title');
await tap('Enter');
await sleep(300);
check('restart is a fresh game', (await evalJs('__game.session().score === 0 && __game.session().ballNumber === 1 && __game.state() === "play"')));
await send('Page.navigate', { url: `${base}?motion=reduced` });
await sleep(1200);
check('reduced motion honoured', await evalJs('__game.reducedMotion()'));
const origin = new URL(base).origin;
const outside = requests.filter((u) => !u.startsWith(origin) && !u.startsWith('data:'));
check('no request leaves the local server', outside.length === 0, outside.join(' '));
check('no console errors', errors.length === 0, errors.join(' | '));
ws.close();
proc.kill();
await new Promise((r) => proc.once('exit', r));
rmSync(profile, { recursive: true, force: true });
for (const c of checks) console.log(`${c.ok ? 'ok  ' : 'FAIL'} ${c.name}${c.detail ? `  (${c.detail})` : ''}`);
process.exitCode = checks.every((c) => c.ok) ? 0 : 1;
