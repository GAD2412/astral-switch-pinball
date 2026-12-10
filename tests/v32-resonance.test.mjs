// V3.2: celebrations answer real cues, one banner at a time, bounded, still under reduced motion,
// and never touch the game.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { autoplayStep, makeAutoplay } from '../game/src/demo/autoplay-player.js';
import { PHYSICS } from '../game/src/physics/physics-world.js';
import { HIGH_COMBO_LEVEL, MAX_MOTES, MAX_RAILS, Resonance, TIERS } from '../game/src/render/celestial-resonance.js';
import { GameSession, makeRng } from '../game/src/rules/game-session.js';

const shot = (level, insert = 'orrery', kind = 'orrery', v = 1000) => ({ type: 'shot', insert, kind, level, v });
const jackpot = (tier, v = 500000) => ({ type: 'jackpot', where: 'orrery', tier, v });
const event = (name, v) => ({ type: 'event', name, v });

/** Counts drawing calls and keeps every string; no pixels, so it runs in Node. */
function countingCtx() {
  const out = { calls: 0, texts: [], arcs: [] };
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k === 'out') return out;
      if (k in t) return t[k];
      return (...a) => {
        out.calls++;
        if (k === 'fillText') out.texts.push(String(a[0]));
        if (k === 'arc') out.arcs.push(a);
        return k === 'measureText' ? { width: 10 } : grad;
      };
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
  return ctx;
}

test('each achievement cue earns its own tier; ordinary hits earn none', () => {
  const tier = (c) => new Resonance().react(c)?.tier ?? null;
  assert.equal(tier({ type: 'bumper', id: 'mars', v: 750 }), null);
  assert.equal(tier({ type: 'sling' }), null);
  assert.equal(tier(shot(0)), null);
  assert.equal(tier(shot(1)), 'combo');
  assert.equal(tier(shot(HIGH_COMBO_LEVEL - 1)), 'combo');
  assert.equal(tier(shot(HIGH_COMBO_LEVEL)), 'resonance');
  assert.equal(tier(event('skill', 75000)), 'skill');
  assert.equal(tier(event('syzygy', 400000)), 'resonance');
  assert.equal(tier(event('multiball')), null);
  assert.equal(tier(jackpot()), 'jackpot');
  assert.equal(tier(jackpot('phoenix')), 'jackpot');
  assert.equal(tier(jackpot('super')), 'super');
  assert.equal(tier(event('finaleWon', 10000000)), 'finale');
});

test('a ramp shot lights its own rails; an orbit has none', () => {
  const r = new Resonance();
  r.react(shot(0, 'telescope', 'telescope'));
  r.react(shot(0, 'leftOrbit', 'orbit'));
  assert.deepEqual(r.rails.map((x) => x.ramp), ['telescope']);
});

test('priority and duplication: the larger achievement keeps the banner, repeats do not restack', () => {
  const r = new Resonance();
  assert.ok(r.react(jackpot()));
  assert.equal(r.react(shot(1)), null);
  assert.equal(r.main.tier, 'jackpot');
  assert.equal(r.react(jackpot()), null, 'the same award in the same instant');
  assert.equal(r.react(jackpot('super', 2000000)).tier, 'super');
  assert.equal(r.react(event('syzygy', 400000)), null);
  r.update(TIERS.super.dur + 0.01);
  assert.equal(r.main, null);
  assert.equal(r.react(shot(1)).tier, 'combo');
});

test('a jackpot paid by the combo shot names the plate; Syzygy is not displaced by a smaller combo', () => {
  const r = new Resonance();
  r.react(shot(HIGH_COMBO_LEVEL, 'orrery', 'orrery', 60000));
  r.react(jackpot(undefined, 1000000));
  assert.deepEqual([r.main.tier, r.main.title, r.main.v, r.main.sub], ['resonance', 'JACKPOT', 1000000, `COMBO ×${HIGH_COMBO_LEVEL + 1}`]);
  r.reset();
  r.react(event('syzygy', 400000));
  r.update(0.2);
  assert.equal(r.react(shot(HIGH_COMBO_LEVEL, 'orrery', 'orrery', 90000)), null);
  assert.equal(r.main.title, 'SYZYGY');
});

test('the plate counts up to the real award and no further', () => {
  const r = new Resonance();
  r.react(jackpot(undefined, 1234567));
  r.update(0.8);
  const ctx = countingCtx();
  r.drawFloor(ctx, new GameSession({ seed: 1 }).progress);
  assert.ok(ctx.out.texts.includes('+1,234,567'), ctx.out.texts.join('|'));
});

test('simultaneous cues stay bounded in motes, rails and drawing work', () => {
  const r = new Resonance();
  const progress = new GameSession({ seed: 1 }).progress;
  for (let i = 0; i < 500; i++) {
    for (const c of [shot(i % 5), shot(i % 4, 'telescope', 'telescope'), jackpot(), jackpot('super', i), event('finaleWon', i)]) r.react(c);
  }
  assert.ok(r.main.motes <= MAX_MOTES);
  assert.ok(r.rails.length <= MAX_RAILS);
  let worst = 0;
  for (let i = 0; i < 150; i++) {
    const ctx = countingCtx();
    r.drawFloor(ctx, progress);
    r.drawRails(ctx);
    r.drawNext(ctx, { x: 208, y: 470 });
    r.drawCabinet(ctx);
    worst = Math.max(worst, ctx.out.calls);
    r.update(1 / 60);
  }
  assert.ok(worst < 4000, `drawing calls in one frame: ${worst}`);
  assert.equal(r.main, null);
  assert.equal(r.rails.length, 0);
});

test('reduced motion: no motes, no spin, no scaling, shockwaves that do not travel', () => {
  const r = new Resonance({ reducedMotion: true });
  r.react(event('syzygy', 400000));
  assert.equal(r.main.motes, 0);
  const radii = () => {
    const ctx = countingCtx();
    r.drawFloor(ctx, new GameSession({ seed: 1 }).progress);
    return ctx.out.arcs.map((a) => Math.round(a[2])).filter((x) => x > 130);
  };
  r.update(0.5);
  const early = radii();
  assert.equal(r.spin(), 0);
  r.update(0.5);
  assert.deepEqual(radii(), early);
});

test('celebrations never change the game: same seed, same state with and without them', () => {
  const run = (celebrate) => {
    const s = new GameSession({ seed: 12 });
    s.demo = true;
    const bot = makeAutoplay(makeRng(12 * 99));
    const r = new Resonance();
    const ctx = countingCtx();
    let seen = 0;
    for (let i = 0; i < 120 * PHYSICS.hz && !s.over; i++) {
      autoplayStep(s, bot, 1 / PHYSICS.hz);
      if (celebrate) for (const c of s.cues) if (r.react(c)) seen++;
      s.cues = [];
      if (celebrate && i % 12 === 0) {
        r.drawFloor(ctx, s.progress);
        r.drawRails(ctx);
        r.update(12 / PHYSICS.hz);
      }
    }
    return { seen, state: JSON.stringify([s.score, s.ballNumber, s.machine.world.balls.map((b) => [b.x, b.y, b.vx, b.vy])]) };
  };
  const a = run(false);
  const b = run(true);
  assert.ok(b.seen > 0, 'the replay should contain at least one celebration');
  assert.equal(b.state, a.state);
});
