// Twin Moons: locking a moon in the cradle, the multiball two locks start, and its jackpots.
// These are GameSession methods, kept here by responsibility.

import { SCORE, cappedMultiplier } from './scoring.js';
import { fmt, setTimeoutFree } from './session-shared.js';

export const multiballRules = {
  /** The Moon Cradle: lock, start multiball, or (during multiball) pay a jackpot and kick out. */
  onLunar(ball) {
    const m = this.machine;
    if (this.multiball) {
      this.jackpot('cradle');
      this.kickFromCradle(ball);
      return;
    }
    ball.life = 'locked';
    m.lockBall(ball);
    this.add(SCORE.lock);
    const n = m.cradle.length;
    this.light('twinMoons', `lock${Math.min(2, n)}`);
    this.cue('lock', { n });
    if (n < 2) {
      this.say('MOON LOCK 1', 'one more LUNAR shot starts multiball', '#9fd3ff', true);
      this.serve().life = 'plunger';
      return;
    }
    // The second moon: both cradle balls drop back into play and a third is fired from the plunger.
    setTimeoutFree(this, 0.6, () => this.startMultiball(1));
  },

  kickFromCradle(ball) {
    this.machine.lockBall(ball);
    for (const b of this.machine.releaseCradle(1)) b.life = 'playfield';
    this.cue('kickout');
  },

  /** Release the cradle and fire `extra` more balls from the plunger: the game's ball count is untouched. */
  startMultiball(extra = 0) {
    if (this.over || this.multiball) return;
    const m = this.machine;
    const released = m.releaseCradle();
    for (const b of released) b.life = 'playfield';
    for (let i = 0; i < extra; i++) {
      setTimeoutFree(this, 0.5 + i * 1.2, () => {
        if (this.over || !this.multiball) return;
        this.serve();
        setTimeoutFree(this, 0.3, () => m.autoLaunch(0.92));
      });
    }
    this.multiball = true;
    this.ballSave = Math.max(this.ballSave, 10);
    this.ballSaveArmed = true;
    this.light('twinMoons', 'multiball');
    this.tally.multiballs += 1;
    this.say('TWIN MOON MULTIBALL', 'jackpots: both ramps and the cradle', '#9fd3ff', true);
    this.cue('event', { name: 'multiball' });
  },

  jackpot(where) {
    // The same jackpot shot repeated inside REPEAT_WINDOW pays half: no farming the cradle.
    const twin = this.progress.restored('twinMoons') ? 2 : 1;
    const mult = cappedMultiplier(this.radiantFactor(), twin, this.repeatFactor(`jackpot-${where}`));
    const v = this.add(SCORE.jackpot, mult, 'jackpots');
    const p = this.progress;
    if (!p.has('twinMoons', 'jackpot1')) this.light('twinMoons', 'jackpot1');
    else if (!p.has('twinMoons', 'jackpot2')) this.light('twinMoons', 'jackpot2');
    this.say('JACKPOT', fmt(v), '#e2f3ff', true);
    this.cue('jackpot', { where, v, base: SCORE.jackpot, mult });
    this.tally.jackpots += 1;
  },
};
