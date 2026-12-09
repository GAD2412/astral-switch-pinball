// The chrome ball and the short-lived light that answers every hit: sparks, rings, trails.

import { LAYER_RAMP } from '../physics/physics-world.js';
import { C, glow, withAlpha } from './palette.js';

export class Effects {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.trails = new Map();
    this.shake = 0;
    this.flash = null;
  }

  sparks(x, y, color, n = 12, speed = 220) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.35, age: 0, color, size: 1.2 + Math.random() * 1.8 });
    }
  }

  ring(x, y, color, radius = 40, life = 0.45) {
    this.rings.push({ x, y, color, radius, life, age: 0 });
  }

  bang(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  screenFlash(color, life = 0.5) {
    this.flash = { color, life, age: 0 };
  }

  update(dt, balls) {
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
    for (const r of this.rings) {
      const k = r.age / r.life;
      ctx.strokeStyle = withAlpha(r.color, (1 - k) * 0.9);
      ctx.lineWidth = 3 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * (0.3 + k), 0, Math.PI * 2);
      ctx.stroke();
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
    if (speed < 700) return;
    const a = Math.min(0.22, (speed - 700) / 5000);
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
  const r = b.r * (raised ? 1.06 : 1);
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
