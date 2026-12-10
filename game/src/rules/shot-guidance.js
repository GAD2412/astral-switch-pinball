// Astral Flow: what each named shot means right now, read from the session and never written back.
// The table inserts, the rail lights and the HUD's NEXT SHOT all draw from shotGuide(), so they
// cannot disagree. The primary shot is always the first insert of nextGoal(), the same goal the
// HUD names; the other states only grade how loudly the remaining shots are lit.
//
// Priority policy (strongest first), one state per shot:
//   super    Eclipse super jackpot, or the finale's dome shot, on the DEEP route
//   jackpot  multiball jackpots, the Phoenix jackpot during Radiant
//   lock     Orrery Ramp while the switch already sits on LUNAR (a moon lock), outside multiball
//   mission  the current goal's shots (nextGoal().inserts)
//   combo    any other major shot made inside the combo window (not the one just made)
//   done     a finished objective (Compass restored, Comet bank down with the kickback lit)
//   available every other shot
// A shot that is physically closed (an empty Comet bank) is 'off'.

import { REPEAT_WINDOW, SCORE, cappedMultiplier } from './scoring.js';

export const GUIDE_RANK = { off: 0, available: 1, done: 2, combo: 3, mission: 4, lock: 5, jackpot: 6, super: 7 };
export const SHOT_IDS = ['leftOrbit', 'orrery', 'center', 'telescope', 'rightOrbit', 'compass', 'comet'];
const MAJOR = ['leftOrbit', 'orrery', 'telescope', 'rightOrbit'];

/** Read-only twin of session.repeatFactor: what the repeat guard would pay, without recording a shot. */
function repeatPeek(s, key) {
  const last = s.lastShot.get(key);
  return last !== undefined && s.time - last < REPEAT_WINDOW ? 0.5 : 1;
}

export function shotGuide(s) {
  const m = s.machine;
  const pending = m.switch.pendingRoute();
  const route = { current: m.switch.route, pending, held: !!m.switch.held };
  const shots = {};
  for (const id of SHOT_IDS) shots[id] = { state: 'available', reward: 0 };
  const set = (id, state, reward = 0) => {
    if (GUIDE_RANK[state] > GUIDE_RANK[shots[id].state]) shots[id] = { state, reward };
  };
  if (s.over) return { shots, primary: null, goal: { title: '', detail: '', inserts: [] }, route, combo: null, kickback: false, ballSave: 0 };

  const goal = s.nextGoal();
  const rf = s.radiantFactor();

  // Physical availability and finished objectives.
  if (s.progress.restored('brokenCompass')) set('compass', 'done');
  if (!m.drops.some((d) => d.enabled)) shots.comet = { state: s.kickback ? 'done' : 'off', reward: 0 };

  const combo = s.combo.left > 0 ? { left: s.combo.left, count: s.combo.count, last: s.combo.last } : null;
  if (combo) for (const id of MAJOR) if (id !== combo.last) set(id, 'combo', SCORE.combo * (combo.count + 1));

  for (const id of goal.inserts) if (shots[id]) set(id, 'mission', missionReward(s, id, pending, rf));

  if (!s.multiball && !s.finale && pending === 'lunar' && m.cradle.length < 2) set('orrery', 'lock', SCORE.lock);

  if (s.multiball && !s.finale) {
    const twin = s.progress.restored('twinMoons') ? 2 : 1;
    for (const id of ['orrery', 'telescope']) set(id, 'jackpot', Math.round(SCORE.jackpot * cappedMultiplier(rf, twin, repeatPeek(s, `jackpot-${id}`))));
  }
  if (s.radiant > 0 && !s.progress.has('solarPhoenix', 'phoenix')) set('telescope', 'jackpot', Math.round(SCORE.phoenixJackpot * rf));
  // The Meridian Gate sits in the centre lane: during a Surge it holds the jackpot.
  if (s.meridian.surge > 0 && s.meridian.charged) set('center', 'jackpot', Math.round(s.meridian.pot * rf));
  if (s.eclipse > 0 && pending === 'deep') set('orrery', 'super', Math.round(SCORE.eclipseSuper * rf));
  if (s.finale?.phase === 'final' && pending === 'deep') set('orrery', 'super', SCORE.finale);

  let primary = goal.inserts.find((id) => shots[id] && shots[id].state !== 'off') ?? null;
  if (!primary) {
    let best = 0;
    for (const id of SHOT_IDS) if (GUIDE_RANK[shots[id].state] > Math.max(best, GUIDE_RANK.available)) [best, primary] = [GUIDE_RANK[shots[id].state], id];
  }
  return { shots, primary, goal, route, combo, kickback: s.kickback, ballSave: s.ballSaveArmed && s.interactive() ? s.ballSave : 0 };
}

/** The points the goal's shot pays when made now (0 when the value depends on what happens next). */
function missionReward(s, id, pending, rf) {
  if (id !== 'orrery') return 0;
  const mult = cappedMultiplier(s.syzygy.multiplierFor(pending), rf);
  return Math.round(SCORE.orreryRamp * rf * repeatPeek(s, 'orrery') + SCORE.route[pending] * mult);
}

