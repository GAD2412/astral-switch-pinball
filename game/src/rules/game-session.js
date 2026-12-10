// One game of Astral Switch: balls, score, ball save, tilt, and every rule that turns what the
// machine reports into progress. The machine moves the balls; the session decides what they meant.
//
// Ball lifecycle (each ball carries `life`):
//   plunger → playfield ⇄ ramp → switch (held in the turret) → ramp → playfield
//                                 ramp → locked (Moon Cradle) → releasing → playfield
//   playfield → drained → saved (ball save re-feeds the plunger) | lost
// Timed windows (Syzygy, combos, Radiant, Eclipse, the skill shot) count only interactive time:
// while every live ball sits on the plunger or in the turret, their clocks hold.
//
// Event policy:
//   - Constellation progress persists across balls and is kept for the whole game.
//   - Radiant ×2 and Syzygy ×2/×3 stack on ramp and route values, capped at ×6.
//   - Twin Moon Multiball and Radiant can run together. Eclipse never starts during multiball:
//     it waits, lit, and starts when multiball ends.
//   - The Last Observatory finale suspends every other event; nothing resumes after it.
//   - Multiball ends when one ball is left. Timed windows end when the last ball drains.
//   - Ball save returns the ball to the plunger without ending any event.
//   - A shot repeated within REPEAT_WINDOW scores half, and bumpers stop paying after 40 hits a ball.

import { KICKBACK, PLUNGER } from '../table/table-layout.js';
import { ROUTES } from '../table/astral-switch.js';
import { TableMachine } from '../table/table-machine.js';
import { CONSTELLATIONS, ConstellationProgress } from './constellations.js';
import { REPEAT_WINDOW, SCORE, cappedMultiplier } from './scoring.js';
import { ComboCounter, SyzygyChain } from './syzygy-combos.js';
import { LATCHES, Meridian } from './meridian.js';

export const BALLS_PER_GAME = 3;
export const BALL_SAVE = 8;
export const RADIANT_TIME = 20;
export const ECLIPSE_TIME = 25;
export const SKILL_SHOT_TIME = 6;
const TILT_WARNINGS = 3;
const BALL_SEARCH = 5;
const COMPASS = ['compassN', 'compassE', 'compassS', 'compassW'];
const SHOT_LABEL = {
  orbit: 'ORBIT',
  orrery: 'ORRERY RAMP',
  telescope: 'TELESCOPE RAMP',
};

/** Small deterministic RNG (mulberry32) so a seed replays the same compass order and callouts. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class GameSession {
  constructor({ seed = 7, practice = null } = {}) {
    this.machine = new TableMachine();
    this.rng = makeRng(seed);
    this.progress = new ConstellationProgress();
    this.syzygy = new SyzygyChain();
    this.combo = new ComboCounter();
    this.meridian = new Meridian(this);
    this.practice = practice;
    /** Messages for the HUD: { text, sub, color, t, big }. */
    this.callouts = [];
    /** Sound and light cues for the presentation layer: { type, ... }, drained each frame. */
    this.cues = [];
    this.newGame();
  }

  newGame() {
    this.machine.reset();
    this.progress.reset();
    this.syzygy.reset();
    this.meridian.reset();
    this.score = 0;
    this.ballNumber = 1;
    this.over = false;
    this.time = 0;
    this.bonusX = 1;
    this.stats = { ramps: 0, targets: 0 };
    this.topLanes = new Set();
    this.compassOrder = this.shuffle([...COMPASS]);
    this.compassStep = 0;
    this.radiant = 0;
    this.eclipse = 0;
    this.eclipsePending = false;
    this.multiball = false;
    this.finale = null;
    /** Comet Kickback: lit by clearing the Comet bank, stays lit until it fires once. */
    this.kickback = false;
    this.lastShot = new Map();
    this.highlight = null;
    /** What this game achieved, for the results card and the Atlas records (read only by the HUD). */
    this.tally = { bestCombo: 1, shots: 0, jackpots: 0, supers: 0, multiballs: 0, syzygies: 0, restored: new Set(), finale: 0, skies: 0, meridian: 0 };
    this.startBall();
    if (this.practice) this.applyPractice(this.practice);
  }

  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  /** Practice starts: real game states a player can choose from the title screen. Never recorded. */
  applyPractice(kind) {
    const p = this.progress;
    if (kind === 'twinMoons') {
      p.light('navigator', 'orbit', 0);
      p.light('navigator', 'orrery', 0);
      this.machine.switch.reset('lunar');
    } else if (kind === 'eclipse') {
      p.light('eclipseGate', 'deep1', 0);
      p.light('eclipseGate', 'deep2', 0);
      this.machine.switch.reset('deep');
    } else if (kind === 'finale') {
      for (const c of CONSTELLATIONS) for (const n of c.nodes) if (!(c.id === 'eclipseGate' && n === 'super')) p.light(c.id, n, 0);
      this.machine.switch.reset('deep');
      this.eclipsePending = false;
    }
  }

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
  }

  serve() {
    const b = this.machine.serveBall();
    b.life = 'plunger';
    return b;
  }

  liveBalls() {
    return this.machine.world.balls.filter((b) => b.active || b === this.machine.switch.held || b === this.machine.meridian.ball);
  }

  /** True when some live ball is in play (not waiting on the plunger, not held in the turret). */
  interactive() {
    return this.machine.world.balls.some((b) => b.active && b.life !== 'plunger');
  }

  say(text, sub = '', color = '#ffe1a0', big = false) {
    this.callouts.push({ text, sub, color, t: 0, big });
    if (this.callouts.length > 4) this.callouts.shift();
  }

  cue(type, extra = {}) {
    this.cues.push({ type, ...extra });
  }

  add(points, mult = 1) {
    if (this.tilted) return 0;
    const total = Math.round(points * mult);
    this.score += total;
    return total;
  }

  /** The repeat guard: the same shot again inside REPEAT_WINDOW pays half. */
  repeatFactor(shot) {
    const last = this.lastShot.get(shot);
    this.lastShot.set(shot, this.time);
    return last !== undefined && this.time - last < REPEAT_WINDOW ? 0.5 : 1;
  }

  radiantFactor() {
    return this.radiant > 0 ? 2 : 1;
  }

  // ---- input -------------------------------------------------------------------------------

  flip(side, down) {
    if (this.over) return;
    const f = side === 'left' ? this.machine.flipperL : this.machine.flipperR;
    if (down && !f.pressed && !this.tilted) this.cue('flipper', { side });
    // A fresh press while the Meridian cradle holds a ball is the course choice.
    if (down && !f.pressed && this.meridian.choosing()) this.meridian.press(side);
    f.pressed = down && !this.tilted;
  }

  plunger(held, dt) {
    if (this.over) return;
    this.machine.setPlunger(held, dt);
  }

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
  }

  // ---- the frame ---------------------------------------------------------------------------

  /** Advance one fixed physics step and apply the rules to what happened. */
  step(dt) {
    if (this.over) return;
    this.time += dt;
    const events = this.machine.step(dt);
    for (const e of events) this.handle(e);
    const interactive = this.interactive();
    this.syzygy.tick(dt, interactive);
    this.combo.tick(dt, interactive);
    this.meridian.tick(dt, interactive);
    this.tiltMeter = Math.max(0, (this.tiltMeter ?? 0) - dt * 0.8);
    for (const c of this.callouts) c.t += dt;
    this.callouts = this.callouts.filter((c) => c.t < (c.big ? 3.2 : 2.4));
    if (interactive) {
      if (this.ballSaveArmed) this.ballSave = Math.max(0, this.ballSave - dt);
      if (this.skillArmed) {
        this.skillShot -= dt;
        if (this.skillShot <= 0) this.skillArmed = false;
      }
      if (this.radiant > 0) {
        this.radiant = Math.max(0, this.radiant - dt);
        if (this.radiant === 0) this.say('RADIANT ENDS', 'clear the Comets again to relight', '#ffb547');
      }
      if (this.eclipse > 0) {
        this.eclipse = Math.max(0, this.eclipse - dt);
        if (this.eclipse === 0) this.say('ECLIPSE PASSES', 'a DEEP loop relights it', '#cb557a');
      }
    }
    for (const b of this.machine.world.balls) {
      // A weak plunge that rolls back down the shooter lane is waiting on the plunger again.
      if (b.active && b.life !== 'plunger' && b.x > PLUNGER.laneLeft && b.y > PLUNGER.restY - 16 && Math.abs(b.vy) < 30) b.life = 'plunger';
    }
    const holding = this.machine.flipperL.pressed || this.machine.flipperR.pressed;
    for (const b of this.machine.stuckBalls(BALL_SEARCH)) {
      if (b.life === 'locked' || (holding && b.y > 600)) continue;
      this.machine.kickStuck(b);
      this.cue('kick');
    }
    if (this.eclipsePending && !this.multiball && !this.finale) this.startEclipse();
    this.tickTimers(dt);
  }

  handle(e) {
    const m = this.machine;
    switch (e.type) {
      case 'launch':
        for (const b of m.world.balls) if (b.life === 'plunger' && b.active && b.vy < -300) b.life = 'playfield';
        this.cue('launch', { strength: e.strength });
        break;
      case 'hit':
        this.onHit(e);
        break;
      case 'flipperHit':
        this.cue('flipperHit', { speed: e.speed, x: e.ball.x, y: e.ball.y, side: e.id === 'flipperL' ? 'left' : 'right' });
        break;
      case 'rail':
        this.cue('rail', { speed: e.speed, layer: e.layer });
        break;
      case 'ballClack':
        this.cue('clack', { speed: e.speed });
        break;
      case 'cross':
        this.onCross(e);
        break;
      case 'layer':
        this.onLayer(e);
        break;
      case 'enter':
        this.onEnter(e);
        break;
      case 'switchCaught':
        e.ball.life = 'switch';
        this.onOrreryMade();
        break;
      case 'switchFired':
        e.ball.life = 'ramp';
        this.cue('switchFire', { route: e.route });
        break;
      case 'switchTurned':
        this.cue('switchTurn', { route: e.route });
        break;
      case 'meridianCaught':
        e.ball.life = 'meridian';
        this.meridian.onCaught();
        break;
      case 'meridianLanded':
        e.ball.life = 'playfield';
        break;
      case 'drain':
        this.onDrain(e.ball);
        break;
      default:
        break;
    }
  }

  onHit(e) {
    const m = this.machine;
    m.markStruck(e.id);
    if (e.kind === 'meridian') {
      this.meridian.onSealedHit();
      return;
    }
    if (e.kind === 'bumper') {
      this.bumperHits += 1;
      const pays = this.bumperHits <= 40;
      const v = this.add(pays ? SCORE.bumper : 10, this.radiantFactor());
      this.cue('bumper', { id: e.id, speed: e.speed, v });
      return;
    }
    if (e.kind === 'sling') {
      if (!e.kicked) return;
      this.add(SCORE.sling);
      this.cue('sling', { id: e.id, x: e.ball.x, y: e.ball.y });
      return;
    }
    if (e.kind === 'drop') {
      const wall = m.drops.find((d) => d.id === e.id);
      if (!wall || !wall.enabled) return;
      wall.enabled = false;
      this.stats.targets += 1;
      this.add(SCORE.drop);
      this.cue('drop', { id: e.id, x: e.ball.x, y: e.ball.y });
      if (m.dropsDown() === m.drops.length) this.onCometBank();
      return;
    }
    if (e.kind === 'standup') {
      if (e.speed < 90) return;
      this.stats.targets += 1;
      this.cue('standup', { id: e.id, x: e.ball.x, y: e.ball.y, speed: e.speed });
      if (e.id === 'alignBack' || e.id === 'alignFwd') {
        if (this.finale && this.finale.phase !== 'align') {
          this.add(SCORE.compassWrong);
          return;
        }
        const route = m.switch.request(e.id === 'alignFwd' ? 1 : -1);
        this.add(SCORE.compassWrong);
        this.say(`ALIGN ${route.toUpperCase()}`, 'the Astral Switch turns', routeColor(route));
        if (this.finale?.phase === 'align' && route === 'deep') this.finaleAdvance();
        return;
      }
      if (COMPASS.includes(e.id)) this.onCompass(e.id);
    }
  }

  onCompass(id) {
    if (this.finale) {
      this.add(SCORE.compassWrong);
      return;
    }
    if (this.progress.restored('brokenCompass')) {
      // The mended compass is a route selector: N Solar, E Lunar, S Deep, W one step back.
      const sw = this.machine.switch;
      const want = { compassN: 'solar', compassE: 'lunar', compassS: 'deep' }[id];
      const turn = want ? stepsTo(sw.pendingRoute(), want) : -1;
      const route = turn !== 0 ? sw.request(turn) : sw.pendingRoute();
      this.add(SCORE.compassRight);
      this.say(`COMPASS → ${route.toUpperCase()}`, '', routeColor(route));
      return;
    }
    const want = this.compassOrder[this.compassStep];
    if (id !== want) {
      this.add(SCORE.compassWrong);
      this.cue('wrong');
      return;
    }
    this.add(SCORE.compassRight);
    this.compassStep += 1;
    const route = this.machine.switch.request(1);
    this.light('brokenCompass', `c${this.compassStep}`);
    if (!this.progress.restored('brokenCompass')) this.say(`COMPASS ${this.compassStep}/4`, `switch turns to ${route.toUpperCase()}`, '#54d7c5');
  }

  onCometBank() {
    const v = this.add(SCORE.dropBank);
    if (!this.kickback && !this.finale) {
      this.kickback = true;
      this.say('KICKBACK LIT', 'the left outlane will throw one ball back', '#ffb547');
      this.cue('kickbackLit');
    } else this.say('COMET BANK', '', '#ffb547');
    this.cue('bank', { v, kickback: this.kickback });
    const p = this.progress;
    if (!p.has('solarPhoenix', 'comets')) this.light('solarPhoenix', 'comets');
    this.maybeRadiant();
    setTimeoutFree(this, 1.2, () => this.machine.raiseDrops());
  }

  maybeRadiant() {
    const p = this.progress;
    if (this.radiant > 0 || p.has('solarPhoenix', 'phoenix') || this.finale) return;
    if (p.has('solarPhoenix', 'solar1') && p.has('solarPhoenix', 'solar2') && p.has('solarPhoenix', 'comets')) {
      this.radiant = RADIANT_TIME;
      this.light('solarPhoenix', 'radiant');
      this.say('RADIANT', 'every score ×2 · Telescope = PHOENIX', '#ffb547', true);
      this.cue('event', { name: 'radiant' });
    }
  }

  onCross(e) {
    if (e.id === 'spinner') {
      const spins = Math.min(12, Math.round(e.speed / 220));
      this.add(SCORE.spinnerSpin * spins);
      this.cue('spinner', { spins });
      return;
    }
    if ((e.id === 'leftOrbitLane' || e.id === 'rightOrbitLane') && e.dir === 1) this.onMajorShot('orbit', e.id === 'leftOrbitLane' ? 'leftOrbit' : 'rightOrbit');
    if ((e.id === 'outlaneL' || e.id === 'outlaneR') && e.dir === 1) this.cue('outlane');
    if (e.id === 'kickback' && e.dir === 1) this.fireKickback(e.ball);
  }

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
  }

  onLayer(e) {
    if (e.dir !== 1) {
      if (e.id === 'orreryMouth' || e.id === 'telescopeMouth') e.ball.life = 'playfield';
      return;
    }
    if (e.id === 'orreryMouth' || e.id === 'telescopeMouth') {
      e.ball.life = 'ramp';
      this.cue('rampEnter', { id: e.id, x: e.ball.x, y: e.ball.y });
    } else if (e.id === 'solarExit') {
      e.ball.life = 'playfield';
      this.onRoute('solar');
    } else if (e.id === 'deepExit' || e.id === 'telescopeExit') {
      e.ball.life = 'playfield';
    }
  }

  onEnter(e) {
    const id = e.id;
    if (id === 'laneA' || id === 'laneB' || id === 'laneC') {
      if (this.topLanes.has(id)) return;
      this.topLanes.add(id);
      this.add(SCORE.topLane);
      this.cue('lane');
      if (this.topLanes.size === 3) {
        this.topLanes.clear();
        this.bonusX = Math.min(5, this.bonusX + 1);
        this.add(SCORE.topLanesComplete);
        this.say(`BONUS ×${this.bonusX}`, 'planet lanes complete', '#ffe1a0');
      }
    } else if (id === 'telescopeApex') {
      this.onTelescopeMade();
    } else if (id === 'deepLoop') {
      this.onRoute('deep');
    } else if (id === 'moonCradle') {
      this.onRoute('lunar', e.ball);
    }
  }

  onOrreryMade() {
    this.stats.ramps += 1;
    if (this.skillArmed) {
      this.skillArmed = false;
      const v = this.add(SCORE.skillShot);
      this.say('SKILL SHOT', 'Orrery Ramp straight from the plunge', '#ffe1a0', true);
      this.cue('event', { name: 'skill', v });
    }
    this.onMajorShot('orrery', 'orrery');
    if (this.multiball) this.jackpot('orrery');
    if (this.finale?.phase === 'final') {
      if (this.machine.switch.route === 'deep') this.finaleAdvance();
    }
  }

  onTelescopeMade() {
    this.stats.ramps += 1;
    this.onMajorShot('telescope', 'telescope');
    if (this.radiant > 0 && !this.progress.has('solarPhoenix', 'phoenix')) {
      const v = this.add(SCORE.phoenixJackpot, this.radiantFactor());
      this.light('solarPhoenix', 'phoenix');
      this.radiant = 0;
      this.say('PHOENIX JACKPOT', fmt(v), '#ffb547', true);
      this.cue('jackpot', { where: 'telescope', v, tier: 'phoenix' });
      this.tally.jackpots += 1;
    } else if (this.multiball) this.jackpot('telescope');
  }

  /** Orbits and ramps: combo, Navigator nodes, and the finale's lit shots. */
  onMajorShot(kind, insert) {
    const level = this.combo.hit(insert);
    this.tally.shots += 1;
    this.meridian.onShot(insert);
    this.tally.bestCombo = Math.max(this.tally.bestCombo, level + 1);
    const base = kind === 'orbit' ? SCORE.orbit : kind === 'orrery' ? SCORE.orreryRamp : SCORE.telescopeRamp;
    const mult = cappedMultiplier(this.radiantFactor(), this.repeatFactor(insert));
    const v = this.add(base, mult);
    this.highlight = { insert, t: this.time };
    const cv = level > 0 ? this.add(SCORE.combo * level) : 0;
    this.cue('shot', { kind, insert, v: v + cv, level });
    if (level > 0) {
      this.say(`COMBO ×${level + 1}`, SHOT_LABEL[kind], '#ffe1a0');
    } else if (kind !== 'orrery') this.say(SHOT_LABEL[kind], fmt(v), '#e9dcc0');
    if (!this.finale) this.light('navigator', kind);
    if (this.finale?.phase === 'restore' && this.finale.shots.includes(insert)) {
      this.finale.shots = this.finale.shots.filter((s) => s !== insert);
      this.add(SCORE.jackpot);
      this.say('STAR RESTORED', `${this.finale.shots.length} to go`, '#ffe1a0');
      if (this.finale.shots.length === 0) this.finaleAdvance();
    }
  }

  /** A ball finished a route of the Astral Switch. */
  onRoute(route, ball = null) {
    const deepSky = route === 'deep' && this.progress.restored('eclipseGate') ? 2 : 1;
    const mult = cappedMultiplier(this.syzygy.multiplierFor(route), this.radiantFactor(), deepSky);
    const v = this.add(SCORE.route[route], mult);
    const chain = this.syzygy.add(route);
    this.cue('route', { route, v });
    if (chain.syzygy) {
      const sv = this.add(SCORE.syzygy[3], this.radiantFactor());
      this.say('SYZYGY', `Solar · Lunar · Deep aligned  ${fmt(sv)}`, '#fff3c9', true);
      this.cue('event', { name: 'syzygy', v: sv });
      this.tally.syzygies += 1;
      if (!this.finale) this.light('eclipseGate', 'syzygy');
    } else if (chain.length >= 2) {
      this.say(`SYZYGY ×${chain.length}`, `${route.toUpperCase()} ${fmt(v)} · next: a new route`, routeColor(route));
    } else if (route !== 'lunar') {
      this.say(`${route.toUpperCase()} ROUTE`, fmt(v), routeColor(route));
    }
    if (this.finale) {
      if (route === 'lunar' && ball) this.kickFromCradle(ball);
      return;
    }
    if (route === 'solar') {
      const p = this.progress;
      if (!p.has('solarPhoenix', 'solar1')) this.light('solarPhoenix', 'solar1');
      else if (!p.has('solarPhoenix', 'solar2')) this.light('solarPhoenix', 'solar2');
      this.maybeRadiant();
    } else if (route === 'deep') {
      const p = this.progress;
      if (this.eclipse > 0) {
        const sv = this.add(SCORE.eclipseSuper, this.radiantFactor());
        this.eclipse = 0;
        this.light('eclipseGate', 'super');
        this.say('ECLIPSE SUPER JACKPOT', fmt(sv), '#ff8fb1', true);
        this.cue('jackpot', { where: 'deep', v: sv, tier: 'super' });
        this.tally.supers += 1;
      } else if (!p.has('eclipseGate', 'deep1')) this.light('eclipseGate', 'deep1');
      else if (!p.has('eclipseGate', 'deep2')) this.light('eclipseGate', 'deep2');
      else if (p.has('eclipseGate', 'eclipse') && !p.has('eclipseGate', 'super')) this.eclipsePending = true;
    } else if (route === 'lunar' && ball) {
      this.onLunar(ball);
    }
    this.checkEclipse();
  }

  checkEclipse() {
    const p = this.progress;
    if (p.has('eclipseGate', 'eclipse') || this.eclipse > 0) return;
    if (p.has('eclipseGate', 'deep1') && p.has('eclipseGate', 'deep2') && p.has('eclipseGate', 'syzygy')) {
      if (this.multiball) {
        if (!this.eclipsePending) this.say('ECLIPSE LIT', 'starts when multiball ends', '#cb557a');
        this.eclipsePending = true;
      } else this.startEclipse();
    }
  }

  /** Ask the turret to end on a named route. */
  turnSwitchTo(route) {
    const turn = stepsTo(this.machine.switch.pendingRoute(), route);
    if (turn !== 0) this.machine.switch.request(turn);
  }

  startEclipse() {
    this.eclipsePending = false;
    if (this.progress.has('eclipseGate', 'super')) return;
    this.eclipse = ECLIPSE_TIME;
    this.light('eclipseGate', 'eclipse');
    this.turnSwitchTo('deep');
    this.say('ECLIPSE', 'the switch turns DEEP · loop it for the super jackpot', '#cb557a', true);
    this.cue('event', { name: 'eclipse' });
  }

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
  }

  kickFromCradle(ball) {
    this.machine.lockBall(ball);
    for (const b of this.machine.releaseCradle(1)) b.life = 'playfield';
    this.cue('kickout');
  }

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
  }

  jackpot(where) {
    // The same jackpot shot repeated inside REPEAT_WINDOW pays half: no farming the cradle.
    const twin = this.progress.restored('twinMoons') ? 2 : 1;
    const v = this.add(SCORE.jackpot, cappedMultiplier(this.radiantFactor(), twin, this.repeatFactor(`jackpot-${where}`)));
    const p = this.progress;
    if (!p.has('twinMoons', 'jackpot1')) this.light('twinMoons', 'jackpot1');
    else if (!p.has('twinMoons', 'jackpot2')) this.light('twinMoons', 'jackpot2');
    this.say('JACKPOT', fmt(v), '#e2f3ff', true);
    this.cue('jackpot', { where, v });
    this.tally.jackpots += 1;
  }

  light(id, node) {
    const r = this.progress.light(id, node, this.time);
    if (!r) return;
    this.cue('node', { id, node });
    if (r === 'restored') {
      const c = CONSTELLATIONS.find((x) => x.id === id);
      const v = this.add(SCORE.constellation);
      this.say(`${c.name} RESTORED`, `${fmt(v)} · ${this.progress.restoredCount()} of 5`, c.color, true);
      this.cue('constellation', { id });
      this.tally.restored.add(id);
      if (this.progress.restoredCount() === 5 && !this.finale) setTimeoutFree(this, 2.5, () => this.startFinale());
    }
  }

  // ---- The Last Observatory ------------------------------------------------------------------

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
  }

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
      const v = this.add(SCORE.finale);
      this.say('THE SKY IS RESTORED', fmt(v), '#fff3c9', true);
      this.cue('event', { name: 'finaleWon', v });
      this.tally.finale = 5;
      this.tally.skies += 1;
    }
  }

  // ---- drains ---------------------------------------------------------------------------------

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
  }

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
  }

  endBall() {
    const bonus = this.tilted ? 0 : (this.stats.ramps * SCORE.bonusPerRamp + this.stats.targets * SCORE.bonusPerTarget + this.progress.restoredCount() * SCORE.bonusPerConstellation) * this.bonusX;
    this.score += bonus;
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
  }

  // ---- for the HUD -------------------------------------------------------------------------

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
  }

  /** Run the delayed actions queued by setTimeoutFree. */
  tickTimers(dt) {
    if (!this.timers) return;
    for (const t of this.timers) t.left -= dt;
    const due = this.timers.filter((t) => t.left <= 0);
    this.timers = this.timers.filter((t) => t.left > 0);
    for (const t of due) t.fn();
  }
}

/** Delayed actions on the session's own clock (never wall time), so runs stay deterministic. */
function setTimeoutFree(session, seconds, fn) {
  (session.timers ??= []).push({ left: seconds, fn });
}

export function routeColor(route) {
  return { solar: '#ffb547', lunar: '#9fd3ff', deep: '#b48cff' }[route] ?? '#ffe1a0';
}

function stepsTo(from, to) {
  const d = (ROUTES.indexOf(to) - ROUTES.indexOf(from) + ROUTES.length) % ROUTES.length;
  return d === 2 ? -1 : d;
}

function insertName(id) {
  return { leftOrbit: 'Left Orbit', rightOrbit: 'Right Orbit', telescope: 'Telescope', orrery: 'Orrery' }[id] ?? id;
}

export function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}

export { PLUNGER };
