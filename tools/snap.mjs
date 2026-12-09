// Captures one frame of the game in headless Chrome at 1280×800 as PNG, for reviewing art and
// layout (and the 768×480 judge-size preview with --small). The page must set window.__shotReady.
//   node tools/snap.mjs <url> <out.png> [--small]
import { spawn, execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, out, flag] = process.argv.slice(2);
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + (process.pid % 500);
const profile = join(tmpdir(), `astral-snap-${process.pid}`);
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--window-size=1280,800', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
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
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) => new Promise((r) => {
  const i = id++;
  pending.set(i, r);
  ws.send(JSON.stringify({ id: i, method, params }));
});
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
let state = null;
for (let i = 0; i < 600 && !state; i++) {
  await sleep(250);
  const r = await send('Runtime.evaluate', { expression: 'window.__shotError ?? (window.__shotReady ? "ready" : null)', returnByValue: true });
  state = r.result?.result?.value ?? null;
}
if (state !== 'ready') console.error('page said:', state);
await sleep(300);
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
if (flag === '--small') execFileSync('sips', ['-Z', '768', out], { stdio: 'ignore' });
ws.close();
proc.kill();
await new Promise((r) => proc.once('exit', r));
rmSync(profile, { recursive: true, force: true });
console.log(out, state);
