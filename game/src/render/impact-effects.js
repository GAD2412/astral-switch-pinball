// What each surface does when the ball meets it. Every shape is placed and turned by the contact
// point, the direction and the speed the physics reported, and every one is tapered and short-lived.

import { glow, withAlpha } from './palette.js';

const TAU = Math.PI * 2;
const ease = (t) => 1 - (1 - t) ** 3;

/** A needle of light along angle a: pointed at both ends, widest in the middle. */
function needle(ctx, x, y, a, len, width, color) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - (c * len) / 2, y - (s * len) / 2);
  ctx.lineTo(x - (s * width) / 2, y + (c * width) / 2);
  ctx.lineTo(x + (c * len) / 2, y + (s * len) / 2);
  ctx.lineTo(x + (s * width) / 2, y - (c * width) / 2);
  ctx.closePath();
  ctx.fill();
}

/** A crescent of light on an ellipse, thickest at its middle and fading to a point at each end. */
function crescent(ctx, x, y, rx, ry, turn, mid, span, width, color) {
  const n = 14;
  const at = (i, side) => {
    const a = mid + (i / n - 0.5) * span;
    const w = (side * width * Math.sin((Math.PI * i) / n)) / 2;
    const px = Math.cos(a) * (rx + w);
    const py = Math.sin(a) * (ry + w);
    return [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)];
  };
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) ctx.lineTo(...at(i, 1));
  for (let i = n; i >= 0; i--) ctx.lineTo(...at(i, -1));
  ctx.closePath();
  ctx.fill();
}

/** The instant of contact: a small hot core, a sliver along the surface and one across it. */
function contact(ctx, m, t, color) {
  if (t > 0.55) return;
  const f = 1 - t / 0.55;
  glow(ctx, m.x, m.y, 12 + 18 * m.k, color, f);
  needle(ctx, m.x, m.y, m.angle + Math.PI / 2, (24 + 44 * m.k) * (0.5 + t), 4.6 * f, '#ffffff');
  needle(ctx, m.x, m.y, m.angle, (13 + 20 * m.k) * (0.5 + t), 3.2 * f, '#ffffff');
}

/** Light from the struck side across a planet's own surface. */
function surface(ctx, m, t, color) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(m.cx, m.cy, m.r, 0, TAU);
  ctx.clip();
  glow(ctx, m.cx + Math.cos(m.angle) * m.r, m.cy + Math.sin(m.angle) * m.r, m.r * 2.1, color, (1 - t) * (0.55 + 0.45 * m.k));
  ctx.restore();
}

/** One signature per kind of surface; `angle` points from the surface out to the ball. */
const SIGNATURE = {
  flipper: {
    life: 0.2,
    draw(ctx, m, t) {
      const grow = ease(t);
      contact(ctx, m, t, '#ffe9b0');
      // The strike's own front, travelling the way the ball left; a hard one carries a second.
      for (let i = 0; i < (m.k > 0.6 ? 2 : 1); i++) {
        const r = 13 + (22 + 30 * m.k) * grow - i * 11;
        crescent(ctx, m.x, m.y, r, r, 0, m.out, 1.5, (3 + 5 * m.k) * (1 - t), withAlpha('#fff3d6', (1 - t) * (i ? 0.55 : 1)));
      }
    },
  },
  mars: {
    life: 0.26,
    draw(ctx, m, t) {
      surface(ctx, m, t, '#ff5a2c');
      contact(ctx, m, t, '#ff8a4a');
      crescent(ctx, m.cx, m.cy, m.r + 2 + 9 * ease(t), m.r + 2 + 9 * ease(t), 0, m.angle, 1.9, (4.5 + 5.5 * m.k) * (1 - t), withAlpha('#ffa266', 1 - t));
    },
  },
  jupiter: {
    life: 0.34,
    draw(ctx, m, t) {
      surface(ctx, m, t, '#ffbf52');
      contact(ctx, m, t, '#ffd08a');
      // Cloud bands ripple out round the globe from the side that was struck, one after another.
      for (let i = 0; i < 3; i++) {
        const u = Math.min(1, Math.max(0, t * 1.5 - i * 0.22));
        if (u <= 0 || u >= 1) continue;
        const rx = m.r + 3 + (10 + 12 * m.k) * ease(u) + i * 3;
        crescent(ctx, m.cx, m.cy, rx, rx * 0.62, 0, m.angle, 2.5 - i * 0.35, (5 - i) * (1 - u), withAlpha(i === 1 ? '#fff0c8' : '#ffb458', 1 - u));
      }
    },
  },
  saturn: {
    life: 0.36,
    draw(ctx, m, t) {
      contact(ctx, m, t, '#ffe9a0');
      // The charge runs round the ring both ways from the contact, dropping motes of gold.
      const [rx, ry, turn] = [m.r * (1.75 + 0.2 * m.k), m.r * 0.66, -0.32];
      for (const side of [-1, 1]) {
        const mid = m.angle + side * 2.7 * ease(t);
        crescent(ctx, m.cx, m.cy, rx, ry, turn, mid, 1.6, (4.5 + 4.5 * m.k) * (1 - t), withAlpha('#ffe08a', 1 - t));
        for (let i = 1; i <= 3; i++) {
          const a = mid - side * i * 0.42;
          const px = Math.cos(a) * rx;
          const py = Math.sin(a) * ry;
          glow(ctx, m.cx + px * Math.cos(turn) - py * Math.sin(turn), m.cy + px * Math.sin(turn) + py * Math.cos(turn), 6, '#fff3c9', (1 - t) * (1 - i / 4));
        }
      }
    },
  },
  tap: {
    life: 0.2,
    draw(ctx, m, t) {
      contact(ctx, m, t, m.color);
      const r = 7 + (10 + 10 * m.k) * ease(t);
      crescent(ctx, m.x, m.y, r, r, 0, m.angle, 1.8, 3.2 * (1 - t), withAlpha(m.color, 1 - t));
    },
  },
  sling: {
    life: 0.22,
    draw(ctx, m, t) {
      contact(ctx, m, t, m.color);
      // The rubber's rebound: two flattened waves leaving along its own normal.
      for (let i = 0; i < 2; i++) {
        const d = 4 + 20 * ease(t) - i * 7;
        crescent(ctx, m.x + Math.cos(m.angle) * d, m.y + Math.sin(m.angle) * d, 6, 18 + 10 * t, m.angle, 0, 2.2, (3 - i) * (1 - t), withAlpha(i ? m.color : '#ffffff', 1 - t));
      }
    },
  },
};

/** The live contact marks, bounded however fast the hits come. */
export class Impacts {
  constructor() {
    this.marks = [];
  }

  /** `delay` lets a sequence (a completed target bank) run one mark after another. */
  add(kind, mark, delay = 0) {
    if (this.marks.length >= 24) this.marks.shift();
    this.marks.push({ k: 0.5, angle: -Math.PI / 2, color: '#ffe9b0', ...mark, kind, age: -delay });
  }

  update(dt) {
    for (const m of this.marks) m.age += dt;
    this.marks = this.marks.filter((m) => m.age < SIGNATURE[m.kind].life);
  }

  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.marks) {
      if (m.age < 0) continue;
      const s = SIGNATURE[m.kind];
      s.draw(ctx, m, m.age / s.life);
    }
    ctx.restore();
  }
}

/**
 * Light along a path the ball really took: a soft bed and a bright core, thinning toward the older
 * end. With `rails`, two lines either side of it, as a ramp's own wires lighting behind the ball.
 */
export function drawPathLight(ctx, points, color, alpha, rails = 0) {
  if (points.length < 3 || alpha <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const lines = rails ? [-rails, rails] : [0];
  for (const side of lines) {
    for (const [width, strength, tint] of [[rails ? 6 : 11, 0.3, color], [rails ? 2.2 : 3, 0.95, color], [1, 0.8, '#ffffff']]) {
      for (let i = 1; i < points.length; i++) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[i];
        const d = Math.hypot(x1 - x0, y1 - y0);
        if (d > 70 || d < 0.5) continue;
        const k = i / (points.length - 1);
        const ox = (-(y1 - y0) / d) * side;
        const oy = ((x1 - x0) / d) * side;
        ctx.strokeStyle = withAlpha(tint, alpha * strength * (0.2 + 0.8 * k));
        ctx.lineWidth = width * (0.4 + 0.6 * k);
        ctx.beginPath();
        ctx.moveTo(x0 + ox, y0 + oy);
        ctx.lineTo(x1 + ox, y1 + oy);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
