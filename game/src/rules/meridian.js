// The Meridian Gate's rules. Three different major shots (either orbit, Orrery, Telescope) draw its
// three latches and the doors open. A ball shot through them waits in the cradle while the player
// chooses with a flipper:
//   ◀ STABILIZE  the ball comes back under control down the left inlane, with ball save, the
//                Comet Kickback lit and the Astral Switch turned to what the current goal needs.
//   SURGE ▶      the ball is thrown back to the top of the table and the doors shut behind it.
//                Within the surge, one major shot charges the gate and reopens it; each further one
//                raises the Meridian Jackpot, and only getting back through the gate collects it.
// No choice in time means STABILIZE. Multiball and the finale hold the doors shut.

import { SCORE } from './scoring.js';

export const LATCHES = 3;
export const CHOICE_TIME = 3.5;
/** Flipper presses this soon after the catch are the shot's follow-through, not a choice. */
export const CHOICE_ARM = 0.4;
export const SURGE_TIME = 20;
export const STABILIZE_SAVE = 10;

export class Meridian {
  constructor(session) {
    this.s = session;
    this.reset();
  }

  reset() {
    /** Shot ids that have drawn a latch since the gate last let a ball in. */
    this.latches = new Set();
    this.choice = 0;
    this.surge = 0;
    this.pot = 0;
    /** During a surge: a major shot has been made, so the gate pays. */
    this.charged = false;
    this.sealedHint = false;
  }

  get gate() {
    return this.s.machine.meridian;
  }

  choosing() {
    return this.choice > 0;
  }

  /** A flipper press: it chooses only once the follow-through of the shot has passed. */
  press(side) {
    if (this.choice <= CHOICE_TIME - CHOICE_ARM) this.choose(side);
  }

  /** True when a shot through the doors would be taken. */
  open() {
    return this.gate.wanted;
  }

  onShot(insert) {
    const s = this.s;
    if (this.surge > 0) {
      if (this.charged) this.pot = Math.min(SCORE.meridianPotMax, this.pot + SCORE.meridianPotStep);
      else {
        this.charged = true;
        s.say('GATE CHARGED', `shoot the centre lane for ${fmt(this.pot)}`, '#ffb547', true);
        s.cue('latch', { n: LATCHES });
      }
      return;
    }
    if (s.finale || this.latches.size >= LATCHES || this.latches.has(insert)) return;
    this.latches.add(insert);
    s.cue('latch', { n: this.latches.size });
    if (this.latches.size === LATCHES) s.say('MERIDIAN GATE OPENS', 'shoot the centre lane', '#fff3c9', true);
  }

  /** A ball struck the shut doors: say once per ball how they open. */
  onSealedHit() {
    if (this.sealedHint || this.latches.size >= LATCHES || this.s.multiball) return;
    this.sealedHint = true;
    const left = LATCHES - this.latches.size;
    this.s.say('MERIDIAN SEALED', `${left} more different shot${left > 1 ? 's' : ''} open${left > 1 ? '' : 's'} it`, '#e9dcc0');
  }

  onCaught() {
    const s = this.s;
    this.latches.clear();
    this.gate.wanted = false;
    if (this.surge > 0) {
      const v = s.add(this.pot, s.radiantFactor(), 'jackpots');
      this.surge = 0;
      s.say('MERIDIAN JACKPOT', fmt(v), '#fff3c9', true);
      s.cue('jackpot', { where: 'meridian', v, base: this.pot, mult: s.radiantFactor() });
      s.tally.jackpots += 1;
      s.tally.meridian += 1;
      this.gate.release('stabilize');
      return;
    }
    s.add(SCORE.meridianEntry);
    this.choice = CHOICE_TIME;
    s.say('CHOOSE YOUR COURSE', '◀ STABILIZE   ·   SURGE ▶', '#fff3c9', true);
    s.cue('meridianCaught');
  }

  /** Take a course while a ball waits in the cradle. */
  choose(side) {
    if (!this.choosing()) return;
    const s = this.s;
    this.choice = 0;
    if (side === 'right' && !s.tilted) {
      this.surge = SURGE_TIME;
      this.pot = SCORE.meridianJackpot;
      this.charged = false;
      // The throw never lands the same way twice, so the way back has to be played.
      this.gate.release('surge', (s.rng() - 0.5) * 320);
      s.say('SURGE', 'one ramp or orbit charges the gate', '#ffb547', true);
      s.cue('meridianRelease', { route: 'surge' });
      return;
    }
    this.gate.release('stabilize');
    s.cue('meridianRelease', { route: 'stabilize' });
    if (s.tilted) return;
    s.ballSave = Math.max(s.ballSave, STABILIZE_SAVE);
    s.ballSaveArmed = true;
    if (!s.kickback) {
      s.kickback = true;
      s.cue('kickbackLit');
    }
    const want = s.nextGoal().route;
    if (want) s.turnSwitchTo(want);
    s.say('STABILIZE', `ball save · kickback lit${want ? ` · switch to ${want.toUpperCase()}` : ''}`, '#9fd3ff', true);
  }

  tick(dt, interactive) {
    const s = this.s;
    if (this.choice > 0) {
      if (this.choice <= dt) this.choose('left');
      else this.choice -= dt;
    }
    if (this.surge > 0 && interactive) {
      this.surge = Math.max(0, this.surge - dt);
      if (this.surge === 0) s.say('SURGE FADES', 'three new shots reopen the gate', '#ffb547');
    }
    // The doors never move for a gate that a ball is using, and stay shut through multiball.
    this.gate.wanted = !this.gate.ball && !s.multiball && !s.finale && !s.over && (this.surge > 0 ? this.charged : this.latches.size >= LATCHES);
  }

  /** The last ball drained: the surge is lost; drawn latches stay for the next ball. */
  endBall() {
    this.surge = 0;
    this.choice = 0;
    this.sealedHint = false;
    this.gate.wanted = false;
  }
}

function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}
