// Syzygy: the three bodies leave their own routes and travel until they stand in one straight line;
// a thread of light finds all three, their shadows line up on the table, and they sink home.

import { ORRERY_INSERT, RAMPS } from '../../table/table-layout.js';
import { glow, withAlpha } from '../palette.js';
import { TAU, clamp01, curve, ease, moon, shadow, sphere } from './stage-props.js';

const O = ORRERY_INSERT;
/** [start, bend, place in the line] for the solar, lunar and deep bodies. */
const PATHS = [
  [RAMPS.solar.exit, [20, 260], 250],
  [RAMPS.lunar.cradle, [540, 200], 365],
  [RAMPS.deep.exit, [520, 640], 480],
];

export function body(i, t) {
  const [[u, v], [bu, bv], rank] = PATHS[i];
  if (t < 1.4) return curve([u, v, 0], [bu, bv, 190], [O.x, rank, 90], ease(t / 1.4));
  const home = ease((t - 2.1) / 0.5);
  return curve([O.x, rank, 90], [O.x, rank, 90], [O.x, O.y, 0], home);
}

const drawBody = [
  (ctx, x, y, r, a) => sphere(ctx, x, y, r, ['#fff6d0', '#ffb02e', '#8a3a08'], a),
  (ctx, x, y, r, a, age) => moon(ctx, x, y, r, age, 0.6, a),
  (ctx, x, y, r, a) => {
    sphere(ctx, x, y, r, ['#e8d4ff', '#8a4dd8', '#1c0840'], a);
    ctx.strokeStyle = withAlpha('#d9c4ff', 0.9 * a);
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.75, r * 0.45, -0.35, 0, TAU);
    ctx.stroke();
  },
];

export const syzygyLine = {
  dur: 2.8,
  pose: 1.7,
  floor(ctx, { age, a }) {
    for (let i = 0; i < 3; i++) {
      const [u, v, z] = body(i, age);
      shadow(ctx, u, v, 50, z * 0.5, 0.7 * a);
    }
  },
  room(ctx, { age, a, still }, view) {
    const pts = [0, 1, 2].map((i) => view.at(...body(i, age)));
    const aligned = clamp01((age - 1.35) / 0.25) * (1 - clamp01((age - 2.1) / 0.2));
    if (aligned > 0) {
      // One straight thread through all three, reaching past both ends.
      const [[x0, y0], , [x1, y1]] = pts;
      const ex = (x1 - x0) * 0.5;
      const ey = (y1 - y0) * 0.5;
      ctx.globalCompositeOperation = 'lighter';
      for (const [width, alpha] of [[14, 0.25], [3, 0.95]]) {
        ctx.strokeStyle = withAlpha('#fff3c9', alpha * a * aligned);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x0 - ex, y0 - ey);
        ctx.lineTo(x1 + ex, y1 + ey);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    pts.forEach(([x, y, px], i) => {
      if (!still) {
        for (let n = 1; n < 14; n++) {
          const t = age - n * 0.03;
          if (t < 0) break;
          const [tx, ty] = view.at(...body(i, t));
          glow(ctx, tx, ty, (14 - n) * px, ['#ffb02e', '#cfe0ff', '#b48cff'][i], 0.28 * a * (1 - n / 14));
        }
      }
      drawBody[i](ctx, x, y, [34, 28, 24][i] * px * (1 - 0.7 * ease((age - 2.3) / 0.45)), a, age);
    });
  },
};
