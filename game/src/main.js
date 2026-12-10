// Astral Switch — The Last Observatory. Boot, the fixed-step loop, and the screens.
// Physics and rules run at a fixed 720 Hz whatever the display's frame rate; rendering
// interpolates nothing and simply draws the latest state.

import { GameSession, fmt, makeRng } from './rules/game-session.js';
import { SceneRenderer, VIEW_H, VIEW_W } from './render/scene-renderer.js';
import { CODEX_PAGES, drawCodex } from './render/codex-screen.js';
import { drawGameOver, drawPause, drawTitle } from './render/title-and-curtain-screens.js';
import { RecordsStore } from './rules/records-store.js';
import { BUMPERS, DROP_TARGETS, KICKBACK, MERIDIAN, ORRERY_INSERT, PLUNGER, RAMPS, SHOT_INSERTS, SWITCH } from './table/table-layout.js';
import { PHYSICS } from './physics/physics-world.js';
import { Effects } from './render/ball-and-effects.js';
import { MAJOR } from './render/celestial-resonance.js';
import { C } from './render/palette.js';
import { KeyboardControls } from './input/keyboard-controls.js';
import { SoundSynth } from './audio/sound-synth.js';
import { makeAutoplay, autoplayStep } from './demo/autoplay-player.js';
import { SCENARIOS } from './demo/screenshot-scenarios.js';

const ROUTE_C = { solar: C.solar, lunar: C.lunar, deep: C.deep };
/** Bumper identities: Mars a hot ember spark, Jupiter a broad banded double ring, Saturn pale gold. */
const PLANET_HIT = { mars: { spark: C.ember, ring: '#ff9a6a' }, jupiter: { spark: '#e8b27a', ring: C.solar }, saturn: { spark: '#f3e2a8', ring: '#e9d6a0' } };
/** Where each route sets the ball down, for local light. */
const ROUTE_END = { solar: RAMPS.solar.exit, lunar: RAMPS.lunar.cradle, deep: RAMPS.deep.exit };
/** Where each jackpot is collected. */
const JACKPOT_AT = { orrery: [SWITCH.x, SWITCH.y], telescope: RAMPS.telescope.apex, cradle: RAMPS.lunar.cradle, meridian: MERIDIAN.cradle };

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
const renderer = new SceneRenderer(dpr, params.get('cam') === 'top' ? 'top' : 'tilted');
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
/** The Codex plate shown, and the screen it was opened from. */
let codexPage = 0;
let codexFrom = 'title';
let acc = 0;
let last = performance.now();
let time = 0;

function startGame(practice = null) {
  session = new GameSession({ seed: (Date.now() & 0xffff) + 1, practice });
  effects.particles = [];
  effects.resonance.reset();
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
    // The big celebrations name the award themselves, so the small rising text stays out of their way.
    const hero = effects.resonance.react(c);
    if (hero && MAJOR.has(hero.tier)) {
      if (withSound) sound.crescendo(hero.tier);
      effects.align = { age: 0 };
    }
    switch (c.type) {
      case 'bumper': {
        const b = BUMPERS.find((x) => x.id === c.id);
        if (b) {
          // Level 1 of the hierarchy: local only, scaled by the real impact speed, one identity per planet.
          const k = Math.min(1, (c.speed ?? 400) / 900);
          const look = PLANET_HIT[b.planet];
          effects.sparks(b.x, b.y, look.spark, Math.round(6 + 12 * k), 180 + 240 * k);
          effects.flare(b.x, b.y, look.ring, b.r + 40 + 34 * k, 0.2);
          effects.ring(b.x, b.y, look.ring, b.r + 14 + 18 * k, 0.3);
          if (k > 0.6) effects.bang(1.4 * k);
          if (b.planet === 'jupiter') effects.ring(b.x, b.y, look.spark, b.r + 6, 0.22);
          if (c.v >= 750) effects.float(b.x, b.y - b.r - 10, `+${fmt(c.v)}`, look.ring);
        }
        break;
      }
      case 'shot': {
        const ins = SHOT_INSERTS[c.insert];
        if (ins) {
          // Level 2 (a named shot) and 3 (a combo): stronger with every link of the combo.
          const lv = c.level ?? 0;
          for (let i = 0; i <= Math.min(3, lv); i++) effects.ring(ins.x, ins.y, lv ? '#fff3d6' : C.brassHi, 34 + i * 16, 0.5 + i * 0.12);
          if (lv) effects.sparks(ins.x, ins.y, '#fff3d6', 8 + lv * 6, 260);
          const exit = c.insert === 'telescope' ? RAMPS.telescope.exit : null;
          if (exit) {
            effects.ring(exit[0], exit[1], C.teal, 44, 0.5);
            effects.beam([RAMPS.telescope.apex, exit], C.teal, 0.6);
          }
          const name = c.insert === 'leftOrbit' || c.insert === 'rightOrbit' ? 'ORBIT' : c.insert.toUpperCase();
          if (!hero) effects.float(ins.x, ins.y - 34, lv ? `COMBO ×${lv + 1}  +${fmt(c.v)}` : `${name}  +${fmt(c.v ?? 0)}`, lv ? '#fff3d6' : C.parchment, lv >= 2);
        }
        break;
      }
      case 'flipperHit': {
        // Ordinary: a quick spark where the flipper struck the ball; a hard strike adds light and a ring.
        if (c.x === undefined || c.speed < 500) break;
        const k = Math.min(1, c.speed / 2400);
        effects.sparks(c.x, c.y, '#fff3d6', Math.round(3 + 7 * k), 140 + 220 * k);
        if (k > 0.45) {
          effects.flare(c.x, c.y, '#ffe9b0', 28 + 40 * k, 0.16);
          effects.ring(c.x, c.y, '#fff3d6', 18 + 22 * k, 0.22);
        }
        break;
      }
      case 'sling':
        if (c.x !== undefined) {
          effects.sparks(c.x, c.y, C.solar, 7, 230);
          effects.flare(c.x, c.y, C.solar, 46, 0.18);
        }
        break;
      case 'standup':
      case 'drop':
        if (c.x !== undefined) {
          effects.sparks(c.x, c.y, C.brassHi, 6, 190);
          effects.flare(c.x, c.y, c.type === 'drop' ? C.rose : C.teal, 40, 0.2);
        }
        break;
      case 'bank': {
        // Target-bank completion: light runs up the three comets, then out to the kickback it armed.
        for (const t of DROP_TARGETS) {
          effects.flare(t.x, t.y, C.solar, 56, 0.45);
          effects.ring(t.x, t.y, '#fff3d6', 30, 0.5);
          effects.sparks(t.x, t.y, C.solar, 10, 260);
        }
        const mid = DROP_TARGETS[1];
        if (c.kickback) effects.beam([[mid.x, mid.y], [KICKBACK.x, KICKBACK.y - 64]], C.solar, 0.7);
        effects.float(mid.x, mid.y - 52, `COMET BANK  +${fmt(c.v)}`, '#ffe1a0', true);
        effects.bang(3);
        break;
      }
      case 'rampEnter':
        if (c.x !== undefined) {
          const col = c.id === 'telescopeMouth' ? C.teal : C.brassHi;
          effects.flare(c.x, c.y - 10, col, 96, 0.42);
          effects.ring(c.x, c.y - 6, '#ffffff', 42, 0.36);
          effects.ring(c.x, c.y - 6, col, 62, 0.46);
          effects.sparks(c.x, c.y - 6, col, 12, 240);
        }
        break;
      case 'route': {
        const [x, y] = ROUTE_END[c.route];
        const col = ROUTE_C[c.route];
        effects.ring(x, y, col, 54, 0.6);
        effects.sparks(x, y, col, c.route === 'deep' ? 16 : 10, 240);
        effects.beam([[SWITCH.x, SWITCH.y], [x, y]], col, 0.8);
        if (c.v) effects.float(x, y - 26, `${c.route.toUpperCase()} +${fmt(c.v)}`, col);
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
        effects.float(RAMPS.lunar.cradle[0] - 40, RAMPS.lunar.cradle[1] + 40, `MOON LOCK ${c.n}`, C.lunar, true);
        effects.screenFlash(C.lunar, 0.3);
        break;
      case 'jackpot': {
        // Levels 5 and 6: the jackpot in gold, the super jackpot in layered gold and eclipse rose.
        const [x, y] = c.where === 'deep' ? RAMPS.deep.exit : JACKPOT_AT[c.where] ?? [ORRERY_INSERT.x, ORRERY_INSERT.y];
        const sup = c.tier === 'super';
        const gold = '#ffd65a';
        effects.ring(x, y, '#ffffff', sup ? 140 : 90, sup ? 1.1 : 0.7);
        effects.ring(x, y, gold, sup ? 100 : 60, 0.9);
        if (sup) for (let i = 0; i < 3; i++) effects.ring(ORRERY_INSERT.x, ORRERY_INSERT.y, i % 2 ? '#ff8fb1' : gold, 90 + i * 45, 1 + i * 0.3);
        effects.sparks(x, y, gold, sup ? 60 : 30, sup ? 460 : 380);
        if (!hero) effects.float(x, y - 20, `${sup ? 'SUPER JACKPOT' : c.tier === 'phoenix' ? 'PHOENIX JACKPOT' : 'JACKPOT'}  ${fmt(c.v ?? 0)}`, sup ? '#ffe9a0' : '#ffffff', true);
        effects.screenFlash(sup ? '#ff8fb1' : gold, sup ? 0.9 : 0.35);
        effects.bang(sup ? 9 : 6);
        break;
      }
      case 'latch':
        effects.ring(MERIDIAN.cradle[0], MERIDIAN.cradle[1] + 27, '#ffd65a', 26 + c.n * 8, 0.45);
        effects.sparks(MERIDIAN.cradle[0], MERIDIAN.cradle[1] + 27, '#ffd65a', 6 * c.n, 180);
        break;
      case 'meridianCaught':
        effects.ring(...MERIDIAN.cradle, '#fff3d6', 70, 0.7);
        effects.sparks(...MERIDIAN.cradle, '#ffd65a', 26, 300);
        effects.bang(3);
        break;
      case 'meridianRelease':
        effects.ring(...MERIDIAN.cradle, c.route === 'surge' ? C.solar : C.lunar, 56, 0.5);
        break;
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
          ['solar', 'lunar', 'deep'].forEach((r, i) => effects.ring(ORRERY_INSERT.x, ORRERY_INSERT.y, ROUTE_C[r], 80 + i * 26, 1 + i * 0.25));
          effects.ring(ORRERY_INSERT.x, ORRERY_INSERT.y, '#fff3c9', 160, 1.6);
          effects.align = { age: 0 };
          if (!hero) effects.float(ORRERY_INSERT.x, ORRERY_INSERT.y - 96, `SYZYGY  +${fmt(c.v ?? 0)}`, '#fff3c9', true);
        } else if (c.name === 'multiball') {
          const [x, y] = RAMPS.lunar.cradle;
          for (let i = 0; i < 3; i++) effects.ring(x, y, C.lunar, 50 + i * 30, 0.6 + i * 0.25);
          effects.flare(x, y, '#ffffff', 130, 0.45);
          effects.flare(x, y, C.lunar, 200, 0.7);
          effects.sparks(x, y, C.lunar, 48, 420);
          // The release: light runs from the cradle down to the plunger lane where the third ball is served.
          effects.beam([[x, y], [PLUNGER.x, 300], [PLUNGER.x, 560]], C.lunar, 0.9);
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
    if (code === 'KeyC') renderer.toggleCamera();
    if (state === 'codex') {
      if (code === 'KeyH' || code === 'Escape') state = codexFrom;
      else if (code === 'ArrowLeft' || code === 'ArrowRight') codexPage = (codexPage + (code === 'ArrowLeft' ? CODEX_PAGES.length - 1 : 1)) % CODEX_PAGES.length;
      else if (PRACTICE[code]) codexPage = Number(code.slice(5)) - 1;
    } else if (code === 'KeyH' && (state === 'title' || state === 'paused')) {
      codexFrom = state;
      codexPage = 0;
      state = 'codex';
    } else if (state === 'title') {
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
    wasRecord = session.practice ? false : records.submit(session.score, session.tally.restored.size);
    if (!session.practice) records.addToAtlas(session.tally);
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
  if (state === 'codex') {
    drawCodex(ctx, codexPage, renderer, session, effects, time);
    return;
  }
  renderer.draw(ctx, session, effects, time, records);
  if (state === 'title') drawTitle(ctx, time, records, titleChoice);
  else if (state === 'paused') drawPause(ctx);
  else if (state === 'over') drawGameOver(ctx, session, records, time, wasRecord);
}

/** ?shot=<name>: replay a recorded demo game to its moment and hold that frame. */
function runScenario(name) {
  // ?shot=replay&seed=N&until=T replays any seeded demo game to a moment (used to pick screenshots).
  const sc = name === 'replay' ? { seed: Number(params.get('seed')), until: Number(params.get('until')), practice: params.get('practice') } : SCENARIOS[name];
  if (!sc) return false;
  session = new GameSession({ seed: sc.seed, practice: sc.practice ?? null });
  session.demo = true;
  effects.rand = makeRng(sc.seed * 7 + 3);
  const bot = makeAutoplay(makeRng(sc.seed * 99));
  const steps = Math.round(sc.until * PHYSICS.hz);
  // Longer than the full-celebration cooldown plus the longest plate, so a held frame shows exactly
  // what the live game would at that moment.
  const tail = Math.round(8 * PHYSICS.hz);
  for (let i = 0; i < steps; i++) {
    autoplayStep(session, bot, DT);
    if (i >= steps - tail) {
      present(session.cues, false);
      if (i % 12 === 0) effects.update(12 * DT, session.machine.world.balls);
    }
    session.cues = [];
    if (session.over) break;
  }
  state = session.over ? 'over' : 'shot';
  // ?codex=1..3 holds that Codex plate over the replayed moment.
  const plate = Number(params.get('codex') ?? sc.codex);
  if (plate) {
    codexPage = Math.max(0, Math.min(CODEX_PAGES.length - 1, plate - 1));
    state = 'codex';
  }
  time = session.time;
  draw();
  // Review tooling (tools/record-clip.mjs): continue the same replay in small steps, one frame each.
  // The frames are the engine's own state; nothing is composited.
  window.__advance = (sec) => {
    const n = Math.round(sec * PHYSICS.hz);
    for (let i = 0; i < n && !session.over; i++) {
      autoplayStep(session, bot, DT);
      present(session.cues, false);
      session.cues = [];
    }
    effects.update(sec, session.machine.world.balls);
    time = session.time;
    draw();
    return session.time;
  };
  window.__shotReady = true;
  return true;
}

/** ?shot=timeline&seed=N&until=T: the cue stream of a replay, for finding moments to review. */
window.__timeline = (seed, until, practice = null) => {
  const s = new GameSession({ seed, practice });
  s.demo = true;
  const b = makeAutoplay(makeRng(seed * 99));
  const out = [];
  for (let i = 0, n = Math.round(until * PHYSICS.hz); i < n && !s.over; i++) {
    autoplayStep(s, b, DT);
    for (const c of s.cues) out.push({ t: Math.round(s.time * 1000) / 1000, k: c.type, d: c.id ?? c.name ?? c.insert ?? c.where ?? c.route ?? c.tier ?? null, v: c.v ?? null, s: c.speed ?? null, l: c.level ?? null, tier: c.tier ?? null });
    s.cues = [];
  }
  return out;
};

// Read-only handle for the runtime checks in tools/verify-runtime.mjs.
window.__game = { state: () => state, session: () => session, audio: () => sound.ctx?.state ?? 'none', reducedMotion: () => effects.reduced };

window.addEventListener('error', (e) => {
  window.__shotError = e.message;
});
if (!(shot && runScenario(shot))) requestAnimationFrame(frame);
