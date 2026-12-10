// The chrome ball and the short-lived light that answers every hit: sparks, rings, trails.

import { LAYER_RAMP } from '../physics/physics-world.js';
import { Resonance } from './celestial-resonance.js';
import { C, font, glow, spacedText, withAlpha } from './palette.js';

/** Hard caps: effects stay bounded however many events pile up. */
const MAX_PARTICLES = 360;
const MAX_RINGS = 40;

export class Effects {
  constructor({ reducedMotion = false } = {}) {
    this.reduced = reducedMotion;
    this.particles = [];
    this.rings = [];
    this.floats = [];
    this.beams = [];
    this.flares = [];
    /** Presentation randomness only; tools swap in a seeded source so a replay's frames repeat. */
    this.rand = Math.random;
    this.trails = new Map();
    this.shake = 0;
    this.flash = null;
    this.align = null;
    /** The achievement celebrations (see celestial-resonance.js). */
    this.resonance = new Resonance({ reducedMotion });
  }

  sparks(x, y, color, n = 12, speed = 220) {
    if (this.reduced) n = Math.ceil(n / 4);
    n = Math.min(n, MAX_PARTICLES - this.particles.length);
    for (let i = 0; i < n; i++) {
      const a = this.rand() * Math.PI * 2;
      const s = speed * (0.4 + this.rand() * 0.8);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + this.rand() * 0.35, age: 0, color, size: 1.2 + this.rand() * 1.8 });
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

  /** A short score or word rising from where it was earned. */
  float(x, y, text, color, big = false) {
    // Small popups never push out a big one: drop the oldest small float first.
    if (this.floats.length > 6) {
      const i = this.floats.findIndex((f) => !f.big);
      this.floats.splice(i < 0 ? 0 : i, 1);
    }
    this.floats.push({ x, y, text, color, big, age: 0, life: big ? 1.4 : 1 });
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

  screenFlash(color, life = 0.5) {
    this.flash = { color, life: this.reduced ? life / 2 : life, age: 0 };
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
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age < f.life);
    for (const f of this.flares) f.age += dt;
    this.flares = this.flares.filter((f) => f.age < f.life);
    for (const b of this.beams) b.age += dt;
    this.beams = this.beams.filter((b) => b.age < b.life);
    this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flash) {
      this.flash.age += dt;
      if (this.flash.age > this.flash.life) this.flash = null;
    }
    const live = new Set();
    for (const b of balls) {
      live.add(b.id);
      if (!b.active) continue;
      const t = this.trails.get(b.id) ?? [];
      t.push([b.x, b.y]);
      if (t.length > 9) t.shift();
      this.trails.set(b.id, t);
    }
    for (const id of this.trails.keys()) if (!live.has(id)) this.trails.delete(id);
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
      ctx.lineWidth = 3 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * (0.3 + k), 0, Math.PI * 2);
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

  drawFloats(ctx) {
    for (const f of this.floats) {
      const k = f.age / f.life;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - k) * 2);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = 'rgba(6,4,16,0.85)';
      ctx.lineWidth = 3;
      ctx.font = font(Math.round((f.big ? 16 : 12) * (1 + Math.max(0, 0.14 - f.age) * 3.2)), '700');
      let y = f.y - k * 26;
      // Keep labels off the shot inserts in front of the Orrery: they read above that band.
      if (f.x > 160 && f.x < 380 && y > 405 && y < 520) y = 405 - (f.big ? 6 : 0);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
      ctx.textAlign = 'center';
      if (f.big) {
        const w = ctx.measureText(f.text).width + 18;
        ctx.fillStyle = 'rgba(6,4,16,0.72)';
        ctx.beginPath();
        ctx.roundRect(Math.min(548 - w / 2, Math.max(12 + w / 2, f.x)) - w / 2, y - 17, w, 24, 6);
        ctx.fill();
        ctx.fillStyle = f.color;
        f.x = Math.min(548 - w / 2, Math.max(12 + w / 2, f.x));
      }
      ctx.strokeText(f.text, f.x, y);
      ctx.fillText(f.text, f.x, y);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.restore();
    }
  }

  drawOver(ctx) {
    for (const p of this.particles) {
      const k = 1 - p.age / p.life;
      ctx.fillStyle = withAlpha(p.color, k);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * k + 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTrail(ctx, ball) {
    const t = this.trails.get(ball.id);
    if (!t || t.length < 3) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 500 || this.reduced) return;
    const a = Math.min(0.3, (speed - 500) / 4000);
    for (let i = 0; i < t.length - 1; i++) {
      const k = i / t.length;
      ctx.fillStyle = withAlpha('#cfe3ff', a * k);
      ctx.beginPath();
      ctx.arc(t[i][0], t[i][1], ball.r * (0.5 + 0.5 * k), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A chrome ball: dark environment band, sky reflection, a hard specular highlight and a shadow. */
export function drawBall(ctx, b, tint = null) {
  const raised = b.layer === LAYER_RAMP;
  const r = b.r;
  const sh = raised ? 9 : 4;
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(b.x + sh, b.y + sh * 1.3, r * 0.95, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // A faint halo so the ball always reads against the dark star map.
  const halo = ctx.createRadialGradient(b.x, b.y, r * 0.8, b.x, b.y, r * 2);
  halo.addColorStop(0, 'rgba(220,235,255,0.28)');
  halo.addColorStop(1, 'rgba(220,235,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(b.x, b.y, r * 2, 0, Math.PI * 2);
  ctx.fill();
  // A thin dark rim at the true radius keeps the chrome readable over bright inserts.
  ctx.strokeStyle = 'rgba(8,8,16,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, b.y, r + 0.5, 0, Math.PI * 2);
  ctx.stroke();
  const g = ctx.createRadialGradient(b.x - r * 0.35, b.y - r * 0.45, r * 0.1, b.x, b.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.3, '#f2f5fb');
  g.addColorStop(0.62, '#b4bdcf');
  g.addColorStop(0.86, '#5d667c');
  g.addColorStop(1, '#2a3040');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Reflected playfield light (warm from below, star-blue from above).
  ctx.fillStyle = withAlpha(tint ?? C.solar, 0.28);
  ctx.beginPath();
  ctx.ellipse(b.x + r * 0.1, b.y + r * 0.55, r * 0.7, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.ellipse(b.x - r * 0.38, b.y - r * 0.42, r * 0.22, r * 0.14, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawHeldBall(ctx, x, y, r, color, time) {
  glow(ctx, x, y, r * 2.4, color, 0.6 + 0.2 * Math.sin(time * 5));
  drawBall(ctx, { x, y, r, layer: LAYER_RAMP, vx: 0, vy: 0 }, color);
}
