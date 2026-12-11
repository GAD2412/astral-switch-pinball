import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../game/src/rules/game-session.js';
import { HOUSE_RECORDS, POINT_SOURCES, nextHouseRecord } from '../game/src/rules/scoring.js';
import { Effects, breakdown, lastSweep } from '../game/src/render/ball-and-effects.js';

test('every scored point is listed under one source on the results card', () => {
  const s = new GameSession({ seed: 1 });
  s.add(100);
  s.add(200, 2, 'shots');
  s.add(500, 1, 'jackpots');
  const p = s.tally.points;
  assert.deepEqual(Object.keys(p), POINT_SOURCES.map(([k]) => k));
  assert.equal(Object.values(p).reduce((a, b) => a + b, 0), s.score);
});

test('the score to beat is the next house record, then none', () => {
  assert.equal(nextHouseRecord(0), HOUSE_RECORDS[0]);
  assert.equal(nextHouseRecord(HOUSE_RECORDS[0].score), HOUSE_RECORDS[1]);
  assert.equal(nextHouseRecord(HOUSE_RECORDS.at(-1).score), null);
});

test('a popup breakdown is built from the scoring cue and adds up to what was paid', () => {
  assert.equal(breakdown({ v: 5000, base: 5000 }), '');
  assert.equal(breakdown({ v: 10000, base: 20000, mult: 0.5 }), '');
  assert.equal(breakdown({ v: 40000, base: 20000, mult: 2 }), '20,000 × 2');
  assert.equal(breakdown({ v: 25000, base: 20000, combo: 5000 }), '20,000 + 5,000 COMBO');
  const s = new GameSession({ seed: 7 });
  s.radiant = 5;
  const before = s.score;
  s.onMajorShot('ramp', 'telescope');
  const cue = s.cues.find((c) => c.type === 'shot');
  assert.equal(cue.v, Math.round(cue.base * cue.mult) + cue.combo);
  const others = s.cues.filter((c) => c.type !== 'shot' && c.v).reduce((a, c) => a + c.v, 0);
  assert.equal(s.score - before, cue.v + others);
});

test('trails and sparks stay bounded, and a trail follows real ball positions only', () => {
  const fx = new Effects();
  const ball = { id: 1, active: true, x: 0, y: 0, vx: 900, vy: 0, r: 9 };
  for (let i = 0; i < 40; i++) fx.update(1 / 60, [Object.assign(ball, { x: i })]);
  assert.deepEqual(fx.trails.get(1).map((p) => p[0]), [24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]);
  for (let i = 0; i < 100; i++) fx.sparks(0, 0, '#fff', 20, 200, 0);
  assert.equal(fx.particles.length, 360);
  assert.ok(fx.particles.every((p) => p.vx > 0 && Math.abs(Math.atan2(p.vy, p.vx)) <= 0.75));
});

test('path light keeps the sweep of a shot and drops the bounce before it', () => {
  const bounce = [[0, 0], [10, 10], [20, 20], [30, 10], [40, 0], [50, -10]];
  assert.deepEqual(lastSweep(bounce), [[20, 20], [30, 10], [40, 0], [50, -10]]);
});
