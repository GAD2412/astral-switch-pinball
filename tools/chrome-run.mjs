// Opens a page in headless Chrome, waits until `window[key]` is set, and prints it as JSON.
// Used for measurements that must run in the browser engine (drain metrics, shot search, frame timing).
//   node tools/chrome-run.mjs <url> [key=__metrics] [timeoutSeconds=1200]
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, key = '__metrics', limit = '1200'] = process.argv.slice(2);
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9400 + (process.pid % 500);
const profile = join(tmpdir(), `astral-run-${process.pid}`);
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1280,800', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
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
await send('Page.navigate', { url });
let out = null;
const end = Date.now() + Number(limit) * 1000;
while (Date.now() < end) {
  const r = await send('Runtime.evaluate', { expression: `JSON.stringify(window.${key} ?? window.__error ?? null)`, returnByValue: true });
  out = r.result?.result?.value;
  if (out && out !== 'null') break;
  await sleep(1000);
}
console.log(out);
ws.close();
proc.kill();
await new Promise((r) => proc.once('exit', r));
rmSync(profile, { recursive: true, force: true });
