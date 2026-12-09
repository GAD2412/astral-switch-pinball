// Finds screenshot moments: replays seeded autoplay games (the same engine and player the
// ?shot= scenarios use) and reports the first moment in each game that shows a given state.
// Run it in the browser that takes the screenshots (tools/find-shots.html): floating-point
// results differ in the last bits between JavaScript engines, and a pinball game is chaotic,
// so a moment found in one engine is not the same moment in another.
//   node tools/find-shots.mjs [maxSeed]     (quick look in Node)
import { autoplayStep, makeAutoplay } from '../game/src/demo/autoplay-player.js';
import { PHYSICS, LAYER_RAMP } from '../game/src/physics/physics-world.js';
import { GameSession, makeRng } from '../game/src/rules/game-session.js';

const shown = (c) => c.big && c.t > 0.35 && c.t < 1.6;
const WANT = {
  cover: (s) => s.progress.restoredCount() >= 2 && s.machine.world.balls.some((b) => b.active && b.layer === LAYER_RAMP && b.y < 300) && s.callouts.some((c) => shown(c) && /SYZYGY|JACKPOT|RESTORED/.test(c.text)),
  strategy: (s) => !s.multiball && s.machine.cradle.length >= 1 && s.syzygy.routes.length >= 1 && s.machine.world.balls.some((b) => b.active && b.layer === LAYER_RAMP) && s.callouts.some((c) => c.t > 0.3 && c.t < 1.8),
  spectacle: (s) => {
    const balls = s.machine.world.balls.filter((b) => b.active && b.layer !== LAYER_RAMP && b.y > 180);
    if (!s.multiball || s.finale || balls.length < 3) return false;
    const ys = balls.map((b) => b.y);
    return Math.max(...ys) - Math.min(...ys) > 220 && s.callouts.some(shown);
  },
  progress: (s) => s.progress.restoredCount() >= 3 && s.callouts.some((c) => shown(c) && c.text.endsWith('RESTORED')),
};

const dt = 1 / PHYSICS.hz;

export function searchSeed(seed, limit = 900) {
  const s = new GameSession({ seed });
  const bot = makeAutoplay(makeRng(seed * 99));
  const found = {};
  let i = 0;
  while (!s.over && s.time < limit) {
    autoplayStep(s, bot, dt);
    s.cues = [];
    if (++i % 24 === 0) for (const [k, f] of Object.entries(WANT)) if (!found[k] && f(s)) found[k] = { t: +s.time.toFixed(4), score: s.score };
  }
  return { seed, end: Math.round(s.time), score: s.score, restored: s.progress.restoredCount(), found };
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('find-shots.mjs')) {
  const maxSeed = Number(process.argv[2] ?? 30);
  for (let seed = 1; seed <= maxSeed; seed++) console.log(JSON.stringify(searchSeed(seed)));
}
