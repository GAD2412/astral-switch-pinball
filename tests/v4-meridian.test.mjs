// V4 Meridian Gate: it opens only for earned shots, takes a real ball through a real opening,
// gives two different returns, and never moves into a ball.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PHYSICS, LAYER_FLOOR, makeBall } from '../game/src/physics/physics-world.js';
import { GameSession } from '../game/src/rules/game-session.js';
import { CHOICE_ARM, CHOICE_TIME, LATCHES, SURGE_TIME } from '../game/src/rules/meridian.js';
import { SCORE } from '../game/src/rules/scoring.js';
import { shotGuide } from '../game/src/rules/shot-guidance.js';
import { MERIDIAN } from '../game/src/table/table-layout.js';

const dt = 1 / PHYSICS.hz;
const run = (s, seconds) => { for (let t = 0; t < seconds; t += dt) s.step(dt); };

/** A game with an empty table: the served ball is taken off so each test places its own. */
function emptyGame() {
  const s = new GameSession({ seed: 3 });
  for (const b of [...s.machine.world.balls]) s.machine.world.removeBall(b);
  s.skillArmed = false;
  return s;
}

function shoot(s, x = 269, y = 420, vy = -900) {
  const b = makeBall(x, y, LAYER_FLOOR);
  b.vy = vy;
  b.life = 'playfield';
  s.machine.world.addBall(b);
  return b;
}

function openGate(s) {
  for (const id of ['leftOrbit', 'orrery', 'telescope']) s.meridian.onShot(id);
  run(s, 1);
  assert.equal(s.machine.meridian.isOpen(), true);
}

/** Open, shoot through, and wait for the catch. */
function catchBall(s) {
  openGate(s);
  const b = shoot(s);
  run(s, 0.1);
  assert.equal(s.machine.meridian.ball, b);
  assert.equal(b.active, false);
  return b;
}

test('three different major shots open it; a repeat does not count', () => {
  const s = emptyGame();
  s.meridian.onShot('orrery');
  s.meridian.onShot('orrery');
  s.meridian.onShot('leftOrbit');
  run(s, 1);
  assert.equal(s.meridian.latches.size, LATCHES - 1);
  assert.equal(s.machine.meridian.isOpen(), false);
  s.meridian.onShot('rightOrbit');
  run(s, 1);
  assert.equal(s.machine.meridian.isOpen(), true);
});

test('shut, the doors turn a centre shot back', () => {
  const s = emptyGame();
  const b = shoot(s);
  run(s, 0.15);
  assert.equal(s.machine.meridian.ball, null);
  assert.ok(b.y > MERIDIAN.peak[1], `ball stayed below the doors (y ${b.y.toFixed(0)})`);
});

test('a follow-through press does not choose; STABILIZE returns the ball down the left inlane with its rewards', () => {
  const s = emptyGame();
  const b = catchBall(s);
  assert.equal(s.score, SCORE.meridianEntry);
  s.flip('right', true);
  s.flip('right', false);
  assert.equal(s.meridian.choosing(), true, 'a press inside the arming time is ignored');
  run(s, CHOICE_ARM + 0.05);
  const crossed = [];
  const handle = s.handle.bind(s);
  s.handle = (e) => { if (e.type === 'cross') crossed.push(e.id); handle(e); };
  // Holding the choosing flipper up is how a player takes the ball under control.
  s.flip('left', true);
  assert.equal(s.meridian.choosing(), false);
  assert.equal(s.kickback, true);
  assert.ok(s.ballSave >= 10);
  run(s, 2.5);
  assert.ok(crossed.includes('inlaneL'), `came down the left inlane (crossed ${crossed.join(',')})`);
  assert.equal(b.active, true);
  assert.ok(b.x < 264 && b.y > 600 && Math.hypot(b.vx, b.vy) < 60, `cradled on the left flipper (x ${b.x.toFixed(0)}, y ${b.y.toFixed(0)})`);
});

test('no choice means STABILIZE', () => {
  const s = emptyGame();
  catchBall(s);
  run(s, CHOICE_TIME + 0.1);
  assert.equal(s.meridian.choosing(), false);
  assert.equal(s.meridian.surge, 0);
  assert.equal(s.kickback, true);
});

test('SURGE launches to the lanes, needs a charging shot, and pays only through the gate again', () => {
  const s = emptyGame();
  const b = catchBall(s);
  run(s, CHOICE_ARM + 0.05);
  s.flip('right', true);
  s.flip('right', false);
  assert.ok(s.meridian.surge > 0);
  run(s, 0.7);
  assert.equal(b.active, true);
  assert.ok(b.y < 250, `delivered to the top of the table (y ${b.y.toFixed(0)})`);
  assert.equal(s.machine.meridian.isOpen(), false, 'shut until a shot charges it');
  s.meridian.onShot('orrery');
  assert.equal(s.meridian.pot, SCORE.meridianJackpot);
  s.meridian.onShot('telescope');
  assert.equal(s.meridian.pot, SCORE.meridianJackpot + SCORE.meridianPotStep);
  assert.equal(shotGuide(s).shots.center.state, 'jackpot');
  s.machine.world.removeBall(b);
  run(s, 1);
  assert.equal(s.machine.meridian.isOpen(), true, 'doors stay open for the surge');
  const before = s.score;
  shoot(s);
  run(s, 0.1);
  assert.equal(s.score - before, SCORE.meridianJackpot + SCORE.meridianPotStep);
  assert.equal(s.tally.meridian, 1);
  assert.equal(s.meridian.surge, 0);
});

test('an unused surge fades and the doors shut', () => {
  const s = emptyGame();
  catchBall(s);
  run(s, CHOICE_ARM + 0.05);
  s.flip('right', true);
  run(s, 0.7);
  s.meridian.onShot('orrery');
  // Keep one ball in play, held still away from the gate, so the surge clock runs.
  const b = s.machine.meridian.world.balls.find((x) => x.active);
  for (let t = 0; t < SURGE_TIME + 0.5; t += dt) { b.x = 400; b.y = 300; b.vx = 0; b.vy = 0; b.stillFor = 0; s.step(dt); }
  assert.equal(s.meridian.surge, 0);
  run(s, 0.2);
  assert.equal(s.machine.meridian.isOpen(), false);
});

test('doors and targets never move into a ball', () => {
  const s = emptyGame();
  openGate(s);
  const leaf = s.machine.meridian.leaves[0].w;
  const openX = leaf.ax;
  const b = shoot(s, 240, 380, 0);
  s.multiball = true; // asks the gate to shut
  for (let i = 0; i < 30; i++) { b.x = 240; b.y = 380; b.vx = 0; b.vy = 0; s.step(dt); }
  assert.equal(s.machine.meridian.isOpen(), true, 'waits while a ball is in the way');
  assert.equal(leaf.ax, openX);
  b.x = 100; b.y = 300;
  run(s, 0.05);
  assert.equal(s.machine.meridian.isOpen(), false);
});

test('multiball and the finale keep it shut; a new game resets it', () => {
  const s = emptyGame();
  s.multiball = true;
  for (const id of ['leftOrbit', 'orrery', 'telescope']) s.meridian.onShot(id);
  shoot(s, 100, 300, 0);
  run(s, 0.8);
  assert.equal(s.machine.meridian.isOpen(), false);
  s.newGame();
  assert.equal(s.meridian.latches.size, 0);
  assert.equal(s.machine.meridian.isOpen(), false);
});

test('the Codex states the rules’ own numbers', async () => {
  const { drawCodex } = await import('../game/src/render/codex-screen.js');
  const texts = [];
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : (...a) => { if (k === 'fillText') texts.push(String(a[0])); return k === 'measureText' ? { width: 10 } : grad; }),
    set: (t, k, v) => ((t[k] = v), true),
  });
  for (const page of [1, 2]) drawCodex(ctx, page);
  const all = texts.join('');
  for (const v of [SCORE.finale, SCORE.meridianJackpot, SCORE.syzygy[3]]) assert.ok(all.includes(v.toLocaleString('en-US')), `${v} shown`);
});
