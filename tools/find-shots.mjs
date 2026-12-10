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
const onRamp = (s) => s.machine.world.balls.some((b) => b.active && b.layer === LAYER_RAMP);
const WANT = {
  // Hero: ordinary single-ball play, a ball up on a ramp, the turret has just fired, an event in the marquee.
  cover: (s) => !s.multiball && s.progress.restoredCount() >= 1 && onRamp(s) && s.machine.switch.sinceFire < 0.4 && s.callouts.some(shown),
  // Strategy: a moon held in the cradle, a Syzygy chain running, a ball travelling a route.
  strategy: (s) => !s.multiball && s.machine.cradle.length >= 1 && s.syzygy.left > 0 && s.syzygy.routes.length >= 1 && onRamp(s) && s.callouts.some((c) => c.t > 0.3 && c.t < 1.8),
  // Spectacle: three balls spread over the table during Twin Moon Multiball, a jackpot or event in the marquee.
  spectacle: (s) => {
    const balls = s.machine.world.balls.filter((b) => b.active && b.y > 120);
    if (!s.multiball || s.finale || balls.length < 3) return false;
    const ys = balls.map((b) => b.y);
    return Math.max(...ys) - Math.min(...ys) > 220 && s.callouts.some((c) => shown(c) && /JACKPOT|MULTIBALL/.test(c.text));
  },
  // Progression: three or more constellations restored, the restoration in the marquee.
  progress: (s) => s.progress.restoredCount() >= 3 && s.callouts.some((c) => shown(c) && c.text.endsWith('RESTORED')),
  // Eclipse: the Eclipse Gate event running, its first seconds, with the banner in the marquee.
  eclipse: (s) => s.eclipse > 0 && s.eclipse < 23.5 && s.callouts.some(shown),
  // Syzygy: all three routes aligned, the event just started.
  syzygy: (s) => s.callouts.some((c) => c.t > 0.2 && c.t < 0.8 && /SYZYGY/.test(c.text) && c.big) && onRamp(s),
  // Finale: The Last Observatory running.
  finale: (s) => s.finale && s.liveBalls().length >= 3,
  // V3 spectacle: an Eclipse super jackpot or a Phoenix jackpot in the marquee.
  superJackpot: (s) => s.callouts.some((c) => c.t > 0.25 && c.t < 1.2 && /SUPER JACKPOT|PHOENIX JACKPOT/.test(c.text)),
  // V3 Eclipse: the corona fully in, the switch on DEEP with the super jackpot lit, a ball on the floor.
  eclipseLit: (s) => s.eclipse > 4 && s.eclipse < 21 && s.machine.switch.pendingRoute() === 'deep' && s.machine.world.balls.some((b) => b.active && b.y > 300 && b.y < 640),
  // V3 finale: its later phases with three or more balls in play.
  finaleLate: (s) => s.finale && (s.finale.phase === 'restore' || s.finale.phase === 'final') && s.liveBalls().length >= 3,
  // V3 combo: a combo of three or more just made.
  combo: (s) => s.combo.count >= 2 && s.callouts.some((c) => c.t > 0.2 && c.t < 0.9 && /COMBO/.test(c.text)) && onRamp(s),
  // V4 Meridian: a ball in the cradle, the course plate up, the game already deep enough to read.
  meridian: (s) => s.meridian.choosing() && s.meridian.choice < 3 && s.meridian.choice > 1.5 && s.progress.restoredCount() >= 2,
  // V4 multiball with the gate's dial lit by earlier shots: three balls well apart.
  moons: (s) => s.multiball && !s.finale && s.machine.world.balls.filter((b) => b.active && b.y > 120).length >= 3 && s.score > 3e6 && s.callouts.some((c) => shown(c) && /JACKPOT|MULTIBALL/.test(c.text)),
  // Kickback: the Comet Kickback has just returned a ball from the left outlane.
  kickback: (s) => s.machine.sinceStruck('kickback') > 0.05 && s.machine.sinceStruck('kickback') < 0.25,
};

const dt = 1 / PHYSICS.hz;

export function searchSeed(seed, limit = 2400) {
  const s = new GameSession({ seed });
  const bot = makeAutoplay(makeRng(seed * 99));
  const found = {};
  let i = 0;
  while (!s.over && s.time < limit) {
    autoplayStep(s, bot, dt);
    s.cues = [];
    if (++i % 24 === 0) for (const [k, f] of Object.entries(WANT)) if (!found[k] && f(s)) found[k] = { t: +s.time.toFixed(4), score: s.score };
  }
  const t = s.tally;
  return { seed, end: Math.round(s.time), over: s.over, score: s.score, restored: s.progress.restoredCount(), tally: { restored: t.restored.size, finale: t.finale, jackpots: t.jackpots, supers: t.supers, multiballs: t.multiballs, bestCombo: t.bestCombo }, found };
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('find-shots.mjs')) {
  const maxSeed = Number(process.argv[2] ?? 30);
  for (let seed = 1; seed <= maxSeed; seed++) console.log(JSON.stringify(searchSeed(seed)));
}
