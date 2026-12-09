// V2 rules and physics checks on the real engine: kickback, outlane geometry, the second-lock
// multiball, jackpot repeat guard, event overlap, restoration gifts, mission text.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAYER_FLOOR, PHYSICS, makeBall } from '../game/src/physics/physics-world.js';
import { GameSession } from '../game/src/rules/game-session.js';
import { CONSTELLATIONS } from '../game/src/rules/constellations.js';
import { SCORE } from '../game/src/rules/scoring.js';
import { buildTableShapes } from '../game/src/table/table-layout.js';
import { playSeed } from '../tools/drain-metrics.mjs';

const DT = 1 / PHYSICS.hz;

function emptySession(seed = 1) {
  const s = new GameSession({ seed });
  for (const b of [...s.machine.world.balls]) s.machine.world.removeBall(b);
  return s;
}

/** Drop a ball down the left outlane and run `seconds`; returns the ball and the highest it got after passing y 640. */
function outlaneBall(s, seconds = 2.5) {
  const b = makeBall(24, 640, LAYER_FLOOR);
  b.vy = 300;
  b.life = 'playfield';
  s.machine.world.addBall(b);
  let top = 999;
  let below = false;
  for (let i = 0; i < seconds * PHYSICS.hz; i++) {
    s.step(DT);
    if (b.y > 680) below = true;
    if (below && b.active) top = Math.min(top, b.y);
  }
  b.top = top;
  return b;
}

test('Comet Kickback: lit, it throws the ball back into play once; unlit, the outlane drains', () => {
  const lit = emptySession();
  lit.kickback = true;
  const saved = outlaneBall(lit);
  assert.ok(saved.top < 540 && saved.x > 40, 'thrown back up the outlane and out over the divider post');
  assert.equal(lit.kickback, false, 'used up');
  assert.equal(saved.kickedBack, true);

  const unlit = emptySession();
  const lost = outlaneBall(unlit);
  assert.ok(!lost.active, 'unlit outlane drains');
});

test('Comet Kickback never fires twice for the same ball, even relit', () => {
  const s = emptySession();
  s.kickback = true;
  const b = makeBall(24, 640, LAYER_FLOOR);
  b.vy = 300;
  b.life = 'playfield';
  b.kickedBack = true;
  s.machine.world.addBall(b);
  for (let i = 0; i < 2.5 * PHYSICS.hz; i++) s.step(DT);
  assert.ok(!b.active, 'a ball already kicked back drains');
  assert.equal(s.kickback, true, 'the lit kickback stays for the next ball');
});

test('clearing the Comet bank lights the kickback', () => {
  const s = new GameSession({ seed: 2 });
  s.onCometBank();
  assert.equal(s.kickback, true);
});

test('outlane mouths stay open: attract-mode games still lose balls down the outlanes', () => {
  const rows = [1, 2, 3, 4].map((seed) => playSeed(seed, 2400));
  assert.ok(rows.reduce((t, r) => t + r.outlane, 0) > 0, 'drain risk is still there');
});

test('jackpot repeat guard: the same jackpot shot inside the window pays half', () => {
  const s = new GameSession({ seed: 4 });
  s.multiball = true;
  const before = s.score;
  s.jackpot('cradle');
  const first = s.score - before;
  s.time += 1;
  const mid = s.score;
  s.jackpot('cradle');
  assert.equal(s.score - mid, first / 2);
  assert.equal(first, SCORE.jackpot);
});

test('Eclipse lit during multiball waits and starts when multiball ends', () => {
  const s = new GameSession({ seed: 5 });
  s.multiball = true;
  for (const n of ['deep1', 'deep2', 'syzygy']) s.progress.light('eclipseGate', n, 0);
  s.checkEclipse();
  assert.equal(s.eclipse, 0);
  assert.equal(s.eclipsePending, true);
  s.multiball = false;
  s.step(DT);
  assert.ok(s.eclipse > 0, 'Eclipse started after multiball');
});

test('restoration gifts change later play through existing mechanisms', () => {
  const s = new GameSession({ seed: 6 });
  const restore = (id) => {
    const c = CONSTELLATIONS.find((x) => x.id === id);
    for (const n of c.nodes) s.progress.light(id, n, 0);
  };
  restore('navigator');
  restore('solarPhoenix');
  s.kickback = false;
  s.startBall();
  assert.equal(s.ballSave, 12, 'Navigator: longer ball save');
  assert.equal(s.kickback, true, 'Solar Phoenix: kickback relit each ball');

  restore('brokenCompass');
  s.machine.switch.reset('solar');
  s.onCompass('compassS');
  for (let i = 0; i < PHYSICS.hz; i++) s.step(DT);
  assert.equal(s.machine.switch.pendingRoute(), 'deep', 'Broken Compass: S selects Deep');

  restore('twinMoons');
  s.multiball = true;
  const before = s.score;
  s.jackpot('orrery');
  assert.equal(s.score - before, SCORE.jackpot * 2, 'Twin Moons: jackpots double');
  for (const c of CONSTELLATIONS) assert.ok(c.gift, `${c.id} names its gift`);
});

test('mission text follows the state', () => {
  const s = new GameSession({ seed: 8 });
  assert.equal(s.nextGoal().title, 'THE NAVIGATOR');
  for (const n of ['orbit', 'orrery', 'telescope']) s.progress.light('navigator', n, 0);
  s.machine.switch.reset('solar');
  assert.equal(s.nextGoal().title, 'TURN TO LUNAR');
  s.machine.switch.reset('lunar');
  assert.equal(s.nextGoal().title, 'LOCK A MOON');
  s.multiball = true;
  assert.equal(s.nextGoal().title, 'JACKPOTS LIT');
});

test('every physical shape is finite and inside the cabinet', () => {
  const { walls, circles } = buildTableShapes();
  for (const w of walls) for (const v of [w.ax, w.ay, w.bx, w.by]) assert.ok(Number.isFinite(v) && v >= -1 && v <= 800);
  for (const c of circles) assert.ok(c.x > 0 && c.x < 560 && c.y > 0 && c.y < 790);
});

test('Node regression cohort: balls last and multiball is reachable (Node numbers, never compared with Chrome)', () => {
  const rows = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => playSeed(seed, 2400));
  const lives = rows.flatMap((r) => r.lives).sort((a, b) => a - b);
  const median = lives[Math.floor(lives.length / 2)];
  assert.ok(median > 30, `median ball life ${median.toFixed(1)} s`);
  assert.ok(rows.some((r) => r.firstLock !== null), 'some game locks a moon');
  for (const r of rows) assert.ok(r.time < 2400, 'every game ends');
});
