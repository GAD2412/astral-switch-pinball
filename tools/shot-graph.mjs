// Shot-graph sweep: feed a ball down each inlane onto its flipper, flip at a range of times
// (early, middle, late contact) and record which shot the ball reaches first. Real physics,
// no guidance. Prints one row per flip time; used to tune geometry and write docs/shot-graph.md.
//   node tools/shot-graph.mjs [left|right|both] [--cradle]
import { TableMachine } from '../game/src/table/table-machine.js';
import { PHYSICS, makeBall, LAYER_FLOOR } from '../game/src/physics/physics-world.js';

const SHOTS = new Set(['orreryMouth', 'telescopeMouth', 'switchChamber', 'switchFired', 'solarExit', 'moonCradle', 'deepExit', 'telescopeApex', 'leftOrbitLane', 'rightOrbitLane', 'alignBack', 'alignFwd', 'compassN', 'compassE', 'compassS', 'compassW', 'comet1', 'comet2', 'comet3', 'mars', 'jupiter', 'saturn', 'laneA', 'laneB', 'laneC']);

export function runFlip(side, flipAt, { cradle = false, seconds = 3 } = {}) {
  const m = new TableMachine();
  const dt = 1 / PHYSICS.hz;
  const f = side === 'left' ? m.flipperL : m.flipperR;
  // Cradle mode: raise the flipper, drop the ball onto it, let it settle in the cradle, then
  // drop the flipper and re-flip after `flipAt` seconds while the ball rolls down.
  const ball = cradle
    ? makeBall(side === 'left' ? 200 : 328, 630, LAYER_FLOOR)
    : makeBall(side === 'left' ? 64 : 464, 572, LAYER_FLOOR);
  if (!cradle) ball.vy = 120;
  if (cradle) { f.pressed = true; for (let i = 0; i < 60; i++) m.step(dt); }
  m.world.addBall(ball);
  let t = 0;
  const seen = [];
  let flipped = false;
  if (cradle) f.pressed = true;
  while (t < seconds) {
    if (!cradle && !flipped && t >= flipAt) { f.pressed = true; flipped = true; }
    if (cradle && !flipped && t >= 0.8) { f.pressed = false; }
    if (cradle && !flipped && t >= 0.8 + flipAt) { f.pressed = true; flipped = true; }
    if (flipped && t > (cradle ? 0.8 : 0) + flipAt + 0.25) f.pressed = false;
    for (const e of m.step(dt)) {
      if (e.type === 'drain') { seen.push('DRAIN'); t = seconds; break; }
      const id = e.id;
      if ((e.type === 'hit' || e.type === 'enter') && SHOTS.has(id)) seen.push(id);
      if (e.type === 'switchFired') seen.push('fired:' + e.route);
      if ((e.type === 'cross' || e.type === 'layer') && e.dir === 1 && SHOTS.has(id)) seen.push(id);
    }
    t += dt;
  }
  return { first: seen[0] ?? '-', path: [...new Set(seen)].slice(0, 5).join(' > ') };
}

if (process.argv[1]?.endsWith("shot-graph.mjs")) {
  const which = process.argv[2] ?? 'both';
  const cradle = process.argv.includes('--cradle');
  for (const side of which === 'both' ? ['left', 'right'] : [which]) {
    console.log(`\n${side} flipper ${cradle ? '(cradled, re-flip after drop)' : '(fed from inlane)'}`);
    for (let ms = cradle ? 0 : 640; ms <= (cradle ? 640 : 1120); ms += 20) {
      const r = runFlip(side, ms / 1000, { cradle });
      console.log(`  flip @${String(ms).padStart(3)}ms  first=${r.first.padEnd(15)} ${r.path}`);
    }
  }
}
