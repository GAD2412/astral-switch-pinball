// The two events that take over the table: the Eclipse and its super jackpot, and The Last
// Observatory finale with its three phases.
// These are GameSession methods, kept here by responsibility.

import { SCORE } from './scoring.js';
import { COMPASS, ECLIPSE_TIME, fmt, setTimeoutFree } from './session-shared.js';

export const eventRules = {
  checkEclipse() {
    const p = this.progress;
    if (p.has('eclipseGate', 'eclipse') || this.eclipse > 0) return;
    if (p.has('eclipseGate', 'deep1') && p.has('eclipseGate', 'deep2') && p.has('eclipseGate', 'syzygy')) {
      if (this.multiball) {
        if (!this.eclipsePending) this.say('ECLIPSE LIT', 'starts when multiball ends', '#cb557a');
        this.eclipsePending = true;
      } else this.startEclipse();
    }
  },

  startEclipse() {
    this.eclipsePending = false;
    if (this.progress.has('eclipseGate', 'super')) return;
    this.eclipse = ECLIPSE_TIME;
    this.light('eclipseGate', 'eclipse');
    this.turnSwitchTo('deep');
    this.say('ECLIPSE', 'the switch turns DEEP · loop it for the super jackpot', '#cb557a', true);
    this.cue('event', { name: 'eclipse' });
  },

  startFinale() {
    if (this.finale || this.over) return;
    this.radiant = 0;
    this.eclipse = 0;
    this.eclipsePending = false;
    this.finale = { phase: 'align', shots: ['leftOrbit', 'telescope', 'rightOrbit'] };
    this.multiball = true;
    this.ballSave = 15;
    this.ballSaveArmed = true;
    const m = this.machine;
    for (const b of m.releaseCradle()) b.life = 'playfield';
    let feeds = Math.max(0, 4 - this.liveBalls().length);
    const feed = () => {
      if (feeds <= 0 || this.over) return;
      feeds -= 1;
      if (!m.ballOnPlunger()) {
        const b = this.serve();
        b.life = 'plunger';
        setTimeoutFree(this, 0.35, () => m.autoLaunch(0.92));
      }
      setTimeoutFree(this, 1.4, feed);
    };
    feed();
    this.say('THE LAST OBSERVATORY', 'align the switch to DEEP', '#fff3c9', true);
    this.tally.finale = Math.max(this.tally.finale, 1);
    this.cue('event', { name: 'finale' });
    if (m.switch.pendingRoute() === 'deep') this.finaleAdvance();
  },

  finaleAdvance() {
    const f = this.finale;
    this.tally.finale = Math.max(this.tally.finale, { align: 2, restore: 3, final: 4 }[f.phase] ?? 1);
    if (f.phase === 'align') {
      f.phase = 'restore';
      this.say('RESTORE THE SKY', 'Left Orbit · Telescope · Right Orbit', '#fff3c9', true);
    } else if (f.phase === 'restore') {
      f.phase = 'final';
      this.say('OPEN THE DOME', 'Orrery Ramp on DEEP', '#fff3c9', true);
    } else if (f.phase === 'final') {
      f.phase = 'done';
      const v = this.add(SCORE.finale, 1, 'sky');
      this.say('THE SKY IS RESTORED', fmt(v), '#fff3c9', true);
      this.cue('event', { name: 'finaleWon', v });
      this.tally.finale = 5;
      this.tally.skies += 1;
    }
  },

  endFinale() {
    const won = this.finale?.phase === 'done';
    this.finale = null;
    if (won) {
      // A new sky: constellations reset for another lap, score and ball count kept.
      this.progress.reset();
      this.compassOrder = this.shuffle([...COMPASS]);
      this.compassStep = 0;
    } else {
      // The finale can be retried: Eclipse's super lit again so restoring it reopens the dome.
      this.progress.lit.get('eclipseGate').delete('super');
      this.progress.restoredAt.delete('eclipseGate');
    }
  },
};
