// node --test tests/
// Physics and rules checks that run the real engine: no mocks, no shortcuts through the rules.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { autoplayStep, makeAutoplay } from '../game/src/demo/autoplay-player.js';
import { LAYER_FLOOR, LAYER_RAMP, PHYSICS, makeBall } from '../game/src/physics/physics-world.js';
import { GameSession, makeRng } from '../game/src/rules/game-session.js';
import { SyzygyChain } from '../game/src/rules/syzygy-combos.js';
import { TableMachine } from '../game/src/table/table-machine.js';
import { runFlip } from '../tools/shot-graph.mjs';

const DT = 1 / PHYSICS.hz;

/** Shoot a ball straight up the Orrery Ramp with the switch on `route`; return the ids it touched. */
function orreryShot(route, seconds = 3) {
  const m = new TableMachine();
  m.switch.reset(route);
  const b = makeBall(208, 440, LAYER_FLOOR);
  b.vy = -2300;
  m.world.addBall(b);
  const seen = [];
  for (let i = 0; i < seconds * PHYSICS.hz; i++) {
    for (const e of m.step(DT)) {
      if (e.type === 'switchFired') seen.push(`fired:${e.route}`);
      else if (e.type === 'enter' || e.type === 'layer') seen.push(e.id);
      else if (e.type === 'drain') seen.push('drain');
    }
  }
  return { seen, ball: b, machine: m };
}

test('each Astral Switch route sends the ball down its own physical path', () => {
  const solar = orreryShot('solar').seen;
  const lunar = orreryShot('lunar').seen;
  const deep = orreryShot('deep').seen;
  for (const s of [solar, lunar, deep]) assert.ok(s.includes('switchChamber'), 'the ramp shot reaches the turret');
  assert.ok(solar.includes('fired:solar') && solar.includes('solarWire') && solar.includes('solarExit'));
  assert.ok(lunar.includes('fired:lunar') && lunar.includes('moonCradle'));
  assert.ok(deep.includes('fired:deep') && deep.includes('deepLoop') && deep.includes('deepExit'));
  assert.ok(!solar.includes('moonCradle') && !solar.includes('deepLoop'));
  assert.ok(!lunar.includes('solarWire') && !lunar.includes('deepLoop'));
  assert.ok(!deep.includes('solarWire') && !deep.includes('moonCradle'));
});

test('a step asked for while a ball is in the turret waits until the ball is fired (FIFO)', () => {
  const m = new TableMachine();
  m.switch.reset('solar');
  const b = makeBall(208, 440, LAYER_FLOOR);
  b.vy = -2300;
  m.world.addBall(b);
  let requested = false;
  let firedRoute = null;
  for (let i = 0; i < 2 * PHYSICS.hz && !firedRoute; i++) {
    for (const e of m.step(DT)) {
      if (e.type === 'switchCaught' && !requested) {
        assert.equal(m.switch.request(1), 'lunar', 'the pending route is reported at once');
        assert.equal(m.switch.route, 'solar', 'the turret does not move under a held ball');
        requested = true;
      }
      if (e.type === 'switchFired') firedRoute = e.route;
    }
  }
  assert.equal(firedRoute, 'solar');
  m.step(DT);
  assert.equal(m.switch.route, 'lunar', 'the queued step applies after the ball leaves');
});

test('flipper shots reach the Orrery Ramp and the turret from both flippers', () => {
  const hits = (side) => {
    for (let ms = 0; ms <= 640; ms += 20) if (runFlip(side, ms / 1000, { cradle: true }).path.includes('switchChamber')) return true;
    return false;
  };
  assert.ok(hits('left'), 'left flipper');
  assert.ok(hits('right'), 'right flipper');
});

test('fast balls do not tunnel through walls', () => {
  for (let k = 0; k < 64; k++) {
    const m = new TableMachine();
    const a = (k / 64) * Math.PI * 2;
    const b = makeBall(264, 400, LAYER_FLOOR);
    b.vx = Math.cos(a) * PHYSICS.maxSpeed;
    b.vy = Math.sin(a) * PHYSICS.maxSpeed;
    m.world.addBall(b);
    for (let i = 0; i < PHYSICS.hz; i++) {
      m.step(DT);
      if (!b.active) break;
      assert.ok(b.x > 0 && b.x < 560 && b.y > 0, `ball escaped at angle ${k}: ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`);
    }
  }
});

test('a ball rests in the cradle of a raised flipper', () => {
  const m = new TableMachine();
  m.flipperL.pressed = true;
  for (let i = 0; i < 60; i++) m.step(DT);
  const b = makeBall(200, 630, LAYER_FLOOR);
  m.world.addBall(b);
  for (let i = 0; i < 2 * PHYSICS.hz; i++) m.step(DT);
  assert.ok(b.active && b.y < 700 && Math.hypot(b.vx, b.vy) < 20, 'cradled, not drained');
});

test('the second Lunar lock starts Twin Moon Multiball: both moons released, a third ball fired, ball count kept', () => {
  const s = new GameSession({ seed: 3 });
  s.machine.world.balls.forEach((b) => s.machine.world.removeBall(b));
  s.machine.switch.reset('lunar');
  const fire = () => {
    const b = makeBall(208, 440, LAYER_FLOOR);
    b.vy = -2300;
    b.life = 'playfield';
    s.machine.world.addBall(b);
    for (let i = 0; i < 2 * PHYSICS.hz; i++) s.step(DT);
    for (const p of s.machine.world.balls.filter((x) => x.life === 'plunger')) s.machine.world.removeBall(p);
  };
  fire();
  assert.equal(s.machine.cradle.length, 1);
  assert.ok(s.progress.has('twinMoons', 'lock1'));
  const ballNumber = s.ballNumber;
  const b = makeBall(208, 440, LAYER_FLOOR);
  b.vy = -2300;
  b.life = 'playfield';
  s.machine.world.addBall(b);
  for (let i = 0; i < 3 * PHYSICS.hz; i++) s.step(DT);
  assert.ok(s.multiball, 'multiball started on the second lock');
  assert.equal(s.machine.cradle.length, 0, 'both moons physically released');
  assert.ok(s.liveBalls().length >= 3, 'two released moons plus the fired ball');
  assert.equal(s.ballNumber, ballNumber, 'no ball of the game was used up');
});

test('Syzygy: three different routes chain, a repeated route restarts, time holds while not interactive', () => {
  const c = new SyzygyChain();
  assert.equal(c.add('solar').length, 1);
  assert.equal(c.multiplierFor('lunar'), 2);
  assert.equal(c.multiplierFor('solar'), 1);
  c.tick(20, false);
  assert.ok(c.left > 0, 'the window holds while no ball is in play');
  assert.equal(c.add('lunar').length, 2);
  assert.equal(c.multiplierFor('deep'), 3);
  assert.equal(c.add('deep').syzygy, true);
  c.add('solar');
  c.add('solar');
  assert.deepEqual(c.routes, ['solar']);
  c.tick(14, true);
  assert.equal(c.routes.length, 1, 'the window is still open at 14 s');
  c.tick(2, true);
  assert.equal(c.routes.length, 0, 'the window closes after 15 s of play');
});

test('the same seed replays the same game (fixed step, seeded rules)', () => {
  const run = () => {
    const s = new GameSession({ seed: 9 });
    const bot = makeAutoplay(makeRng(9 * 99));
    while (!s.over && s.time < 120) {
      autoplayStep(s, bot, DT);
      s.cues = [];
    }
    return [s.score, s.ballNumber, s.time.toFixed(4)];
  };
  assert.deepEqual(run(), run());
});

test('autoplay soak: full games end, no ball escapes, no ball sits on the ramp layer forever', () => {
  for (const seed of [1, 2, 3]) {
    const s = new GameSession({ seed });
    const bot = makeAutoplay(makeRng(seed * 99));
    while (!s.over && s.time < 2400) {
      autoplayStep(s, bot, DT);
      s.cues = [];
      for (const b of s.machine.world.balls) {
        if (!b.active) continue;
        assert.ok(b.x > 0 && b.x < 560 && b.y > 0, `seed ${seed}: escaped`);
        assert.ok(!(b.layer === LAYER_RAMP && b.stillFor > 8), `seed ${seed}: stuck on a ramp`);
      }
    }
    assert.ok(s.over, `seed ${seed}: game finished`);
    assert.ok(s.score > 0);
  }
});
