// What to do next, in words: the one goal the HUD, the inserts and the rail lights all follow.
// These are GameSession methods, kept here by responsibility.

import { ROUTES } from '../table/astral-switch.js';
import { LATCHES } from './meridian.js';
import { SHOT_LABEL, fmt, insertName } from './session-shared.js';

export const goalRules = {
  /** The next goal, in words, for the Orrery dial. */
  nextGoal() {
    if (this.finale) {
      const f = this.finale;
      if (f.phase === 'align') return { title: 'ALIGN TO DEEP', detail: 'hit the ALIGN targets', inserts: ['center'], route: 'deep' };
      if (f.phase === 'restore') return { title: 'RESTORE THE SKY', detail: f.shots.map(insertName).join(' · '), inserts: f.shots };
      if (f.phase === 'final') return { title: 'OPEN THE DOME', detail: 'Orrery Ramp on DEEP', inserts: ['orrery'] };
      return { title: 'THE SKY IS RESTORED', detail: 'keep the balls alive', inserts: [] };
    }
    if (this.multiball) return { title: 'JACKPOTS LIT', detail: 'Orrery · Telescope · Moon Cradle', inserts: ['orrery', 'telescope'] };
    if (this.radiant > 0) return { title: 'PHOENIX JACKPOT', detail: 'Telescope Ramp, every score ×2', inserts: ['telescope'] };
    if (this.eclipse > 0) return { title: 'ECLIPSE SUPER', detail: 'Orrery Ramp on DEEP', inserts: ['orrery'] };
    const md = this.meridian;
    if (md.choosing()) return { title: 'CHOOSE YOUR COURSE', detail: '◀ STABILIZE · SURGE ▶', inserts: [] };
    if (md.surge > 0 && !md.charged) return { title: 'CHARGE THE GATE', detail: 'any ramp or orbit', inserts: ['orrery', 'telescope', 'leftOrbit', 'rightOrbit'] };
    if (md.surge > 0) return { title: 'MERIDIAN SURGE', detail: `centre gate pays ${fmt(md.pot)}`, inserts: ['center'] };
    if (md.latches.size >= LATCHES) return { title: 'MERIDIAN OPEN', detail: 'shoot the centre gate', inserts: ['center'] };
    const sw = this.machine.switch.pendingRoute();
    if (this.syzygy.routes.length > 0) {
      const missing = ROUTES.filter((r) => !this.syzygy.routes.includes(r));
      const names = missing.map((r) => r.toUpperCase()).join(' or ');
      // The switch already points at a route the chain holds: turning it comes first.
      if (!missing.includes(sw)) return { title: `TURN TO ${names}`, detail: `ALIGN targets, then the Orrery Ramp for SYZYGY ×${this.syzygy.routes.length + 1}`, inserts: ['center'], route: missing[0] };
      return { title: `SYZYGY ×${this.syzygy.routes.length + 1}`, detail: `Orrery Ramp on ${sw.toUpperCase()}`, inserts: ['orrery', 'center'] };
    }
    const c = this.progress.focus();
    if (!c) return { title: 'ALL RESTORED', detail: 'the dome is opening', inserts: [] };
    const p = this.progress;
    switch (c.id) {
      case 'navigator': {
        const left = c.nodes.filter((n) => !p.has(c.id, n));
        return { title: 'THE NAVIGATOR', detail: left.map((n) => SHOT_LABEL[n]).join(' · '), inserts: left.map((n) => (n === 'orbit' ? 'leftOrbit' : n)) };
      }
      case 'twinMoons':
        return sw === 'lunar'
          ? { title: 'LOCK A MOON', detail: 'Orrery Ramp on LUNAR', inserts: ['orrery'] }
          : { title: 'TURN TO LUNAR', detail: 'ALIGN targets, then the Orrery Ramp', inserts: ['center'], route: 'lunar' };
      case 'solarPhoenix':
        if (!p.has(c.id, 'solar2')) return sw === 'solar' ? { title: 'SOLAR ROUTE', detail: 'Orrery Ramp on SOLAR', inserts: ['orrery'] } : { title: 'TURN TO SOLAR', detail: 'ALIGN targets', inserts: ['center'], route: 'solar' };
        return { title: 'COMET BANK', detail: 'drop all three Comets', inserts: ['comet'] };
      case 'brokenCompass':
        return { title: 'BROKEN COMPASS', detail: `hit ${this.compassOrder[this.compassStep]?.slice(7)} next`, inserts: ['compass'] };
      case 'eclipseGate':
        if (!p.has(c.id, 'deep2')) return sw === 'deep' ? { title: 'DEEP ROUTE', detail: 'Orrery Ramp on DEEP', inserts: ['orrery'] } : { title: 'TURN TO DEEP', detail: 'ALIGN targets', inserts: ['center'], route: 'deep' };
        return { title: 'MAKE A SYZYGY', detail: 'three routes in a row', inserts: ['orrery', 'center'] };
      default:
        return { title: c.name, detail: c.hint, inserts: [] };
    }
  },
};
