// Drain and control metrics over a seed cohort of attract-mode games. Each game is played by the
// same autoplay bot through the same input surface a person uses, so the numbers compare table
// geometry and rules between builds; they say nothing about how much a person enjoys the game.
// Compare builds only inside one JavaScript engine (tools/drain-metrics.html in Chrome): the
// simulation is chaotic and engines differ in the last bits of Math results.
//   node tools/drain-metrics.mjs 1-20    (Node cohort, for Node-only regression numbers)
import { autoplayStep, makeAutoplay } from '../game/src/demo/autoplay-player.js';
import { PHYSICS } from '../game/src/physics/physics-world.js';
import { GameSession, makeRng } from '../game/src/rules/game-session.js';

const dt = 1 / PHYSICS.hz;

export function playSeed(seed, limit = 900) {
  const s = new GameSession({ seed });
  const bot = makeAutoplay(makeRng(seed * 99));
  const r = { seed, outlane: 0, center: 0, saved: 0, kickbacks: 0, kickbackFails: 0, lives: [], shots: 0, flipperHits: 0, flipperT: [], firstNode: null, firstMultiball: null, firstLock: null, restored: 0, score: 0 };
  const born = new Map();
  const crossedOut = new Map();
  const handle = s.handle.bind(s);
  s.handle = (e) => {
    if (e.type === 'cross' && (e.id === 'outlaneL' || e.id === 'outlaneR') && e.dir === 1) crossedOut.set(e.ball, s.time);
    if (e.type === 'drain') {
      const out = crossedOut.has(e.ball) && s.time - crossedOut.get(e.ball) < 3;
      const saving = s.ballSaveArmed && s.ballSave > 0 && !s.tilted;
      if (e.ball.kickedBack && s.time - e.ball.kickedAt < 4) r.kickbackFails++;
      if (saving) r.saved++;
      else if (out) r.outlane++;
      else r.center++;
      if (born.has(e.ball)) r.lives.push(s.time - born.get(e.ball));
      crossedOut.delete(e.ball);
      born.delete(e.ball);
    }
    if (e.type === 'cross' && e.id === 'kickback' && s.kickback && !e.ball.kickedBack) e.ball.kickedAt = s.time;
    if (e.type === 'flipperHit') {
      r.flipperHits++;
      r.flipperT.push(e.t);
    }
    handle(e);
  };
  while (!s.over && s.time < limit) {
    autoplayStep(s, bot, dt);
    for (const b of s.machine.world.balls) if (b.active && b.life === 'playfield' && !born.has(b)) born.set(b, s.time);
    for (const c of s.cues) {
      if (c.type === 'shot' || c.type === 'route') r.shots++;
      if (c.type === 'node' && r.firstNode === null) r.firstNode = s.time;
      if (c.type === 'lock' && r.firstLock === null) r.firstLock = s.time;
      if (c.type === 'kickback') r.kickbacks++;
      if (c.type === 'event' && c.name === 'multiball' && r.firstMultiball === null) r.firstMultiball = s.time;
    }
    s.cues = [];
  }
  r.restored = s.progress.restoredCount();
  r.score = s.score;
  r.time = s.time;
  return r;
}

const q = (xs, p) => {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  return +a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(1);
};

export function summarize(rows) {
  const sum = (k) => rows.reduce((t, r) => t + r[k], 0);
  const drains = sum('outlane') + sum('center');
  const balls = rows.length * 3;
  const lives = rows.flatMap((r) => r.lives);
  const ft = rows.flatMap((r) => r.flipperT);
  const hist = [0, 0, 0, 0, 0];
  for (const t of ft) hist[Math.min(4, Math.floor(t * 5))]++;
  const firsts = (k) => rows.map((r) => r[k]).filter((v) => v !== null);
  return {
    games: rows.length,
    outlaneDrains: sum('outlane'),
    centerDrains: sum('center'),
    savedDrains: sum('saved'),
    kickbacks: sum('kickbacks'),
    kickbackFails: sum('kickbackFails'),
    outlaneShare: +(sum('outlane') / Math.max(1, drains)).toFixed(3),
    outlanePerBall: +(sum('outlane') / balls).toFixed(2),
    playMinutes: +(sum('time') / 60).toFixed(1),
    outlanePerMinute: +(sum('outlane') / (sum('time') / 60)).toFixed(3),
    drainsPerMinute: +(drains / (sum('time') / 60)).toFixed(3),
    centerPerBall: +(sum('center') / balls).toFixed(2),
    lifeP25: q(lives, 0.25),
    lifeMedian: q(lives, 0.5),
    lifeP75: q(lives, 0.75),
    gameMedian: q(rows.map((r) => r.time), 0.5),
    shotsPerBall: +(sum('shots') / balls).toFixed(2),
    flipperHitsPerBall: +(sum('flipperHits') / balls).toFixed(1),
    flipperContactBaseToTip: hist.map((h) => +(h / Math.max(1, ft.length)).toFixed(2)),
    firstProgressMedian: q(firsts('firstNode'), 0.5),
    lockReach: firsts('firstLock').length,
    multiballReach: firsts('firstMultiball').length,
    multiballTimeMedian: q(firsts('firstMultiball'), 0.5),
    restoredMean: +(sum('restored') / rows.length).toFixed(2),
    scoreMedian: q(rows.map((r) => r.score), 0.5),
  };
}

export function runCohort(a, b, limit = 2400) {
  const rows = [];
  for (let seed = a; seed <= b; seed++) rows.push(playSeed(seed, limit));
  return summarize(rows);
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('drain-metrics.mjs')) {
  const [a, b] = (process.argv[2] ?? '1-20').split('-').map(Number);
  console.log(JSON.stringify(runCohort(a, b), null, 1));
}
