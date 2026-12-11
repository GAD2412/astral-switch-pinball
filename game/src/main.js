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
import { Effects, breakdown } from './render/ball-and-effects.js';
import { MAJOR } from './render/celestial-resonance.js';
import { C } from './render/palette.js';
import { STABILIZE_SAVE } from './rules/meridian.js';
import { SCORE } from './rules/scoring.js';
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
const renderer = new SceneRenderer(dpr, ['top', 'close'].includes(params.get('cam')) ? params.get('cam') : 'tilted');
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
  effects.wakes = [];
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
  // A jackpot paid by the same shot names the moment; the shot's own popup would only cover it.
  const paid = cues.some((c) => c.type === 'jackpot');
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
          // Local only, scaled by the real impact speed, one material per planet.
          const k = Math.min(1, Math.max(0, ((c.speed ?? 400) - 150) / 750));
          const angle = Math.atan2(c.ny ?? c.y - b.y, c.nx ?? c.x - b.x);
          const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
          const look = PLANET_HIT[b.planet];
          // The contact is on the skirt facing the ball; the globe above it takes the light.
          effects.impact(b.planet, { x: b.x + cos * (b.r + 3), y: b.y - 8 + sin * (b.r + 3), cx: b.x, cy: b.y - 22, r: b.r, angle, k });
          effects.struck.set(b.id, { angle, k, age: 0 });
          effects.sparks(b.x + cos * (b.r + 3), b.y - 8 + sin * (b.r + 3), look.spark, Math.round(4 + 10 * k), 200 + 260 * k, angle, b.planet === 'mars' ? 500 : 0);
          if (k > 0.6) effects.bang(1.4 * k);
          // The score lifts off the far side of the planet, clear of the ball that earned it.
          if (c.v >= 100) effects.float(b.x - (cos >= 0 ? 1 : -1) * (b.r + 12), b.y - b.r - 22, `+${fmt(c.v)}`, look.ring);
        }
        break;
      }
      case 'shot': {
        effects.made.set(c.insert, 0);
        const ins = SHOT_INSERTS[c.insert];
        if (ins) {
          // Level 2 (a named shot) and 3 (a combo): stronger with every link of the combo.
          const lv = c.level ?? 0;
          effects.ring(ins.x, ins.y, lv ? '#fff3d6' : C.brassHi, 34 + Math.min(3, lv) * 7, 0.5);
          if (lv) effects.sparks(ins.x, ins.y, '#fff3d6', 8 + lv * 6, 260);
          const exit = c.insert === 'telescope' ? RAMPS.telescope.exit : null;
          if (exit) {
            effects.ring(exit[0], exit[1], C.teal, 44, 0.5);
            effects.beam([RAMPS.telescope.apex, exit], C.teal, 0.6);
          }
          const name = c.insert === 'leftOrbit' || c.insert === 'rightOrbit' ? 'ORBIT' : c.insert.toUpperCase();
          const how = breakdown(c);
          if (!hero && !paid) effects.float(ins.x, ins.y - 34, lv ? `COMBO ×${lv + 1}  +${fmt(c.v)}` : `${name}  +${fmt(c.v ?? 0)}`, lv ? '#fff3d6' : C.parchment, lv >= 2 || !!how, how);
        }
        break;
      }
      case 'flipperHit': {
        // Ordinary: sparks where the flipper met the ball; the harder the strike, the more of both.
        if (c.x === undefined || c.speed < 500) break;
        const k = Math.min(1, (c.speed - 500) / 1900);
        const angle = Math.atan2(c.ny ?? -1, c.nx ?? 0);
        const away = Math.atan2(c.vy, c.vx);
        const [x, y] = [c.x - Math.cos(angle) * PHYSICS.ballRadius, c.y - Math.sin(angle) * PHYSICS.ballRadius];
        effects.impact('flipper', { x, y, angle, out: away, k });
        effects.sparks(x, y, '#ffe6b8', Math.round(3 + 11 * k), 220 + 360 * k, away);
        break;
      }
      case 'sling':
      case 'standup':
      case 'drop': {
        if (c.x === undefined) break;
        const angle = Math.atan2(c.ny ?? c.vy ?? -1, c.nx ?? c.vx ?? 0);
        const [x, y] = [c.x - Math.cos(angle) * PHYSICS.ballRadius, c.y - Math.sin(angle) * PHYSICS.ballRadius];
        const color = c.type === 'sling' ? C.solar : c.type === 'drop' ? C.rose : C.teal;
        const k = Math.min(1, (c.speed ?? 500) / 1100);
        effects.impact(c.type === 'sling' ? 'sling' : 'tap', { x, y, angle, color, k });
        effects.sparks(x, y, color, Math.round(3 + 5 * k), 200 + 120 * k, angle);
        break;
      }
      case 'orbit':
        effects.follow(c.x, c.y, c.side === 'left' ? C.lunar : '#9fe8ff', { life: 1.1, back: true });
        break;
      case 'bank': {
        // Target-bank completion: light runs up the three comets, then out to the kickback it armed.
        DROP_TARGETS.forEach((t, i) => {
          effects.impact('tap', { x: t.x, y: t.y, angle: Math.PI, color: C.solar, k: 1 }, i * 0.09);
          effects.flare(t.x, t.y, C.solar, 56, 0.3 + i * 0.12);
          effects.sparks(t.x, t.y, C.solar, 7, 260, Math.PI);
        });
        const mid = DROP_TARGETS[1];
        if (c.kickback) effects.beam([[mid.x, mid.y], [KICKBACK.x, KICKBACK.y - 64]], C.solar, 0.7);
        effects.float(mid.x, mid.y - 52, `COMET BANK  +${fmt(c.v)}`, '#ffe1a0', true);
        effects.bang(3);
        break;
      }
      case 'rampEnter':
        if (c.x !== undefined) {
          // The mouth answers, then the ramp's own wires light behind the ball that is climbing it.
          const col = c.id === 'telescopeMouth' ? C.teal : C.brassHi;
          effects.flare(c.x, c.y - 10, col, 96, 0.42);
          effects.impact('tap', { x: c.x, y: c.y - 6, angle: -Math.PI / 2, color: col, k: 1 });
          effects.sparks(c.x, c.y - 6, col, 10, 300, -Math.PI / 2);
          effects.follow(c.x, c.y, col, { life: 1.6, rails: 9 });
        }
        break;
      case 'route': {
        const [x, y] = ROUTE_END[c.route];
        const col = ROUTE_C[c.route];
        effects.ring(x, y, col, 54, 0.6);
        effects.sparks(x, y, col, c.route === 'deep' ? 16 : 10, 240);
        if (c.v) effects.float(x, y - 26, `${c.route.toUpperCase()} +${fmt(c.v)}`, col, false, breakdown(c));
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
        effects.follow(SWITCH.x, SWITCH.y, { solar: C.solar, lunar: C.lunar, deep: C.deep }[c.route], { life: 1.5, rails: 9 });
        effects.sparks(SWITCH.x, SWITCH.y, { solar: C.solar, lunar: C.lunar, deep: C.deep }[c.route], 18, 300);
        effects.ring(SWITCH.x, SWITCH.y, C.brassHi, 60, 0.5);
        break;
      case 'lock':
        effects.ring(RAMPS.lunar.cradle[0], RAMPS.lunar.cradle[1], C.lunar, 70, 0.8);
        effects.float(RAMPS.lunar.cradle[0] - 40, RAMPS.lunar.cradle[1] + 40, `MOON LOCK ${c.n}`, C.lunar, true);
        break;
      case 'jackpot': {
        // Levels 5 and 6: the jackpot in gold, the super jackpot in layered gold and eclipse rose.
        const [x, y] = c.where === 'deep' ? RAMPS.deep.exit : JACKPOT_AT[c.where] ?? [ORRERY_INSERT.x, ORRERY_INSERT.y];
        const sup = c.tier === 'super';
        const gold = '#ffd65a';
        effects.sparks(x, y, gold, sup ? 60 : 30, sup ? 460 : 380);
        if (!hero) effects.float(x, y - 20, `${sup ? 'SUPER JACKPOT' : c.tier === 'phoenix' ? 'PHOENIX JACKPOT' : 'JACKPOT'}  ${fmt(c.v ?? 0)}`, sup ? '#ffe9a0' : '#ffffff', true, breakdown(c));
        effects.bang(sup ? 9 : 6);
        break;
      }
      case 'latch':
        effects.ring(MERIDIAN.cradle[0], MERIDIAN.cradle[1] + 27, '#ffd65a', 26 + c.n * 8, 0.45);
        effects.sparks(MERIDIAN.cradle[0], MERIDIAN.cradle[1] + 27, '#ffd65a', 6 * c.n, 180);
        break;
      case 'meridianCaught':
        effects.made.set('center', 0);
        effects.ring(...MERIDIAN.cradle, '#fff3d6', 70, 0.7);
        effects.sparks(...MERIDIAN.cradle, '#ffd65a', 26, 300);
        effects.bang(3);
        break;
      case 'meridianRelease':
        effects.follow(...MERIDIAN.cradle, c.route === 'surge' ? C.solar : C.lunar, { life: 1.4 });
        effects.ring(...MERIDIAN.cradle, c.route === 'surge' ? C.solar : C.lunar, 56, 0.5);
        // The consequence of the choice, said where it was made.
        if (c.route === 'surge') effects.float(MERIDIAN.cradle[0], 520, 'SURGE TAKEN', C.solar, true, `jackpot ${fmt(SCORE.meridianJackpot)} · hit a ramp or orbit`);
        else effects.float(MERIDIAN.cradle[0], 520, 'STABILIZED', C.lunar, true, `${STABILIZE_SAVE} s ball save · kickback lit`);
        break;
      case 'constellation':
        effects.bang(5);
        break;
      case 'event':
        effects.bang(4);
        if (c.name === 'syzygy') {
          effects.align = { age: 0 };
          if (!hero) effects.float(ORRERY_INSERT.x, ORRERY_INSERT.y - 96, `SYZYGY  +${fmt(c.v ?? 0)}`, '#fff3c9', true);
        } else if (c.name === 'multiball') {
          const [x, y] = RAMPS.lunar.cradle;
          effects.sparks(x, y, C.lunar, 48, 420);
          // The release: light runs from the cradle down to the plunger lane where the third ball is served.
          effects.beam([[x, y], [PLUNGER.x, 300], [PLUNGER.x, 560]], C.lunar, 0.9);
        } else if (c.name === 'radiant') {
          effects.sparks(ORRERY_INSERT.x, ORRERY_INSERT.y, C.solar, 30, 300);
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
      // Effects age at the live game's 60 frames a second, so trails are the ones a player sees.
      if (i % 12 === 11 || i === n - 1) effects.update(((i % 12) + 1) * DT, session.machine.world.balls);
    }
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
