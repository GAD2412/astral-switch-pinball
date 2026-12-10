// Review tooling, not part of the game: records a short clip of a seeded demo game from the real
// engine. It replays the seed to `start`, then steps the same replay 1/30 s at a time, capturing
// each frame from headless Chrome, and encodes an mp4 (ffmpeg) plus a contact sheet of the frames.
//   node tools/record-clip.mjs <seed> <start> <seconds> <outPrefix> [baseUrl]   (PRACTICE=finale to replay a practice game)
//   node tools/record-clip.mjs timeline <seed> <until>        (prints the cue stream, for finding moments)
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const timeline = args[0] === 'timeline';
const base = (timeline ? args[3] : args[4]) ?? 'http://localhost:8080/';
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9600 + (process.pid % 300);
const profile = join(tmpdir(), `astral-clip-${process.pid}`);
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
  if (m.id && pending.has(m.id)) pending.get(m.id)(m), pending.delete(m.id);
});
const send = (method, params = {}) => new Promise((res) => {
  const n = id++;
  pending.set(n, res);
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

try {
  if (timeline) {
    const [, seed, until] = args;
    await send('Page.navigate', { url: new URL(`?shot=replay&seed=${seed}&until=1`, base).href });
    for (let i = 0; i < 100 && !(await evalJs('window.__shotReady === true')); i++) await sleep(100);
    const cues = await evalJs(`JSON.stringify(window.__timeline(${Number(seed)}, ${Number(until)}))`);
    console.log(cues);
  } else {
    const [seed, start, seconds, out] = args;
    await send('Page.navigate', { url: new URL(`?shot=replay&seed=${Number(seed)}&until=${Number(start)}${process.env.PRACTICE ? `&practice=${process.env.PRACTICE}` : ''}`, base).href });
    for (let i = 0; i < 900 && !(await evalJs('window.__shotReady === true')); i++) await sleep(100);
    const dir = join(tmpdir(), `astral-frames-${process.pid}`);
    mkdirSync(dir, { recursive: true });
    const n = Math.round(Number(seconds) * 30);
    for (let f = 0; f < n; f++) {
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
      writeFileSync(join(dir, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(shot.result.data, 'base64'));
      await evalJs('window.__advance(1/30)');
    }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', `${out}.mp4`]);
    // Contact sheet of the table: up to 8 evenly spaced frames, 4 across.
    const step = Math.max(1, Math.ceil(n / 8));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%04d.jpg'), '-vf', `select='not(mod(n\\,${step}))',crop=560:780:360:10,scale=420:-1,tile=4x2`, '-frames:v', '1', `${out}-sheet.jpg`]);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    console.log(`${out}.mp4  ${n} frames`);
  }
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
