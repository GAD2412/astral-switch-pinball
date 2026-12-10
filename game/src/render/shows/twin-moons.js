// Multiball: two moons lift out of the Moon Cradle, wheel round each other, then part company and
// come down on the two ramps. Their shadows run across the table under them.

import { RAMPS } from '../../table/table-layout.js';
import { glow, withAlpha } from '../palette.js';
import { TAU, clamp01, curve, ease, hash, lerp, moon, shadow } from './stage-props.js';

const CENTRE = [280, 340, 130];
const LAND = [[150, 300, 30], [420, 300, 30]];

/** Moon `i` at `t` seconds: [u, v, z]. */
export function orbit(i, t) {
  const side = i ? 1 : -1;
  if (t < 0.7) {
    const [u, v] = RAMPS.lunar.cradle;
    return curve([u, v, 0], [u + side * 70, v + 90, 190], [CENTRE[0] + side * 62, CENTRE[1], CENTRE[2]], ease(t / 0.7));
  }
  if (t < 2.2) {
    // Wheeling: depth along v, so the near one grows and passes in front.
    const turn = ((t - 0.7) / 1.5) * TAU * 1.5 + (i ? 0 : Math.PI);
    const reach = 62 + 30 * Math.sin(((t - 0.7) / 1.5) * Math.PI);
    return [CENTRE[0] + Math.cos(turn) * reach, CENTRE[1] + Math.sin(turn) * 90, CENTRE[2] - Math.sin(turn) * 26];
  }
  // After one and a half turns the moons have changed sides.
  const k = ease((t - 2.2) / 0.9);
  const from = [CENTRE[0] - side * 62, CENTRE[1], CENTRE[2]];
  const to = LAND[i ? 0 : 1];
  return curve(from, [lerp(from[0], to[0], 0.4), 180, 230], to, k);
}

export const twinMoons = {
  dur: 3.4,
  pose: 1.0,
  mood: () => ({ moons: 1 }),
  floor(ctx, { age, a }) {
    for (const i of [0, 1]) {
      const [u, v, z] = orbit(i, age);
      shadow(ctx, u, v, 62, z * 0.6, 0.7 * a);
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, u, v, 100, i ? '#6fe3ff' : '#cfe0ff', 0.3 * a);
      ctx.globalCompositeOperation = 'source-over';
    }
  },
  room(ctx, { age, a, still }, view) {
    const shrink = 1 - clamp01((age - 3) / 0.4);
    // The farther moon first.
    const order = [0, 1].sort((i, j) => orbit(i, age)[1] - orbit(j, age)[1]);
    for (const i of order) {
      // Each drags a wake of lunar dust that stays where it was shed.
      if (!still) {
        for (let n = 1; n < 26; n++) {
          const t = age - n * 0.025;
          if (t < 0) break;
          const [u, v, z] = orbit(i, t);
          const [x, y, px] = view.at(u + (hash(n * 3 + i) - 0.5) * n * 2.4, v, z - n * 0.8);
          ctx.fillStyle = withAlpha(i ? '#8feaff' : '#e8f0ff', a * (1 - n / 40));
          ctx.beginPath();
          ctx.arc(x, y, (2 + hash(n + i * 40) * 6) * px * (1 - n / 40), 0, TAU);
          ctx.fill();
        }
      }
      const [u, v, z] = orbit(i, age);
      const [x, y, px] = view.at(u, v, z);
      const r = (i ? 46 : 58) * px * shrink * clamp01(age / 0.25 + 0.3);
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y, r * 1.7, i ? '#6fe3ff' : '#cfe0ff', 0.35 * a * shrink);
      ctx.globalCompositeOperation = 'source-over';
      moon(ctx, x, y, r, age * (i ? -1.6 : 1.1), clamp01(0.2 + age / 3), a);
    }
  },
};
