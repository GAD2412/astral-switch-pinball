// V3 Astral Flow: the shot guide agrees with the mission, grades shots by the documented priority,
// and never changes the game it reads.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PHYSICS } from '../game/src/physics/physics-world.js';
import { GameSession, makeRng } from '../game/src/rules/game-session.js';
import { GUIDE_RANK, SHOT_IDS, shotGuide } from '../game/src/rules/shot-guidance.js';
import { autoplayStep, makeAutoplay } from '../game/src/demo/autoplay-player.js';

const DT = 1 / PHYSICS.hz;

/** Play `seed` with the attract bot for `seconds`, calling `each(session)` every 1/30 s of game time. */
function play(seed, seconds, each) {
  const s = new GameSession({ seed });
  const bot = makeAutoplay(makeRng(seed * 99));
  let next = 0;
  while (!s.over && s.time < seconds) {
    autoplayStep(s, bot, DT);
    s.cues = [];
    if (each && s.time >= next) {
      each(s);
      next += 1 / 30;
    }
  }
  return s;
}

test('the primary shot is the HUD goal, and every state follows the priority policy', () => {
  const seen = new Set();
  for (const seed of [3, 11, 98, 36]) {
    play(seed, 420, (s) => {
      const g = shotGuide(s);
      if (s.over) return;
      const open = g.goal.inserts.filter((id) => g.shots[id].state !== 'off');
      if (open.length) assert.equal(g.primary, open[0], `seed ${seed} t ${s.time.toFixed(2)}: primary is not the goal`);
      for (const id of g.goal.inserts) assert.ok(GUIDE_RANK[g.shots[id].state] >= GUIDE_RANK.mission || g.shots[id].state === 'off');
      const pending = s.machine.switch.pendingRoute();
      if (g.shots.orrery.state === 'lock') assert.equal(pending, 'lunar');
      if (s.multiball && !s.finale) {
        assert.ok(GUIDE_RANK[g.shots.orrery.state] >= GUIDE_RANK.jackpot);
        assert.ok(GUIDE_RANK[g.shots.telescope.state] >= GUIDE_RANK.jackpot);
        assert.ok(g.shots.orrery.reward > 0);
      }
      if (s.eclipse > 0 && pending === 'deep') assert.equal(g.shots.orrery.state, 'super');
      if (!s.multiball && s.eclipse <= 0 && !s.finale) assert.ok(SHOT_IDS.every((id) => g.shots[id].state !== 'super'));
      for (const id of SHOT_IDS) seen.add(g.shots[id].state);
    });
  }
  for (const st of ['available', 'mission', 'combo', 'lock', 'jackpot']) assert.ok(seen.has(st), `state ${st} never shown`);
});

test('reading the guide never changes the game: same seed, same score, with or without it', () => {
  for (const seed of [5, 98]) {
    const a = play(seed, 300, (s) => shotGuide(s));
    const b = play(seed, 300, null);
    assert.equal(a.score, b.score);
    assert.equal(a.time, b.time);
    assert.equal(a.ballNumber, b.ballNumber);
    assert.deepEqual([...a.lastShot.keys()].sort(), [...b.lastShot.keys()].sort());
  }
});

test('an empty Comet bank is off, or done once it has lit the kickback', () => {
  const s = new GameSession({ seed: 1 });
  for (const d of s.machine.drops) d.enabled = false;
  s.kickback = false;
  assert.equal(shotGuide(s).shots.comet.state, 'off');
  s.kickback = true;
  assert.equal(shotGuide(s).shots.comet.state, 'done');
});

test('the game tally matches what the game did, and the Atlas adds it up', async () => {
  const { RecordsStore } = await import('../game/src/rules/records-store.js');
  const s = play(27, 2400, null);
  const t = s.tally;
  assert.ok(s.over);
  assert.ok(t.shots > 0 && t.bestCombo >= 1);
  assert.ok(t.restored.size <= 5 && t.finale >= 0 && t.finale <= 5);
  if (t.multiballs === 0) assert.equal(t.jackpots, 0);
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const r = new RecordsStore(storage);
  r.addToAtlas(t);
  r.addToAtlas(t);
  const again = new RecordsStore(storage);
  assert.equal(again.atlas.games, 2);
  assert.equal(again.atlas.bestCombo, t.bestCombo);
  assert.equal(again.atlas.jackpots, 2 * (t.jackpots + t.supers));
  for (const id of t.restored) assert.equal(again.atlas.restored[id], 2);
});

test('effects stay bounded and big popups survive a flood of small ones; reduced motion never shakes', async () => {
  const { Effects } = await import('../game/src/render/ball-and-effects.js');
  const e = new Effects();
  for (let i = 0; i < 500; i++) {
    e.sparks(100, 100, '#fff', 40, 300);
    e.ring(100, 100, '#fff');
  }
  assert.ok(e.particles.length <= 360 && e.rings.length <= 40);
  e.float(0, 0, 'JACKPOT', '#fff', true);
  for (let i = 0; i < 30; i++) e.float(0, 0, '+750', '#fff');
  assert.ok(e.floats.some((f) => f.text === 'JACKPOT'));
  assert.ok(e.floats.length <= 7);
  const r = new Effects({ reducedMotion: true });
  r.bang(9);
  assert.equal(r.shake, 0);
  r.sparks(0, 0, '#fff', 40);
  assert.ok(r.particles.length <= 10);
});
