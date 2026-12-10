// The Meridian Gate mechanism: two doors, a cradle and two return rails. It owns what moves; the
// rules (rules/meridian.js) decide when it opens and which rail a caught ball takes. A ball in the
// cradle or on a rail is out of the physics, placed here step by step, so what is drawn is exactly
// where the machine holds it.

import { LAYER_FLOOR } from '../physics/physics-world.js';
import { MERIDIAN } from './table-layout.js';

/** Seconds the doors take to swing. */
const SWING_TIME = 0.5;

export class MeridianGate {
  constructor(world) {
    this.world = world;
    this.doors = world.walls.filter((w) => w.kind === 'meridian');
    // The two ALIGN targets ride on the gate: [wall, shut ax, shut bx, side].
    this.leaves = [['alignBack', -1], ['alignFwd', 1]].map(([id, side]) => {
      const w = world.walls.find((x) => x.id === id);
      return { w, ax: w.ax, bx: w.bx, side };
    });
    this.reset();
  }

  reset() {
    /** What the rules ask for; the doors follow when it is safe. */
    this.wanted = false;
    /** 0 shut … 1 open, for the art. The doors stop colliding only once fully open. */
    this.swing = 0;
    this.held = null;
    this.ride = null;
    this.setDoors(true);
  }

  setDoors(shut) {
    for (const d of this.doors) d.enabled = shut;
    const out = shut ? 0 : MERIDIAN.spread;
    for (const { w, ax, bx, side } of this.leaves) {
      w.ax = ax + side * out;
      w.bx = bx + side * out;
    }
  }

  isOpen() {
    return !this.doors[0].enabled;
  }

  /** The ball the mechanism has, in the cradle or on a rail. */
  get ball() {
    return this.held ?? this.ride?.ball ?? null;
  }

  /** True when a floor ball is where the doors or targets move: they must not move into it. */
  occupied() {
    const [lx, y] = MERIDIAN.hingeL;
    const rx = MERIDIAN.hingeR[0];
    // Reach: target length plus spread sideways, ball and wall radius above and below.
    const side = 24 + MERIDIAN.spread + 14;
    return this.world.balls.some((b) => b.active && b.layer === LAYER_FLOOR && b.x > lx - side && b.x < rx + side && b.y > y - 26 && b.y < y + 26);
  }

  capture(ball) {
    if (this.ball || !this.isOpen()) return false;
    this.held = ball;
    ball.active = false;
    [ball.x, ball.y] = MERIDIAN.cradle;
    ball.vx = 0;
    ball.vy = 0;
    return true;
  }

  /** Send the held ball down a rail: 'stabilize' or 'surge'. `drift` skews the exit sideways, px/s. */
  release(route, drift = 0) {
    if (!this.held) return;
    this.ride = { ball: this.held, route, drift, d: 0 };
    this.held = null;
  }

  /** Returns { ball, route } on the step a rail sets its ball back on the playfield. */
  update(dt) {
    // The colliders move once, when nothing is in the way: opening at the end of the swing,
    // closing at its start.
    if (this.wanted) {
      this.swing = Math.min(1, this.swing + dt / SWING_TIME);
      if (this.swing === 1 && !this.isOpen() && !this.occupied()) this.setDoors(false);
    } else if (!this.isOpen()) this.swing = Math.max(0, this.swing - dt / SWING_TIME);
    else if (!this.occupied()) this.setDoors(true);
    return this.ride ? this.advance(dt) : null;
  }

  advance(dt) {
    const ride = this.ride;
    const { line, speed, exit } = MERIDIAN.rails[ride.route];
    const b = ride.ball;
    ride.d += speed * dt;
    let left = ride.d;
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i];
      const [bx, by] = line[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      if (left < len) {
        b.x = ax + ((bx - ax) * left) / len;
        b.y = ay + ((by - ay) * left) / len;
        b.roll += speed * dt;
        return null;
      }
      left -= len;
    }
    [b.x, b.y] = line[line.length - 1];
    [b.vx, b.vy] = [exit[0] + ride.drift, exit[1]];
    b.px = b.x;
    b.py = b.y;
    b.layer = LAYER_FLOOR;
    b.active = true;
    b.stillFor = 0;
    b.inside.clear();
    this.ride = null;
    return { ball: b, route: ride.route };
  }
}
