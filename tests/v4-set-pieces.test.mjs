// Set pieces: each special event gets its own, the larger keeps the stage while one more waits,
// the sky layer is cut away round the balls, and none of it outlives its time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Resonance } from '../game/src/render/celestial-resonance.js';
import { PIECES, pieceFor } from '../game/src/render/set-pieces.js';

const event = (name) => ({ type: 'event', name });

test('every special event has a piece of its own; ordinary cues have none', () => {
  const cues = [
    ...['multiball', 'radiant', 'eclipse', 'syzygy', 'finale', 'finaleWon'].map(event),
    { type: 'jackpot' }, { type: 'jackpot', tier: 'phoenix' }, { type: 'jackpot', tier: 'super' },
    { type: 'constellation', id: 'twinMoons' },
  ];
  // `resonance` is staged by the full combo celebration itself, not by a cue of its own.
  assert.deepEqual([...cues.map((c) => pieceFor(c).kind), 'resonance'].sort(), Object.keys(PIECES).sort());
  for (const c of [{ type: 'bumper' }, { type: 'shot', level: 2 }, event('skill'), { type: 'constellation', id: 'nope' }]) assert.equal(pieceFor(c), null);
});

test('the larger piece keeps the stage, one more waits, a jackpot never queues', () => {
  const r = new Resonance();
  r.react({ type: 'constellation', id: 'solarPhoenix' });
  r.react({ type: 'jackpot', tier: 'phoenix' });
  assert.equal(r.piece.kind, 'phoenix');
  assert.equal(r.waiting.kind, 'constellation');
  r.react({ type: 'jackpot' });
  assert.equal(r.waiting.kind, 'constellation');
  r.update(PIECES.phoenix.dur);
  assert.equal(r.piece.kind, 'constellation');
  r.update(PIECES.constellation.dur);
  assert.equal(r.piece, null);
  r.react(event('finale'));
  r.reset();
  assert.equal(r.piece, null);
});

test('the sky layer is clipped round every floor ball before anything is painted', () => {
  const log = [];
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => (log.push([k, a]), k === 'measureText' ? { width: 10 } : grad)), set: (t, k, v) => ((t[k] = v), true) });
  const r = new Resonance();
  r.react({ type: 'constellation', id: 'navigator' });
  r.update(1);
  r.drawSky(ctx, [{ x: 100, y: 200, r: 9 }, { x: 108, y: 200, r: 9 }]);
  const painted = log.findIndex(([k]) => k === 'fill' || k === 'stroke' || k === 'fillText');
  assert.equal(log.slice(0, painted).filter(([k, a]) => k === 'clip' && a[0] === 'evenodd').length, 2);
  assert.ok(painted > 0);
});
