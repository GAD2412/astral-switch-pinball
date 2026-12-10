// V3.1 presentation: the results screen is built only from the finished game's own tally, so it can
// never contradict itself; demo games never show or write lifetime records.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONSTELLATIONS } from '../game/src/rules/constellations.js';
import { GameSession } from '../game/src/rules/game-session.js';
import { PHYSICS } from '../game/src/physics/physics-world.js';
import { autoplayStep, makeAutoplay } from '../game/src/demo/autoplay-player.js';
import { RecordsStore } from '../game/src/rules/records-store.js';
import { drawGameOver } from '../game/src/render/title-and-curtain-screens.js';

/** A canvas stand-in that records every string drawn; no pixels, so it runs in Node. */
function textCtx() {
  const texts = [];
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k === 'texts') return texts;
      if (k === 'fillText') return (s) => texts.push(String(s));
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad;
      if (k in t) return t[k];
      return () => {};
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
  return ctx;
}

function wonGame({ demo }) {
  const s = new GameSession({ seed: 5 });
  s.demo = demo;
  s.over = true;
  s.score = 37354590;
  for (const c of CONSTELLATIONS) s.tally.restored.add(c.id);
  s.tally.finale = 5;
  s.tally.skies = 1;
  // The live sky has already begun again after the finale (one constellation of the next lap).
  s.progress.reset();
  for (const n of CONSTELLATIONS[0].nodes) s.progress.light('navigator', n, 0);
  return s;
}

const records = () => new RecordsStore({ getItem: () => null, setItem() {} });

test('a won demo game: every constellation lit, the next sky stated, no lifetime panels', () => {
  const s = wonGame({ demo: true });
  const ctx = textCtx();
  drawGameOver(ctx, s, records(), 1, false);
  const all = ctx.texts.join('\n');
  for (const c of CONSTELLATIONS) assert.ok(all.includes(c.gift), `${c.name} gift shown`);
  assert.ok(!all.includes('NOT RESTORED THIS GAME'));
  assert.ok(all.includes('SKIES RESTORED') && all.includes('+1 of 5 in the next sky'));
  assert.ok(all.includes('DEMO PLAY'));
  assert.ok(!all.includes('HIGH SCORES') && !all.includes('OBSERVATORY ATLAS'), 'no lifetime panels for a demo');
  assert.ok(all.includes('ENTER  PLAY AGAIN'));
});

test('a real game shows the Atlas honestly even when it is empty', () => {
  const s = wonGame({ demo: false });
  const ctx = textCtx();
  drawGameOver(ctx, s, records(), 1, false);
  const all = ctx.texts.join('\n');
  assert.ok(all.includes('OBSERVATORY ATLAS') && all.includes('0 games'));
  assert.ok(all.includes('No records yet'));
  assert.ok(!all.includes('DEMO PLAY'));
});

test('an unfinished game names what was not restored and does not touch the session', () => {
  const s = new GameSession({ seed: 5 });
  s.over = true;
  s.tally.restored.add('navigator');
  const before = JSON.stringify([s.score, [...s.tally.restored], s.tally.finale]);
  const ctx = textCtx();
  drawGameOver(ctx, s, records(), 1, false);
  assert.equal(ctx.texts.filter((t) => t === 'NOT RESTORED THIS GAME' || t.startsWith('NOT RESTORED')).length, 4);
  assert.ok(ctx.texts.join('\n').includes('THE DOME CLOSES'));
  assert.equal(JSON.stringify([s.score, [...s.tally.restored], s.tally.finale]), before);
});

// ---- guidance inserts and effects ------------------------------------------------------------
import { drawGuideInsert } from '../game/src/render/table-inserts.js';
import { Effects } from '../game/src/render/ball-and-effects.js';
import { GUIDE_RANK } from '../game/src/rules/shot-guidance.js';
import { makeRng } from '../game/src/rules/game-session.js';

/** A recording canvas: counts save/restore, paths filled, and the text drawn. */
function callCtx() {
  const log = { save: 0, restore: 0, fills: 0, text: [] };
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k === 'log') return log;
      if (k === 'save') return () => log.save++;
      if (k === 'restore') return () => log.restore++;
      if (k === 'fill') return () => log.fills++;
      if (k === 'fillText') return (s) => log.text.push(String(s));
      if (k === 'measureText') return (s) => ({ width: String(s).length * 6 });
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad;
      return k in t ? t[k] : () => {};
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
  return ctx;
}

const INS = { x: 270, y: 470, angle: -1.57 };

test('an unlit shot draws nothing; every lit state draws a balanced, distinct insert', () => {
  const off = callCtx();
  drawGuideInsert(off, INS, '#ffb547', { state: 'off', reward: 0 }, false, 1, true);
  assert.equal(off.log.fills, 0);
  const sizes = {};
  for (const state of Object.keys(GUIDE_RANK).filter((k) => k !== 'off')) {
    const c = callCtx();
    drawGuideInsert(c, INS, '#ffb547', { state, reward: 0 }, false, 1, true);
    assert.equal(c.log.save, c.log.restore, `${state}: save/restore balanced`);
    assert.ok(c.log.fills > 0, `${state}: drawn`);
    sizes[state] = c.log.fills;
  }
  assert.ok(new Set(Object.values(sizes)).size >= 4, 'states differ in how they are drawn');
});

test('only the primary shot carries a reward plate, and it states the real award', () => {
  const secondary = callCtx();
  drawGuideInsert(secondary, INS, '#ffb547', { state: 'jackpot', reward: 500000 }, false, 1, true);
  assert.deepEqual(secondary.log.text, []);
  const primary = callCtx();
  drawGuideInsert(primary, INS, '#ffb547', { state: 'jackpot', reward: 500000 }, true, 1, true);
  assert.deepEqual(primary.log.text, ['500K']);
  assert.equal(primary.log.save, primary.log.restore);
});

test('effects stay bounded and a seeded replay repeats its sparks', () => {
  const e = new Effects();
  for (let i = 0; i < 200; i++) {
    e.flare(10, 10, '#ffffff');
    e.sparks(10, 10, '#ffffff', 50);
  }
  assert.ok(e.flares.length <= 24 && e.particles.length <= 360);
  const a = new Effects();
  const b = new Effects();
  a.rand = makeRng(5);
  b.rand = makeRng(5);
  a.sparks(1, 1, '#fff', 10);
  b.sparks(1, 1, '#fff', 10);
  assert.deepEqual(a.particles.map((p) => [p.vx, p.vy]), b.particles.map((p) => [p.vx, p.vy]));
});

test('presentation cues carry positions but never change the game', () => {
  const run = () => {
    const s = new GameSession({ seed: 7 });
    const bot = makeAutoplay(makeRng(7 * 99));
    let n = 0;
    while (!s.over && s.time < 60) {
      autoplayStep(s, bot, 1 / PHYSICS.hz);
      n += s.cues.filter((c) => c.type === 'flipperHit' && Number.isFinite(c.x)).length;
      s.cues = [];
    }
    return [s.score, n];
  };
  const [score, hits] = run();
  assert.ok(hits > 0);
  assert.deepEqual(run(), [score, hits]);
});

test('completing the Comet bank raises one bank cue carrying its real award', () => {
  const s = new GameSession({ seed: 7 });
  const before = s.score;
  s.onCometBank();
  const bank = s.cues.filter((c) => c.type === 'bank');
  assert.equal(bank.length, 1);
  assert.ok(bank[0].v > 0 && bank[0].v <= s.score - before);
  assert.equal(bank[0].kickback, true);
});
