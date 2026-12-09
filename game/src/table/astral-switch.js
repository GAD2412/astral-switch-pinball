// The Astral Switch: a brass turret at the head of the Orrery Ramp. A ball that climbs the ramp
// drops into the turret's cup; the cup swings to the selected route and its kicker fires the
// ball into that route's wire form (Solar, Lunar or Deep). The two unselected openings are closed
// by gates, and the entry door closes while a ball is held, so a second ball rolls back down.
//
// Control: the two ALIGN standups step the selection back or forward. A step asked for while a
// ball is in the cup waits in a queue and is applied, in order, once the ball has been fired, so
// the turret never moves under a ball and multiball order is deterministic.

import { LAYER_RAMP } from '../physics/physics-world.js';
import { SWITCH, deg } from './table-layout.js';

export const ROUTES = SWITCH.order;
export const ROUTE_INFO = {
  solar: { label: 'SOLAR', color: '#ffb547', glow: '#ffd98a', hint: 'feeds the left flipper' },
  lunar: { label: 'LUNAR', color: '#9fd3ff', glow: '#e2f3ff', hint: 'Moon Cradle lock' },
  deep: { label: 'DEEP', color: '#b48cff', glow: '#e1cdff', hint: 'dome loop · big value' },
};
/** Kicker speed per route, px/s: enough to carry each wire, not more. */
const FIRE_SPEED = { solar: 700, lunar: 820, deep: 1250 };
/** The cup holds a ball at least this long before firing, seconds. */
const MIN_HOLD = 0.22;
/** Turret swing speed, degrees per second. */
const SWING = 720;

export class AstralSwitch {
  constructor(world) {
    this.world = world;
    this.gates = {};
    for (const route of ROUTES) this.gates[route] = world.walls.find((w) => w.kind === `gate-${route}`);
    this.door = world.walls.find((w) => w.kind === 'gate-entry');
    this.reset('solar');
  }

  reset(route = 'solar') {
    this.route = route;
    this.queue = [];
    this.held = null;
    this.holdTime = 0;
    this.aim = SWITCH.exits[route];
    this.sinceTurn = 99;
    this.sinceFire = 99;
    this.door.enabled = false;
    this.apply();
  }

  /** Ask the turret to step forward (+1) or back (-1). Returns the route it will end on. */
  request(step) {
    this.queue.push(step);
    return this.pendingRoute();
  }

  pendingRoute() {
    let r = ROUTES.indexOf(this.route);
    for (const s of this.queue) r = (r + s + ROUTES.length) % ROUTES.length;
    return ROUTES[r];
  }

  busy() {
    return this.held !== null;
  }

  /** The ball reached the cup: hold it. */
  capture(ball) {
    if (this.held) return false;
    this.held = ball;
    this.holdTime = 0;
    ball.active = false;
    ball.x = SWITCH.x;
    ball.y = SWITCH.y;
    ball.vx = 0;
    ball.vy = 0;
    ball.layer = LAYER_RAMP;
    this.door.enabled = true;
    return true;
  }

  /**
   * Advance the turret. Returns { turned, fired } where `turned` is the route committed this frame
   * and `fired` is { ball, route } when the kicker fired.
   */
  update(dt) {
    this.sinceTurn += dt;
    this.sinceFire += dt;
    const out = { turned: null, fired: null };
    if (!this.held && this.queue.length > 0) {
      const step = this.queue.shift();
      const i = ROUTES.indexOf(this.route);
      this.route = ROUTES[(i + step + ROUTES.length) % ROUTES.length];
      this.apply();
      this.sinceTurn = 0;
      out.turned = this.route;
    }
    const target = SWITCH.exits[this.route];
    const diff = ((target - this.aim + 540) % 360) - 180;
    const move = Math.sign(diff) * Math.min(Math.abs(diff), SWING * dt);
    this.aim += move;
    if (this.held) {
      this.holdTime += dt;
      this.held.x = SWITCH.x;
      this.held.y = SWITCH.y;
      if (this.holdTime >= MIN_HOLD && Math.abs(diff) < 1) out.fired = this.fire();
    }
    return out;
  }

  fire() {
    const ball = this.held;
    const a = deg(SWITCH.exits[this.route]);
    const speed = FIRE_SPEED[this.route];
    ball.active = true;
    ball.layer = LAYER_RAMP;
    ball.x = SWITCH.x + Math.cos(a) * 8;
    ball.y = SWITCH.y + Math.sin(a) * 8;
    ball.vx = Math.cos(a) * speed;
    ball.vy = Math.sin(a) * speed;
    ball.px = ball.x;
    ball.py = ball.y;
    ball.stillFor = 0;
    this.held = null;
    this.door.enabled = false;
    this.sinceFire = 0;
    return { ball, route: this.route };
  }

  apply() {
    for (const route of ROUTES) this.gates[route].enabled = route !== this.route;
  }
}
