// A ball's life: served and armed for the skill shot, nudged (or tilted), thrown back by the
// Comet Kickback, saved or drained, and the end-of-ball bonus.
// These are GameSession methods, kept here by responsibility.

import { KICKBACK } from '../table/table-layout.js';
import { SCORE } from './scoring.js';
import { BALLS_PER_GAME, BALL_SAVE, SKILL_SHOT_TIME, TILT_WARNINGS, fmt, setTimeoutFree } from './session-shared.js';

export const ballRules = {
  startBall() {
    const p = this.progress;
    this.ballSave = p.restored('navigator') ? 12 : BALL_SAVE;
    if (p.restored('solarPhoenix') && !this.kickback) {
      this.kickback = true;
      this.cue('kickbackLit');
    }
    this.ballSaveArmed = true;
    this.tiltWarnings = 0;
    this.tilted = false;
    this.machine.world.tiltLocked = false;
    this.bumperHits = 0;
    this.skillShot = SKILL_SHOT_TIME;
    this.skillArmed = true;
    this.serve();
  },

  serve() {
    const b = this.machine.serveBall();
    b.life = 'plunger';
    return b;
  },

  nudge(dir) {
    if (this.over || this.tilted) return;
    this.machine.nudge(dir * 140, -90);
    this.tiltMeter = (this.tiltMeter ?? 0) + 1;
    this.cue('nudge');
    if (this.tiltMeter >= 2.2) {
      this.tiltMeter = 0;
      this.tiltWarnings += 1;
      if (this.tiltWarnings >= TILT_WARNINGS) {
        this.tilted = true;
        this.machine.world.tiltLocked = true;
        this.say('TILT', 'flippers dead until the ball drains', '#ff6b6b', true);
        this.cue('tilt');
      } else {
        this.say('DANGER', `tilt warning ${this.tiltWarnings} of ${TILT_WARNINGS - 1}`, '#ff9b6b');
        this.cue('warning');
      }
    }
  },

  /** The kickback arm throws a ball back up the left outlane: once per lighting, never twice for one ball. */
  fireKickback(ball) {
    if (!this.kickback || ball.kickedBack || this.tilted) return;
    this.kickback = false;
    ball.kickedBack = true;
    const [ax, ay] = KICKBACK.aim;
    const l = Math.hypot(ax, ay);
    ball.vx = (ax / l) * KICKBACK.speed;
    ball.vy = (ay / l) * KICKBACK.speed;
    this.machine.markStruck('kickback');
    this.add(SCORE.sling * 10);
    this.say('KICKBACK', 'clear the Comets to relight', '#ffb547');
    this.cue('kickback');
  },

  onDrain(ball) {
    const m = this.machine;
    m.world.removeBall(ball);
    ball.life = 'drained';
    const inPlay = this.liveBalls().length;
    if (this.ballSaveArmed && this.ballSave > 0 && !this.tilted) {
      ball.life = 'saved';
      this.say('BALL SAVED', '', '#9fd3ff');
      this.cue('save');
      const b = this.serve();
      b.life = 'plunger';
      if (inPlay > 0) setTimeoutFree(this, 0.4, () => m.autoLaunch(0.92));
      return;
    }
    this.cue('drain', { last: inPlay === 0 });
    if (inPlay >= 2) return;
    if (inPlay === 1) {
      if (this.multiball) {
        this.multiball = false;
        if (this.finale) {
          this.say(this.finale.phase === 'done' ? 'FINALE COMPLETE' : 'THE DOME CLOSES', '', '#fff3c9', true);
          this.endFinale();
        } else this.say('MULTIBALL ENDS', '', '#9fd3ff');
      }
      return;
    }
    // Last ball gone (locked balls stay in the cradle for the next ball).
    this.multiball = false;
    this.radiant = 0;
    this.eclipse = 0;
    if (this.finale) this.endFinale();
    this.meridian.endBall();
    this.endBall();
  },

  endBall() {
    const bonus = this.tilted ? 0 : (this.stats.ramps * SCORE.bonusPerRamp + this.stats.targets * SCORE.bonusPerTarget + this.progress.restoredCount() * SCORE.bonusPerConstellation) * this.bonusX;
    this.score += bonus;
    this.tally.points.bonus += bonus;
    this.lastBonus = { bonus, x: this.bonusX, ball: this.ballNumber };
    this.cue('bonus', { bonus });
    this.stats = { ramps: 0, targets: 0 };
    this.bonusX = 1;
    if (this.ballNumber >= BALLS_PER_GAME) {
      this.over = true;
      this.cue('gameOver');
      return;
    }
    this.ballNumber += 1;
    this.say(`BALL ${this.ballNumber}`, `bonus ${fmt(bonus)}`, '#e9dcc0', true);
    this.startBall();
  },
};
