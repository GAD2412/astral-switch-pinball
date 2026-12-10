// The machine: the physics world built from the table layout, with its moving parts wired in:
// flippers, plunger, the Astral Switch, the Comet drop bank and the Moon Cradle lock.
// Rules drive it through a small surface (press a flipper, pull the plunger, lock or release a ball).

import { FlipperBody } from '../physics/flipper-body.js';
import { LAYER_FLOOR, PhysicsWorld, makeBall, PHYSICS } from '../physics/physics-world.js';
import { AstralSwitch } from './astral-switch.js';
import { MeridianGate } from './meridian-gate.js';
import { DROP_TARGETS, FLIPPER_SPECS, PLUNGER, RAMPS, buildTableShapes } from './table-layout.js';

export const CRADLE_SLOTS = [
  { x: 376, y: 117 },
  { x: 356, y: 121 },
];

export class TableMachine {
  constructor() {
    const world = new PhysicsWorld();
    const shapes = buildTableShapes();
    world.walls = shapes.walls;
    world.circles = shapes.circles;
    world.lineSensors = shapes.lineSensors;
    world.zoneSensors = shapes.zoneSensors;
    world.layerGates = shapes.layerGates;
    world.drainY = 795;
    world.flippers = FLIPPER_SPECS.map((s) => new FlipperBody(s));
    this.world = world;
    this.flipperL = world.flippers[0];
    this.flipperR = world.flippers[1];
    this.switch = new AstralSwitch(world);
    this.meridian = new MeridianGate(world);
    this.drops = DROP_TARGETS.map((t) => world.walls.find((w) => w.id === t.id));
    /** Balls held in the Moon Cradle, in the order they arrived. */
    this.cradle = [];
    this.plunger = { pull: 0, held: false, release: 0 };
    /** Animation clocks keyed by shape id: seconds since last struck. */
    this.struck = new Map();
  }

  reset() {
    for (const b of [...this.world.balls]) this.world.removeBall(b);
    this.world.events = [];
    this.cradle = [];
    this.world.flippers.forEach((f) => f.reset());
    this.switch.reset('solar');
    this.meridian.reset();
    this.raiseDrops();
    this.plunger = { pull: 0, held: false, release: 0 };
  }

  /** Put a new ball on the plunger tip. */
  serveBall() {
    const b = makeBall(PLUNGER.x, PLUNGER.restY, LAYER_FLOOR);
    this.world.addBall(b);
    return b;
  }

  /** True when some ball rests on the plunger tip. */
  ballOnPlunger() {
    return this.world.balls.some((b) => b.active && b.x > PLUNGER.laneLeft && b.y > PLUNGER.restY - 16);
  }

  setPlunger(held, dt) {
    const p = this.plunger;
    if (held) p.pull = Math.min(1, p.pull + dt * 1.1);
    else if (p.held && p.pull > 0.02) {
      const speed = PLUNGER.minSpeed + (PLUNGER.maxSpeed - PLUNGER.minSpeed) * p.pull;
      for (const b of this.world.balls) {
        if (b.active && b.x > PLUNGER.laneLeft && b.y > PLUNGER.restY - 16) {
          b.vy = -speed;
          b.vx = 0;
        }
      }
      p.release = p.pull;
      p.pull = 0;
      this.world.events.push({ type: 'launch', strength: p.release });
    } else if (!held) p.pull = Math.max(0, p.pull - dt * 4);
    p.held = held;
  }

  /** Fire whatever rests on the plunger at a set strength (multiball feeds, the autoplay demo). */
  autoLaunch(strength) {
    this.plunger.pull = strength;
    this.plunger.held = true;
    this.setPlunger(false, 0);
  }

  /** Nudge the cabinet: every active floor ball takes a small push. */
  nudge(dx, dy) {
    for (const b of this.world.balls) {
      if (!b.active || b.x > PLUNGER.laneLeft) continue;
      b.vx += dx;
      b.vy += dy;
    }
  }

  raiseDrops() {
    for (const d of this.drops) d.enabled = true;
  }

  dropsDown() {
    return this.drops.filter((d) => !d.enabled).length;
  }

  /** Hold a ball in the Moon Cradle: it leaves the simulation and sits in a slot. */
  lockBall(ball) {
    const slot = CRADLE_SLOTS[this.cradle.length] ?? CRADLE_SLOTS[CRADLE_SLOTS.length - 1];
    ball.active = false;
    ball.x = slot.x;
    ball.y = slot.y;
    ball.vx = 0;
    ball.vy = 0;
    this.cradle.push(ball);
  }

  /** Release the cradle's balls (all, or `count`), dropping them through the trapdoor one after another. */
  releaseCradle(count = this.cradle.length) {
    const out = [];
    for (let i = 0; i < count && this.cradle.length > 0; i++) {
      const b = this.cradle.shift();
      b.active = true;
      b.layer = LAYER_FLOOR;
      b.x = RAMPS.lunar.cradle[0] - 4 - i * 2;
      b.y = 150 + i * 4;
      b.vx = -70 - i * 50;
      b.vy = 140;
      b.inside.clear();
      out.push(b);
    }
    return out;
  }

  /** A ball that has not moved for `seconds` (and is not held) gets a nudge from the ball search. */
  stuckBalls(seconds) {
    return this.world.balls.filter((b) => b.active && b.stillFor > seconds && !(b.x > PLUNGER.laneLeft && b.y > PLUNGER.restY - 16));
  }

  kickStuck(ball) {
    ball.vy = -620;
    ball.vx = ball.x < 264 ? 260 : -260;
    ball.stillFor = 0;
  }

  /** One fixed physics step; returns the events it raised. */
  step(dt) {
    this.world.step(dt);
    // The turret's cup is part of the machine: a ball reaching it is caught whatever the rules say.
    for (const e of this.world.events) {
      if (e.type === 'enter' && e.id === 'switchChamber' && e.ball.active && this.switch.capture(e.ball)) {
        this.world.events.push({ type: 'switchCaught', ball: e.ball, route: this.switch.route });
      }
    }
    for (const e of this.world.events) {
      if (e.type === 'cross' && e.id === 'meridianEntry' && e.dir === 1 && e.ball.active && this.meridian.capture(e.ball)) {
        this.world.events.push({ type: 'meridianCaught', ball: e.ball });
      }
    }
    const landed = this.meridian.update(dt);
    if (landed) this.world.events.push({ type: 'meridianLanded', ball: landed.ball, route: landed.route });
    const sw = this.switch.update(dt);
    if (sw.turned) this.world.events.push({ type: 'switchTurned', route: sw.turned });
    if (sw.fired) this.world.events.push({ type: 'switchFired', ball: sw.fired.ball, route: sw.fired.route });
    for (const [k, t] of this.struck) this.struck.set(k, t + dt);
    return this.world.drainEvents();
  }

  markStruck(id) {
    this.struck.set(id, 0);
  }

  sinceStruck(id) {
    return this.struck.get(id) ?? 99;
  }
}

export { PHYSICS };
