import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../game/src/rules/game-session.js';
import { HOUSE_RECORDS, POINT_SOURCES, nextHouseRecord } from '../game/src/rules/scoring.js';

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
