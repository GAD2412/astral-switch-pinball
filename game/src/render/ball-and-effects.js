// The chrome ball and the short-lived light that answers every hit: sparks, rings, trails.

import { LAYER_RAMP } from '../physics/physics-world.js';
import { Resonance } from './celestial-resonance.js';
import { Impacts, drawPathLight } from './impact-effects.js';
import { cutOut } from './set-pieces.js';
import { C, font, glow, spacedText, withAlpha } from './palette.js';

/** Hard caps: effects stay bounded however many events pile up. */
const MAX_PARTICLES = 360;
const MAX_RINGS = 40;
/** One trail tint a ball, so multiball paths stay apart. */
const TRAIL_TINTS = ['#cfe3ff', '#ffd9a0', '#a8f0e0', '#e3c9ff'];
const TRAIL_SAMPLES = 16;

/** How an award was made up, from the scoring cue's own numbers; '' when it is just the base value. */
export function breakdown({ v, base, mult = 1, combo = 0 }) {
  if (!v || !base || (mult <= 1 && !combo)) return '';
  const n = (x) => Math.round(x).toLocaleString('en-US');
  return `${n(base)}${mult === 1 ? '' : ` × ${+mult.toFixed(2)}`}${combo ? ` + ${n(combo)} COMBO` : ''}`;
}

/** A hairline rule that dies to a point at each end. */
function needle(ctx, x, y, len, width, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - len / 2, y);
  ctx.lineTo(x, y - width / 2);
  ctx.lineTo(x + len / 2, y);
  ctx.lineTo(x, y + width / 2);
  ctx.closePath();
  ctx.fill();
}

/** Whether a, b, c carry on along one curve; a bounce or a teleport is a corner. */
function carriesOn(a, b, c) {
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  const d = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  return d < 1 || (ux * vx + uy * vy) / d > 0.82;
}

/** The unbroken sweep that ends a path: what one shot drew, without the bounces before it. */
export function lastSweep(points) {
  let i = points.length - 1;
  while (i > 1 && carriesOn(points[i - 2], points[i - 1], points[i]) && Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]) <= 70) i--;
  return points.slice(Math.max(0, i - 1));
}

export class Effects {
  constructor({ reducedMotion = false } = {}) {
    this.reduced = reducedMotion;
    this.particles = [];
    this.rings = [];
    this.floats = [];
    this.beams = [];
    this.flares = [];
    this.impacts = new Impacts();
    /** Bumper id to the side and weight of its last blow, for the pedestal's own recoil. */
    this.struck = new Map();
    /** Where each ball has been over the last second and a half: the only paths light follows. */
    this.history = new Map();
    this.wakes = [];
    /** Shot id to seconds since it was made, so its tag can flash. */
    this.made = new Map();
    /** Presentation randomness only; tools swap in a seeded source so a replay's frames repeat. */
    this.rand = Math.random;
    this.trails = new Map();
    this.shake = 0;
    this.align = null;
    /** The achievement celebrations (see celestial-resonance.js). */
    this.resonance = new Resonance({ reducedMotion });
  }

  sparks(x, y, color, n = 12, speed = 220, dir = null, gravity = 0) {
    if (this.reduced) n = Math.ceil(n / 4);
    n = Math.min(n, MAX_PARTICLES - this.particles.length);
    for (let i = 0; i < n; i++) {
      // With a direction (the way the struck ball left), the sparks fly that way in a cone.
      const a = dir === null ? this.rand() * Math.PI * 2 : dir + (this.rand() - 0.5) * 1.5;
      const s = speed * (0.4 + this.rand() * 0.8);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.18 + this.rand() * 0.3, age: 0, color, size: 1.4 + this.rand() * 2, gravity });
    }
  }

  /** A fast additive burst of light on the playfield where something was struck. */
  flare(x, y, color, radius = 60, life = 0.22) {
    if (this.flares.length >= 24) this.flares.shift();
    this.flares.push({ x, y, color, radius, life: this.reduced ? life * 0.6 : life, age: 0 });
  }

  ring(x, y, color, radius = 40, life = 0.45) {
    if (this.rings.length >= MAX_RINGS) this.rings.shift();
    this.rings.push({ x, y, color, radius, life, age: 0 });
  }

  /** One contact mark of the given material (see impact-effects.js). */
  impact(kind, mark, delay = 0) {
    this.impacts.add(kind, mark, delay);
  }

  /**
   * Light the path of the ball now nearest (x, y): behind it as it travels, or, with `back`, the
   * stretch it has just completed.
   */
  follow(x, y, color, { life = 1.4, rails = 0, back = false } = {}) {
    if (this.reduced) return;
    let best = null;
    let near = 90;
    for (const [id, h] of this.history) {
      const [px, py] = h[h.length - 1];
      const d = Math.hypot(px - x, py - y);
      if (d < near) {
        near = d;
        best = id;
      }
    }
    if (best === null) return;
    if (this.wakes.length >= 6) this.wakes.shift();
    const past = this.history.get(best);
    this.wakes.push({ id: best, color, life, rails, age: 0, points: back ? lastSweep(past.slice(-70)) : past.slice(-2), live: !back, up: false });
  }

  /** A short score or word rising from where it was earned. */
  float(x, y, text, color, big = false, sub = '') {
    // Small popups never push out a big one: drop the oldest small float first.
    if (this.floats.length > 6) {
      const i = this.floats.findIndex((f) => !f.big);
      this.floats.splice(i < 0 ? 0 : i, 1);
    }
    this.floats.push({ x, y, text, color, big, sub, age: 0, life: big ? 1.9 : 1.35 });
  }

  /** Lines of light between points (the Syzygy alignment, a jackpot's route). */
  beam(points, color, life = 1.2) {
    if (this.beams.length > 8) this.beams.shift();
    this.beams.push({ points, color, life, age: 0 });
  }

  /** The Syzygy alignment: 0..1 for the orrery's arms, in over 0.4 s, held, out by 3.2 s. */
  alignment() {
    if (!this.align) return 0;
    const t = this.align.age;
    return t < 0.4 ? t / 0.4 : t < 2.2 ? 1 : Math.max(0, 1 - (t - 2.2));
  }

  bang(amount) {
    if (this.reduced) return;
    this.shake = Math.max(this.shake, amount);
  }

  update(dt, balls) {
    this.resonance.update(dt);
    if (this.align && (this.align.age += dt) > 3.2) this.align = null;
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.5 * dt;
      p.vy *= 1 - 2.5 * dt;
      p.vy += (p.gravity ?? 0) * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age < f.life);
    for (const [id, age] of this.made) {
      if (age > 1) this.made.delete(id);
      else this.made.set(id, age + dt);
    }
    this.impacts.update(dt);
    for (const h of this.struck.values()) h.age += dt;
    for (const f of this.flares) f.age += dt;
    this.flares = this.flares.filter((f) => f.age < f.life);
    for (const b of this.beams) b.age += dt;
    this.beams = this.beams.filter((b) => b.age < b.life);
    this.shake = Math.max(0, this.shake - dt * 30);
    const live = new Set();
    for (const b of balls) {
      live.add(b.id);
      if (!b.active) continue;
      const t = this.trails.get(b.id) ?? [];
      t.push([b.x, b.y]);
      if (t.length > TRAIL_SAMPLES) t.shift();
      this.trails.set(b.id, t);
      const h = this.history.get(b.id) ?? [];
      h.push([b.x, b.y, b.layer]);
      if (h.length > 90) h.shift();
      this.history.set(b.id, h);
    }
    for (const id of this.trails.keys()) if (!live.has(id)) this.trails.delete(id);
    for (const id of this.history.keys()) if (!live.has(id)) this.history.delete(id);
    for (const w of this.wakes) {
      w.age += dt;
      const h = this.history.get(w.id);
      // A wake grows only while the shot lasts: it ends at the first bounce, and a ramp's with the ramp.
      if (w.live && h && w.age < w.life * 0.65) {
        const at = h[h.length - 1];
        const n = w.points.length;
        const raised = at[2] === LAYER_RAMP;
        w.up ||= raised;
        if ((n > 1 && !carriesOn(w.points[n - 2], w.points[n - 1], at)) || (w.rails && w.up && !raised)) w.live = false;
        else {
          w.points.push(at);
          if (n >= 60) w.points.shift();
        }
      }
    }
    this.wakes = this.wakes.filter((w) => w.age < w.life);
  }

  drawUnder(ctx) {
    // Flares light the playfield itself, beneath the planets and the ball.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of this.flares) {
      const k = f.age / f.life;
      glow(ctx, f.x, f.y, f.radius * (0.55 + 0.6 * k), f.color, (1 - k) * (1 - k) * 1.1);
    }
    ctx.restore();
    for (const r of this.rings) {
      const k = r.age / r.life;
      ctx.strokeStyle = withAlpha(r.color, (1 - k) * 0.9);
      ctx.lineWidth = 1.6 * (1 - k) + 0.4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * (0.3 + (1 - (1 - k) ** 3)), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawBeams(ctx) {
    for (const b of this.beams) {
      const k = b.age / b.life;
      const grow = Math.min(1, b.age / 0.35);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = withAlpha(b.color, (1 - k) * 0.85);
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const pts = b.points;
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1];
        const [bx, by] = pts[i];
        ctx.lineTo(ax + (bx - ax) * grow, ay + (by - ay) * grow);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Nothing drawn after the balls may cover one. */
  clear(ctx, balls, reach) {
    cutOut(ctx, balls.filter((b) => b.active !== false).map((b) => [b.x, b.y, b.r * reach]), 600, 1000);
  }

  drawFloats(ctx, balls = []) {
    for (const f of this.floats) {
      const k = f.age / f.life;
      ctx.save();
      this.clear(ctx, balls, 1.2);
      ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
      // A quick overshoot as it lands, then a slow rise.
      const pop = this.reduced ? 1 : 1 + 0.45 * Math.max(0, 1 - f.age / 0.12) - 0.08 * Math.max(0, 1 - Math.abs(f.age - 0.17) / 0.05);
      let y = f.y - (1 - (1 - k) ** 2) * 28;
      // Keep labels off the shot inserts in front of the Orrery: they read above that band.
      if (f.x > 160 && f.x < 380 && y > 340 && y < 520) y = 340 - (f.big ? 10 : 0);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
      ctx.textAlign = 'center';
      ctx.font = font(f.big ? 25 : 19, '700');
      // Every label stays on the table, however near the rail it was earned.
      const w = Math.max(ctx.measureText(f.text).width, (f.sub?.length ?? 0) * 8) + 24;
      f.x = Math.min(548 - w / 2, Math.max(12 + w / 2, f.x));
      ctx.translate(f.x, y);
      ctx.scale(pop, pop);
      if (f.big) {
        // A dark lens behind the words between two brass-fine rules, in the award's colour.
        const h = f.sub ? 50 : 32;
        const back = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        back.addColorStop(0, 'rgba(6,4,16,0)');
        back.addColorStop(0.18, 'rgba(6,4,16,0.86)');
        back.addColorStop(0.82, 'rgba(6,4,16,0.86)');
        back.addColorStop(1, 'rgba(6,4,16,0)');
        ctx.fillStyle = back;
        ctx.fillRect(-w / 2, -23, w, h);
        needle(ctx, 0, -23, w, 2.2, f.color);
        needle(ctx, 0, h - 23, w, 2.2, f.color);
      }
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(6,4,16,0.92)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      if (f.sub) {
        ctx.font = font(13, '700');
        ctx.strokeText(f.sub, 0, 19);
        ctx.fillStyle = '#fff8e6';
        ctx.fillText(f.sub, 0, 19);
      }
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.restore();
    }
  }

  drawOver(ctx, balls = []) {
    ctx.save();
    this.clear(ctx, balls, 1.15);
    for (const w of this.wakes) drawPathLight(ctx, w.points, w.color, Math.min(1, 2.4 * (1 - w.age / w.life)), w.rails);
    this.impacts.draw(ctx);
    // Sparks are streaks: a point at the tail, the width at the head, along the way they fly.
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const k = 1 - p.age / p.life;
      const v = Math.hypot(p.vx, p.vy) || 1;
      const len = Math.min(18, 3 + v * 0.045);
      const [ux, uy] = [p.vx / v, p.vy / v];
      const half = (p.size * k) / 2 + 0.25;
      ctx.fillStyle = withAlpha(p.color, Math.min(1, k * 1.5));
      ctx.beginPath();
      ctx.moveTo(p.x - ux * len, p.y - uy * len);
      ctx.lineTo(p.x - uy * half, p.y + ux * half);
      ctx.lineTo(p.x + ux * half, p.y + uy * half);
      ctx.lineTo(p.x + uy * half, p.y - ux * half);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /** The tint a ball's trail and locator ring share; none while one ball is in play. */
  tintOf(ball) {
    return this.trails.size > 1 ? TRAIL_TINTS[[...this.trails.keys()].indexOf(ball.id) % TRAIL_TINTS.length] : null;
  }

  /**
   * A narrow tapered streak along where the ball really was: nothing for a slow ball, longer and
   * brighter with speed, and it ends under the ball, never over it.
   */
  drawTrail(ctx, ball) {
    const all = this.trails.get(ball.id);
    if (!all || all.length < 3 || this.reduced) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 360) return;
    let t = all.slice(-Math.min(all.length, Math.max(4, Math.round(speed / 130))));
    // The streak starts again at every bounce and jump: it never folds back or bridges one.
    t = lastSweep(t);
    if (t.length < 2) return;
    const a = Math.min(0.95, 0.35 + (speed - 360) / 1400);
    const color = this.tintOf(ball) ?? TRAIL_TINTS[0];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [tint, half, strength] of [[color, ball.r * 0.72, 0.6], ['#ffffff', ball.r * 0.18, 0.95]]) {
      const [x0, y0] = t[0];
      const [x1, y1] = t[t.length - 1];
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, withAlpha(tint, 0));
      g.addColorStop(1, withAlpha(tint, a * strength));
      ctx.fillStyle = g;
      // One filled ribbon, from a point at the oldest sample to its full width at the ball.
      const left = [];
      const right = [];
      for (let i = 0; i < t.length; i++) {
        const [px, py] = t[i];
        const [qx, qy] = t[Math.min(t.length - 1, i + 1)];
        const [ox, oy] = t[Math.max(0, i - 1)];
        const d = Math.hypot(qx - ox, qy - oy) || 1;
        const w = half * (i / (t.length - 1));
        const nx = (-(qy - oy) / d) * w;
        const ny = ((qx - ox) / d) * w;
        left.push([px + nx, py + ny]);
        right.push([px - nx, py - ny]);
      }
      ctx.beginPath();
      for (const [px, py] of [...left, ...right.reverse()]) ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * A polished steel ball: a cool sky in the upper half, the dark horizon of the room mirrored across
 * its middle, warm light off the playfield below, and one hard highlight from the lamp.
 */
export function drawBall(ctx, b, tint = null, ring = null) {
  const raised = b.layer === LAYER_RAMP;
  const { x, y, r } = b;
  const oval = (cx, cy, rx, ry, fill, turn = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, turn, 0, Math.PI * 2);
    ctx.fill();
  };
  // A soft cast shadow, and a dark kiss where the ball meets the surface it rolls on.
  const sh = raised ? 9 : 5;
  oval(x + sh, y + sh * 1.25, r * 1.05, r * 0.82, 'rgba(0,0,0,0.34)');
  if (!raised) oval(x + 2, y + r * 0.78, r * 0.72, r * 0.34, 'rgba(0,0,0,0.5)');
  // A close, quiet lift off the dark star map; a locator ring only where one is asked for.
  const halo = ctx.createRadialGradient(x, y, r, x, y, r * 1.75);
  halo.addColorStop(0, 'rgba(215,232,255,0.42)');
  halo.addColorStop(1, 'rgba(215,232,255,0)');
  oval(x, y, r * 1.75, r * 1.75, halo);
  oval(x, y, r + 1.1, r + 1.1, 'rgba(6,6,14,0.92)');
  const body = ctx.createLinearGradient(x - r * 0.2, y - r, x + r * 0.2, y + r);
  body.addColorStop(0, '#eef5ff');
  body.addColorStop(0.34, '#ffffff');
  body.addColorStop(0.52, '#d4def2');
  body.addColorStop(0.62, '#59657f');
  body.addColorStop(0.72, '#96a0b8');
  body.addColorStop(0.86, '#fff0d6');
  body.addColorStop(1, '#b49c80');
  oval(x, y, r, r, body);
  // Curvature: the edge falls away into shade all round.
  const edge = ctx.createRadialGradient(x - r * 0.18, y - r * 0.25, r * 0.45, x, y, r);
  edge.addColorStop(0, 'rgba(10,12,28,0)');
  edge.addColorStop(0.78, 'rgba(10,12,28,0.08)');
  edge.addColorStop(1, 'rgba(10,12,28,0.48)');
  oval(x, y, r, r, edge);
  // The playfield's own colour, mirrored low on the steel.
  oval(x + r * 0.08, y + r * 0.6, r * 0.62, r * 0.22, withAlpha(tint ?? C.solar, tint ? 0.75 : 0.3));
  oval(x - r * 0.36, y - r * 0.44, r * 0.26, r * 0.17, '#ffffff', -0.6);
  oval(x + r * 0.42, y - r * 0.1, r * 0.09, r * 0.2, 'rgba(255,255,255,0.75)', -0.35);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(235,244,255,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, r - 0.5, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();
  if (ring || tint) {
    // In multiball each ball carries its colour as an arc under its belly, not a circle round it.
    ctx.strokeStyle = ring ?? tint;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, r + 2.2, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
}

export function drawHeldBall(ctx, x, y, r, color, time) {
  glow(ctx, x, y, r * 2.4, color, 0.6 + 0.2 * Math.sin(time * 5));
  drawBall(ctx, { x, y, r, layer: LAYER_RAMP, vx: 0, vy: 0 }, color);
}
