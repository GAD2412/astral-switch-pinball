// The fixed-step pinball simulation: balls, walls, posts, bumpers, flippers, sensors and the
// layer gates that lift a ball onto a ramp and set it down again. It knows nothing of rules or
// drawing: it moves the balls and reports what they touched as events.
//
// Layers are a bit mask: LAYER_FLOOR (the playfield) and LAYER_RAMP (the raised ramps and wire
// forms). A ball is always on exactly one layer and only meets shapes that share it. A ball moves
// between layers only by crossing a layer gate, a line at a ramp mouth or a wire's end, so the
// change happens at one continuous point of its path.

import { ballVsCapsule, ballVsCircle, ballVsTaperedCapsule, pathCrossesSegment } from './collision-shapes.js';

export const LAYER_FLOOR = 1;
export const LAYER_RAMP = 2;

export const PHYSICS = {
  /** Simulation rate. 720 Hz keeps the fastest ball under half its radius per step. */
  hz: 720,
  /** Gravity along the table toward the drain, px/s² (a 6.5° pitch at this table's scale, a little lively). */
  gravity: 1500,
  /** Ramps are steeper than the playfield: gravity on the ramp layer is multiplied by this. */
  rampGravityScale: 1.55,
  /** Rolling resistance, fraction of speed lost per second. */
  rollingDrag: 0.06,
  /** Hard cap on ball speed, px/s. */
  maxSpeed: 2900,
  /** Below this approach speed a contact is treated as resting (no bounce), px/s. */
  restingSpeed: 45,
  ballRadius: 10,
};

let nextBallId = 1;

export function makeBall(x, y, layer = LAYER_FLOOR) {
  return {
    id: nextBallId++,
    x,
    y,
    vx: 0,
    vy: 0,
    r: PHYSICS.ballRadius,
    layer,
    active: true,
    /** Rendering only: accumulated roll for the ball's highlight. */
    roll: 0,
    /** Sensor ids the ball is inside of (for enter events). */
    inside: new Set(),
    /** Seconds since the ball last moved more than a few pixels, for stuck-ball recovery. */
    stillFor: 0,
    anchorX: x,
    anchorY: y,
  };
}

export class PhysicsWorld {
  constructor() {
    this.balls = [];
    /** Wall capsules: { ax, ay, bx, by, r, layers, e, mu, kind, id, kick, kickMin, oneWay, enabled }. */
    this.walls = [];
    /** Solid circles: { x, y, r, layers, e, kind, id, kick, enabled }. */
    this.circles = [];
    this.flippers = [];
    /** Line sensors: { ax, ay, bx, by, nx, ny, layers, id }. */
    this.lineSensors = [];
    /** Circle sensors: { x, y, r, layers, id }. */
    this.zoneSensors = [];
    /** Layer gates: { ax, ay, bx, by, nx, ny, from, to, id }: crossing along +n moves from→to, against n moves to→from. */
    this.layerGates = [];
    this.drainY = 800;
    this.events = [];
    this.time = 0;
    this.tiltLocked = false;
  }

  addBall(ball) {
    this.balls.push(ball);
    return ball;
  }

  removeBall(ball) {
    const i = this.balls.indexOf(ball);
    if (i >= 0) this.balls.splice(i, 1);
  }

  activeBalls() {
    return this.balls.filter((b) => b.active);
  }

  /** Advance by `frameSeconds` worth of fixed steps; returns the number of steps taken. */
  advance(steps) {
    const dt = 1 / PHYSICS.hz;
    for (let i = 0; i < steps; i++) this.step(dt);
    return steps;
  }

  step(dt) {
    this.time += dt;
    for (const f of this.flippers) {
      if (this.tiltLocked) f.pressed = false;
      if (f.step(dt)) this.events.push({ type: 'flipperStop', id: f.id });
    }
    for (const ball of this.balls) {
      if (!ball.active) continue;
      this.integrate(ball, dt);
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const ball of this.balls) if (ball.active) this.collideBall(ball, pass === 0);
      this.collideBallPairs();
    }
    for (const ball of this.balls) {
      if (!ball.active) continue;
      this.senseBall(ball);
      if (ball.y > this.drainY) {
        ball.active = false;
        this.events.push({ type: 'drain', ball });
      }
    }
  }

  integrate(ball, dt) {
    const g = PHYSICS.gravity * (ball.layer === LAYER_RAMP ? PHYSICS.rampGravityScale : 1);
    ball.vy += g * dt;
    const drag = 1 - PHYSICS.rollingDrag * dt;
    ball.vx *= drag;
    ball.vy *= drag;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > PHYSICS.maxSpeed) {
      ball.vx *= PHYSICS.maxSpeed / speed;
      ball.vy *= PHYSICS.maxSpeed / speed;
    }
    ball.px = ball.x;
    ball.py = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.roll += speed * dt;
    if (Math.hypot(ball.x - ball.anchorX, ball.y - ball.anchorY) > 6) {
      ball.anchorX = ball.x;
      ball.anchorY = ball.y;
      ball.stillFor = 0;
    } else ball.stillFor += dt;
  }

  /**
   * Resolve one contact. `sv` is the surface velocity of the shape at the contact.
   * Returns the approach speed (0 when the ball was already leaving).
   */
  resolve(ball, c, svx, svy, e, mu, kick, kickMin) {
    ball.x += c.nx * c.depth;
    ball.y += c.ny * c.depth;
    const rvx = ball.vx - svx;
    const rvy = ball.vy - svy;
    const vn = rvx * c.nx + rvy * c.ny;
    if (vn >= 0) return 0;
    const eff = -vn < PHYSICS.restingSpeed ? 0 : e;
    const jn = -(1 + eff) * vn;
    let nvx = rvx + jn * c.nx;
    let nvy = rvy + jn * c.ny;
    // Coulomb friction on the tangential part, bounded by the normal impulse.
    const tx = -c.ny;
    const ty = c.nx;
    const vt = nvx * tx + nvy * ty;
    const dvt = Math.min(Math.abs(vt), mu * jn) * Math.sign(vt);
    nvx -= dvt * tx;
    nvy -= dvt * ty;
    if (kick > 0 && -vn >= kickMin) {
      const out = nvx * c.nx + nvy * c.ny;
      if (out < kick) {
        nvx += (kick - out) * c.nx;
        nvy += (kick - out) * c.ny;
      }
    }
    ball.vx = nvx + svx;
    ball.vy = nvy + svy;
    return -vn;
  }

  collideBall(ball, report) {
    const layer = ball.layer;
    for (const w of this.walls) {
      if (!(w.layers & layer) || w.enabled === false) continue;
      // Cheap reject on the bounding box.
      const reach = ball.r + w.r;
      if (ball.x < Math.min(w.ax, w.bx) - reach || ball.x > Math.max(w.ax, w.bx) + reach) continue;
      if (ball.y < Math.min(w.ay, w.by) - reach || ball.y > Math.max(w.ay, w.by) + reach) continue;
      const c = ballVsCapsule(ball.x, ball.y, ball.r, w.ax, w.ay, w.bx, w.by, w.r);
      if (!c) continue;
      // A one-way gate only stops a ball that came from its front side.
      if (w.oneWay && ((ball.px - w.ax) * w.oneWay.x + (ball.py - w.ay) * w.oneWay.y <= 0 || c.nx * w.oneWay.x + c.ny * w.oneWay.y <= 0)) continue;
      const hit = this.resolve(ball, c, 0, 0, w.e ?? 0.45, w.mu ?? 0.06, w.kick ?? 0, w.kickMin ?? 80);
      if (report && hit > 0 && w.id) this.events.push({ type: 'hit', id: w.id, kind: w.kind, ball, speed: hit, nx: c.nx, ny: c.ny, kicked: (w.kick ?? 0) > 0 && hit >= (w.kickMin ?? 80) });
      else if (report && hit > 220) this.events.push({ type: 'rail', ball, speed: hit, layer });
    }
    for (const s of this.circles) {
      if (!(s.layers & layer) || s.enabled === false) continue;
      const c = ballVsCircle(ball.x, ball.y, ball.r, s.x, s.y, s.r);
      if (!c) continue;
      const hit = this.resolve(ball, c, 0, 0, s.e ?? 0.5, s.mu ?? 0.05, s.kick ?? 0, s.kickMin ?? 30);
      if (report && hit > 0 && s.id) this.events.push({ type: 'hit', id: s.id, kind: s.kind, ball, speed: hit, nx: c.nx, ny: c.ny, kicked: (s.kick ?? 0) > 0 && hit >= (s.kickMin ?? 30) });
    }
    if (layer & LAYER_FLOOR) {
      for (const f of this.flippers) {
        const tip = f.tip();
        const c = ballVsTaperedCapsule(ball.x, ball.y, ball.r, f.px, f.py, tip.x, tip.y, f.r0, f.r1);
        if (!c) continue;
        const sv = f.surfaceVelocity(c.cx, c.cy);
        const hit = this.resolve(ball, c, sv.vx, sv.vy, 0.42, 0.22, 0, 0);
        if (report && hit > 60) this.events.push({ type: 'flipperHit', id: f.id, ball, speed: hit, t: c.t, nx: c.nx, ny: c.ny });
      }
    }
  }

  collideBallPairs() {
    const balls = this.balls;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (!a.active) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        if (!b.active || a.layer !== b.layer) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const reach = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= reach * reach || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;
        const push = (reach - d) / 2;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn >= 0) continue;
        const j2 = -(1 + 0.9) * vn / 2;
        a.vx -= j2 * nx;
        a.vy -= j2 * ny;
        b.vx += j2 * nx;
        b.vy += j2 * ny;
        if (-vn > 120) this.events.push({ type: 'ballClack', speed: -vn });
      }
    }
  }

  senseBall(ball) {
    const p0x = ball.px;
    const p0y = ball.py;
    for (const g of this.layerGates) {
      if (!pathCrossesSegment(p0x, p0y, ball.x, ball.y, g.ax, g.ay, g.bx, g.by)) continue;
      const along = (ball.x - p0x) * g.nx + (ball.y - p0y) * g.ny;
      if (along > 0 && ball.layer === g.from) {
        ball.layer = g.to;
        this.events.push({ type: 'layer', id: g.id, ball, dir: 1 });
      } else if (along < 0 && ball.layer === g.to && !g.oneDirection) {
        ball.layer = g.from;
        this.events.push({ type: 'layer', id: g.id, ball, dir: -1 });
      }
    }
    for (const s of this.lineSensors) {
      if (!(s.layers & ball.layer)) continue;
      if (!pathCrossesSegment(p0x, p0y, ball.x, ball.y, s.ax, s.ay, s.bx, s.by)) continue;
      const along = (ball.x - p0x) * s.nx + (ball.y - p0y) * s.ny;
      this.events.push({ type: 'cross', id: s.id, ball, dir: along >= 0 ? 1 : -1, speed: Math.hypot(ball.vx, ball.vy) });
    }
    for (const z of this.zoneSensors) {
      const inside = (z.layers & ball.layer) !== 0 && Math.hypot(ball.x - z.x, ball.y - z.y) < z.r;
      if (inside && !ball.inside.has(z.id)) {
        ball.inside.add(z.id);
        this.events.push({ type: 'enter', id: z.id, ball });
      } else if (!inside && ball.inside.has(z.id)) ball.inside.delete(z.id);
    }
  }

  /** Remove and return every event raised since the last call. */
  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** True when any active ball's centre lies within `r` of (x, y) on the given layer mask. */
  anyBallNear(x, y, r, layers) {
    return this.balls.some((b) => b.active && (b.layer & layers) && Math.hypot(b.x - x, b.y - y) < r);
  }
}
