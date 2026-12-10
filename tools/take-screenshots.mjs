// Takes the submission screenshots from the running game: launches headless Chrome, opens each
// ?shot= scenario from shots.json, waits until the page says the frame is ready, captures it at
// 1280×800 and converts it to a JPEG of at most 240 KiB (macOS `sips`). Nothing is edited afterwards.
//   node tools/take-screenshots.mjs [baseUrl]      (serve game/ first: node serve.ts)
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] ?? 'http://localhost:8080/';
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// Optional: another shot list and output folder, for comparing candidate sets.
const shots = JSON.parse(readFileSync(process.argv[4] ?? new URL('../shots.json', import.meta.url), 'utf8'));
const outDir = process.argv[3] ? join(process.argv[3], '/') : fileURLToPath(new URL('../screenshots/', import.meta.url));
mkdirSync(outDir, { recursive: true });

const port = 9333;
const profile = join(tmpdir(), `astral-shots-${process.pid}`);
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--window-size=1280,800', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) => new Promise((resolve) => {
  const id = nextId++;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
for (const shot of shots) {
  await send('Page.navigate', { url: new URL(shot.query, base).href });
  let ready = false;
  for (let i = 0; i < 600 && !ready; i++) {
    await sleep(100);
    const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true' });
    ready = r.result?.result?.value === true;
  }
  if (!ready) {
    const err = await send('Runtime.evaluate', { expression: 'String(window.__shotError ?? document.readyState)' });
    throw new Error(`${shot.name}: scenario never became ready (${err.result?.result?.value})`);
  }
  const png = await send('Page.captureScreenshot', { format: 'png' });
  const pngPath = join(tmpdir(), `${shot.name}.png`);
  writeFileSync(pngPath, Buffer.from(png.result.data, 'base64'));
  const jpg = join(outDir, shot.name);
  // 240 KiB, under the 256 KiB rule, leaves the dossier room for the source outline.
  for (const q of [88, 82, 76, 70, 64, 58, 52]) {
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(q), pngPath, '--out', jpg], { stdio: 'ignore' });
    if (statSync(jpg).size <= 240 * 1024) break;
  }
  if (statSync(jpg).size > 256 * 1024) throw new Error(`${shot.name} is over 256 KiB at the lowest quality`);
  console.log(`${shot.name}  ${Math.round(statSync(jpg).size / 1024)} KiB`);
}
ws.close();
await new Promise((r) => {
  proc.once('exit', r);
  proc.kill();
});
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
