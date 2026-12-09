// Astral Switch — The Last Observatory. Boot, the fixed-step loop, and the screens.
// Physics and rules run at a fixed 720 Hz whatever the display's frame rate; rendering
// interpolates nothing and simply draws the latest state.

import { SoundSynth } from './audio/sound-synth.js';
import { makeAutoplay, autoplayStep } from './demo/autoplay-player.js';
import { SCENARIOS } from './demo/screenshot-scenarios.js';
import { KeyboardControls } from './input/keyboard-controls.js';
import { PHYSICS } from './physics/physics-world.js';
import { Effects } from './render/ball-and-effects.js';
import { C } from './render/palette.js';
import { SceneRenderer, VIEW_H, VIEW_W } from './render/scene-renderer.js';
import { drawGameOver, drawPause, drawTitle } from './render/title-and-curtain-screens.js';
import { GameSession, makeRng } from './rules/game-session.js';
import { RecordsStore } from './rules/records-store.js';
import { BUMPERS, KICKBACK, ORRERY_INSERT, RAMPS, SHOT_INSERTS, SWITCH } from './table/table-layout.js';

const ROUTE_C = { solar: C.solar, lunar: C.lunar, deep: C.deep };
/** Where each route sets the ball down, for local light. */
const ROUTE_END = { solar: RAMPS.solar.exit, lunar: RAMPS.lunar.cradle, deep: RAMPS.deep.exit };
/** Where each jackpot is collected. */
const JACKPOT_AT = { orrery: [SWITCH.x, SWITCH.y], telescope: RAMPS.telescope.apex, cradle: RAMPS.lunar.cradle };

const DT = 1 / PHYSICS.hz;
const MAX_STEPS = Math.round(PHYSICS.hz * 0.05);
const PRACTICE = { Digit1: 'twinMoons', Digit2: 'eclipse', Digit3: 'finale' };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function fitCanvas() {
  const dpr = shot ? 1 : Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return dpr;
}
const dpr = fitCanvas();
const renderer = new SceneRenderer(dpr);
const effects = new Effects({ reducedMotion: params.get('motion') === 'reduced' || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false) });
const sound = new SoundSynth();
const records = new RecordsStore();
const keys = new KeyboardControls(window);

let state = 'title';
let session = new GameSession({ seed: 11 });
session.demo = true;
let demoBot = makeAutoplay(makeRng(97));
let demoSeed = 11;
let wasRecord = false;
let titleChoice = 0;
let acc = 0;
let last = performance.now();
let time = 0;

function startGame(practice = null) {
  session = new GameSession({ seed: (Date.now() & 0xffff) + 1, practice });
  effects.particles = [];
  state = 'play';
  wasRecord = false;
}

function toTitle() {
  demoSeed += 1;
  session = new GameSession({ seed: demoSeed });
  session.demo = true;
  demoBot = makeAutoplay(makeRng(demoSeed * 31));
  state = 'title';
}

/** Turn the session's cues into light and sound. */
function present(cues, withSound = true) {
  for (const c of cues) {
    if (withSound) sound.play(c);
    switch (c.type) {
      case 'bumper': {
        const b = BUMPERS.find((x) => x.id === c.id);
        if (b) {
          effects.sparks(b.x, b.y, b.planet === 'mars' ? C.ember : C.solar, 10, 260);
          effects.ring(b.x, b.y, C.solar, 46, 0.35);
        }
        break;
      }
      case 'shot': {
        const ins = SHOT_INSERTS[c.insert];
        if (ins) {
          effects.ring(ins.x, ins.y, C.brassHi, 34, 0.5);
          effects.float(ins.x, ins.y - 34, c.insert === 'leftOrbit' || c.insert === 'rightOrbit' ? 'ORBIT' : c.insert.toUpperCase(), C.parchment);
        }
        break;
      }
      case 'route': {
        const [x, y] = ROUTE_END[c.route];
        const col = ROUTE_C[c.route];
        effects.ring(x, y, col, 54, 0.6);
        effects.sparks(x, y, col, c.route === 'deep' ? 16 : 10, 240);
        effects.beam([[SWITCH.x, SWITCH.y], [x, y]], col, 0.8);
        break;
      }
      case 'kickback':
        effects.sparks(KICKBACK.x, KICKBACK.y, C.solar, 18, 320);
        effects.ring(KICKBACK.x, KICKBACK.y - 40, C.solar, 50, 0.5);
        effects.float(KICKBACK.x + 30, KICKBACK.y - 90, 'KICKBACK', C.solar, true);
        break;
      case 'kickbackLit':
        effects.ring(KICKBACK.x, KICKBACK.y - 64, C.solar, 40, 0.8);
        break;
      case 'switchFire':
        effects.sparks(SWITCH.x, SWITCH.y, { solar: C.solar, lunar: C.lunar, deep: C.deep }[c.route], 18, 300);
        effects.ring(SWITCH.x, SWITCH.y, C.brassHi, 60, 0.5);
        break;
      case 'lock':
        effects.ring(RAMPS.lunar.cradle[0], RAMPS.lunar.cradle[1], C.lunar, 70, 0.8);
        effects.screenFlash(C.lunar, 0.5);
        break;
      case 'jackpot': {
        const [x, y] = JACKPOT_AT[c.where] ?? [ORRERY_INSERT.x, ORRERY_INSERT.y];
        effects.ring(x, y, '#ffffff', 90, 0.7);
        effects.ring(x, y, C.lunar, 60, 0.9);
        effects.sparks(x, y, '#e2f3ff', 30, 380);
        effects.float(x, y - 20, 'JACKPOT', '#ffffff', true);
        effects.screenFlash('#ffffff', 0.35);
        effects.bang(6);
        break;
      }
      case 'constellation':
        effects.screenFlash(C.solar, 0.8);
        effects.bang(5);
        break;
      case 'event':
        effects.screenFlash(c.name === 'eclipse' ? C.rose : c.name === 'multiball' ? C.lunar : C.solar, 0.7);
        effects.bang(4);
        if (c.name === 'syzygy') {
          // The three routes align: light runs from each route's end through the turret to the orrery.
          for (const r of ['solar', 'lunar', 'deep']) effects.beam([ROUTE_END[r], [SWITCH.x, SWITCH.y], [ORRERY_INSERT.x, ORRERY_INSERT.y]], ROUTE_C[r], 1.6);
          effects.ring(ORRERY_INSERT.x, ORRERY_INSERT.y, '#fff3c9', 110, 1.2);
        } else if (c.name === 'multiball') {
          const [x, y] = RAMPS.lunar.cradle;
          for (let i = 0; i < 3; i++) effects.ring(x, y, C.lunar, 50 + i * 30, 0.6 + i * 0.25);
          effects.sparks(x, y, C.lunar, 36, 360);
        } else if (c.name === 'radiant') {
          effects.ring(ORRERY_INSERT.x, ORRERY_INSERT.y, C.solar, 120, 1);
          effects.sparks(ORRERY_INSERT.x, ORRERY_INSERT.y, C.solar, 30, 300);
        } else if (c.name === 'eclipse') {
          effects.ring(128, 334, C.rose, 90, 1.2);
        } else if (c.name === 'finale' || c.name === 'finaleWon') {
          for (let i = 0; i < 4; i++) effects.ring(ORRERY_INSERT.x, ORRERY_INSERT.y, '#fff3c9', 80 + i * 50, 0.8 + i * 0.3);
        }
        break;
      case 'drain':
        if (c.last) effects.bang(3);
        break;
      case 'nudge':
        effects.bang(2.5);
        break;
      default:
        break;
    }
  }
}

function handlePresses() {
  for (const code of keys.takePresses()) {
    sound.start();
    if (code === 'KeyS') sound.toggle();
    if (state === 'title') {
      if (code === 'Enter' || code === 'Space') startGame();
      else if (PRACTICE[code]) startGame(PRACTICE[code]);
    } else if (state === 'play') {
      if (code === 'KeyP' || code === 'Escape') state = 'paused';
      else if (KeyboardControls.isNudgeLeft(code)) session.nudge(1);
      else if (KeyboardControls.isNudgeRight(code)) session.nudge(-1);
    } else if (state === 'paused') {
      if (code === 'KeyP') state = 'play';
      else if (code === 'Escape') toTitle();
    } else if (state === 'over') {
      if (code === 'Enter') startGame(session.practice);
      else if (code === 'Escape') toTitle();
    }
  }
}

function simulate(seconds) {
  acc += Math.min(seconds, 0.1);
  let steps = 0;
  while (acc >= DT && steps < MAX_STEPS) {
    if (state === 'play') {
      session.flip('left', keys.left);
      session.flip('right', keys.right);
      session.plunger(keys.plunge, DT);
      session.step(DT);
    } else if (state === 'title') {
      autoplayStep(session, demoBot, DT);
      if (session.over) toTitle();
    }
    acc -= DT;
    steps += 1;
  }
  if (steps >= MAX_STEPS) acc = 0;
  present(session.cues, state === 'play');
  session.cues = [];
  if (state === 'play' && session.over) {
    state = 'over';
    wasRecord = session.practice ? false : records.submit(session.score, session.progress.restoredCount());
  }
}

function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  time += dt;
  handlePresses();
  if (state === 'play' || state === 'title') simulate(dt);
  effects.update(Math.min(dt, 0.05), session.machine.world.balls);
  if (state === 'play') sound.music(time);
  draw();
  requestAnimationFrame(frame);
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  renderer.draw(ctx, session, effects, time, records);
  if (state === 'title') drawTitle(ctx, time, records, titleChoice);
  else if (state === 'paused') drawPause(ctx);
  else if (state === 'over') drawGameOver(ctx, session, records, time, wasRecord);
}

/** ?shot=<name>: replay a recorded demo game to its moment and hold that frame. */
function runScenario(name) {
  // ?shot=replay&seed=N&until=T replays any seeded demo game to a moment (used to pick screenshots).
  const sc = name === 'replay' ? { seed: Number(params.get('seed')), until: Number(params.get('until')) } : SCENARIOS[name];
  if (!sc) return false;
  session = new GameSession({ seed: sc.seed, practice: sc.practice ?? null });
  session.demo = true;
  const bot = makeAutoplay(makeRng(sc.seed * 99));
  const steps = Math.round(sc.until * PHYSICS.hz);
  const tail = Math.round(0.6 * PHYSICS.hz);
  for (let i = 0; i < steps; i++) {
    autoplayStep(session, bot, DT);
    if (i >= steps - tail) {
      present(session.cues, false);
      if (i % 12 === 0) effects.update(12 * DT, session.machine.world.balls);
    }
    session.cues = [];
  }
  state = 'shot';
  time = session.time;
  draw();
  window.__shotReady = true;
  return true;
}

// Read-only handle for the runtime checks in tools/verify-runtime.mjs.
window.__game = { state: () => state, session: () => session, audio: () => sound.ctx?.state ?? 'none', reducedMotion: () => effects.reduced };

window.addEventListener('error', (e) => {
  window.__shotError = e.message;
});
if (!(shot && runScenario(shot))) requestAnimationFrame(frame);
