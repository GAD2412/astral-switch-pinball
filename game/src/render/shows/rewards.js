// The pay-offs. A jackpot spills brass astral coins from the shot that paid, a super jackpot calls
// down a meteor shower, and a won finale sends the five figures up into the open dome in gold leaf.

import { CONSTELLATIONS } from '../../rules/constellations.js';
import { TABLE_W } from '../../table/table-layout.js';
import { glow, star, withAlpha } from '../palette.js';
import { figure } from './constellation-flight.js';
import { TAU, clamp01, curve, ease, easeOut, hash, lerp, shadow } from './stage-props.js';

const GRAVITY = 760;

/** Coin `i` thrown from `from` at `t` seconds: one arc, one smaller bounce, then at rest. */
export function coinAt([u, v], i, t) {
  const up = 240 + hash(i) * 200;
  const first = (2 * up) / GRAVITY;
  const run = Math.min(t, first * 1.45);
  const z = t < first ? up * t - 0.5 * GRAVITY * t * t : Math.max(0, up * 0.45 * (t - first) - 0.5 * GRAVITY * (t - first) ** 2);
  const ang = hash(i + 4) * TAU;
  const speed = 60 + hash(i + 9) * 120;
  return [u + Math.cos(ang) * speed * run, v + (Math.sin(ang) * 0.6 + 0.35) * speed * run, z];
}

export const coins = {
  dur: 1.8,
  pose: 0.45,
  floor(ctx, { age, a, p }) {
    for (let i = 0; i < 18; i++) {
      const [u, v, z] = coinAt(p.at, i, Math.max(0, age - (i % 6) * 0.04));
      shadow(ctx, u, v, 16, z, 0.7 * a);
    }
  },
  room(ctx, { age, a, p }, view) {
    for (let i = 0; i < 18; i++) {
      const t = age - (i % 6) * 0.04;
      if (t <= 0) continue;
      const [x, y, px] = view.at(...coinAt(p.at, i, t));
      const r = (10 + hash(i + 2) * 5) * px;
      // Tumbling: the face narrows to its edge and back.
      const turn = Math.cos(t * (9 + hash(i + 3) * 8) + i);
      const wide = Math.max(0.12, Math.abs(turn)) * r;
      ctx.fillStyle = withAlpha('#6a4410', a);
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 2, wide, r, 0, 0, TAU);
      ctx.fill();
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, withAlpha('#fff6c8', a));
      g.addColorStop(0.5, withAlpha(turn > 0 ? '#f2b33a' : '#c9851c', a));
      g.addColorStop(1, withAlpha('#8a5a10', a));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, wide, r, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = withAlpha('#fff0bd', a);
      ctx.lineWidth = 1;
      ctx.stroke();
      if (wide > r * 0.5) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(wide / r, 1);
        ctx.fillStyle = withAlpha('#7a4c0c', a);
        star(ctx, 0, 0, r * 0.55, 4, 0.34);
        ctx.fill();
        ctx.restore();
      }
    }
  },
};

/** Where each meteor strikes and when it arrives: [u, v, seconds]. */
export const STRIKES = [[150, 330, 0.45], [400, 250, 0.75], [250, 520, 1.05], [440, 470, 1.35], [120, 590, 1.65], [330, 370, 1.95]];
const FALL = 0.45;

export const meteors = {
  dur: 2.9,
  pose: 1.2,
  mood: () => ({ night: 0.6 }),
  floor(ctx, { age, a }) {
    for (const [u, v, hit] of STRIKES) {
      const t = age - hit;
      if (t < -FALL) continue;
      shadow(ctx, u, v, 58, Math.max(0, -t) * 600, 0.7 * a);
      if (t <= 0) continue;
      // A scorched crater, its rim still glowing as it cools.
      const cool = clamp01(1 - t / 1.1);
      ctx.fillStyle = `rgba(10,2,0,${0.6 * a})`;
      ctx.beginPath();
      ctx.ellipse(u, v, 50, 38, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = withAlpha('#ff7a2a', cool * a);
      ctx.lineWidth = 3 + 4 * cool;
      ctx.beginPath();
      ctx.ellipse(u, v, 40 + 30 * easeOut(t / 0.35), 30 + 22 * easeOut(t / 0.35), 0, 0, TAU);
      ctx.stroke();
    }
  },
  room(ctx, { age, a, still }, view) {
    STRIKES.forEach(([u, v, hit], n) => {
      const t = age - hit;
      if (t < -FALL) return;
      const at = (s) => view.at(u + s * 230, v - s * 150, s * 520);
      if (t < 0) {
        const s = -t / FALL;
        const [x, y, px] = at(s);
        const [tx, ty] = at(s + 0.8);
        ctx.lineCap = 'round';
        const trail = ctx.createLinearGradient(x, y, tx, ty);
        trail.addColorStop(0, withAlpha('#ffe9a0', a));
        trail.addColorStop(0.3, withAlpha('#ff6a1c', 0.8 * a));
        trail.addColorStop(1, 'rgba(120,20,60,0)');
        ctx.strokeStyle = trail;
        ctx.lineWidth = 34 * px;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = withAlpha('#3a1a12', a);
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * TAU + age * 6 + n;
          const rr = (18 + hash(n * 7 + i) * 14) * px;
          ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
        }
        ctx.fill();
        glow(ctx, x, y, 62 * px, '#ffd65a', a);
        return;
      }
      if (still || t > 0.8) return;
      // Debris thrown up by the strike, tumbling back down.
      for (let i = 0; i < 12; i++) {
        const ang = hash(n * 13 + i) * TAU;
        const speed = 50 + hash(i + n) * 110;
        const up = 150 + hash(i + n * 3) * 200;
        const z = up * t - 0.5 * GRAVITY * t * t;
        if (z < 0) continue;
        const [x, y, px] = view.at(u + Math.cos(ang) * speed * t, v + Math.sin(ang) * speed * t * 0.7, z);
        const r = (4 + hash(i) * 7) * px;
        ctx.fillStyle = withAlpha(i % 3 ? '#ffb04a' : '#5a2a1a', a);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(t * 12 + i) * r, y + Math.sin(t * 12 + i) * r);
        ctx.lineTo(x + Math.cos(t * 12 + i + 2.2) * r, y + Math.sin(t * 12 + i + 2.2) * r);
        ctx.lineTo(x + Math.cos(t * 12 + i + 4.1) * r, y + Math.sin(t * 12 + i + 4.1) * r);
        ctx.fill();
      }
    });
  },
};

export const ascension = {
  dur: 4.6,
  pose: 2.6,
  mood: ({ age }) => ({ open: ease(age / 1), chase: 4 }),
  room(ctx, { age, a, still }, view, w) {
    // Five figures rise from the table and take their places in the open sky.
    CONSTELLATIONS.forEach((def, i) => {
      const k = ease((age - 0.4 - i * 0.22) / 1.5);
      const [x0, y0] = view.at(100 + i * 90, 540 - (i % 2) * 150, 20);
      const x1 = w / 2 + (i - 2) * 150;
      const y1 = 52 + Math.abs(i - 2) * 34;
      const [x, y] = curve([x0, y0], [lerp(x0, x1, 0.2), 130], [x1, y1], k);
      const size = lerp(170, 124, k);
      figure(ctx, def, x - size / 2, y - size * 0.35, size, size * 0.7, def.color, a, age - i * 0.12);
    });
    if (still) return;
    // Gold leaf drifting down through the whole room.
    for (let i = 0; i < 90; i++) {
      const t = age - hash(i + 3) * 1.6;
      if (t <= 0) continue;
      const x = 200 + hash(i) * 880 + Math.sin(t * 2.4 + i) * 34;
      const y = -20 + t * (130 + hash(i + 8) * 120);
      const flip = Math.cos(t * (5 + hash(i + 1) * 6) + i);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 + i);
      ctx.scale(1, Math.max(0.15, Math.abs(flip)));
      ctx.fillStyle = withAlpha(flip > 0 ? '#ffe08a' : '#c98a22', a);
      ctx.fillRect(-6, -3.5, 12, 7);
      ctx.restore();
    }
  },
};
