// A restored constellation: motes gather into its stars, the lines draw themselves, and the whole
// figure flies off the table to its own plate in the Star Atlas.

import { CONSTELLATIONS } from '../../rules/constellations.js';
import { glow, star, withAlpha } from '../palette.js';
import { TAU, clamp01, curve, ease, easeOut, hash, lerp } from './stage-props.js';

/** One constellation in a box: each line traces itself, then its stars sit on it. */
export function figure(ctx, def, x, y, w, h, color, alpha, age) {
  const at = ([u, v]) => [x + u * w, y + v * h];
  const k = Math.min(1.6, w / 90);
  ctx.lineCap = 'round';
  def.lines.forEach(([i, j], n) => {
    const grown = easeOut((age - 0.5 - n * 0.14) / 0.28);
    if (grown <= 0) return;
    const [ax, ay] = at(def.stars[i]);
    const [bx, by] = at(def.stars[j]);
    for (const [width, col, al] of [[6 * k, color, 0.5], [1.8 * k, '#ffffff', 0.95]]) {
      ctx.strokeStyle = withAlpha(col, alpha * al);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + (bx - ax) * grown, ay + (by - ay) * grown);
      ctx.stroke();
    }
  });
  def.stars.forEach((s, n) => {
    const born = clamp01((age - 0.15 - n * 0.1) / 0.35);
    if (born <= 0) return;
    const [sx, sy] = at(s);
    glow(ctx, sx, sy, 16 * k, color, 0.8 * alpha * born);
    star(ctx, sx, sy, 8 * k * born, 4, 0.32);
    ctx.fillStyle = withAlpha('#ffffff', alpha * born);
    ctx.fill();
  });
}

export const constellationFlight = {
  dur: 3.2,
  pose: 1.6,
  room(ctx, { age, a, still, p }, view) {
    const def = p.def;
    const [cx, cy, px] = view.at(280, 360, 90);
    const from = [cx - 150 * px, cy - 100 * px, 300 * px, 200 * px];
    const plate = view.plate(CONSTELLATIONS.indexOf(def));
    const to = [plate.x + plate.w * 0.1, plate.y + plate.h * 0.34, plate.w * 0.8, plate.h * 0.56];
    const go = still ? 0 : ease((age - 1.9) / 0.9);
    const [x, y] = curve([from[0], from[1]], [lerp(from[0], to[0], 0.35), from[1] - 190], [to[0], to[1]], go);
    const w = lerp(from[2], to[2], go);
    const h = lerp(from[3], to[3], go);
    // A dim sky of its own behind it while it forms, so the lines read over the hardware.
    const dusk = a * (1 - go);
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.1, x + w / 2, y + h / 2, w * 0.72);
    g.addColorStop(0, `rgba(6,4,24,${0.55 * dusk})`);
    g.addColorStop(1, 'rgba(6,4,24,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, w * 0.72, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    // Motes spiral in to make each star.
    if (!still) {
      def.stars.forEach(([u, v], n) => {
        for (let i = 0; i < 12; i++) {
          const k = clamp01((age - n * 0.1 - hash(i + n * 20) * 0.3) / 0.55);
          if (k <= 0 || k >= 1) continue;
          const ang = hash(i + n * 31) * TAU + k * 3.4;
          const r = (1 - easeOut(k)) * (80 + hash(i + n) * 90);
          glow(ctx, x + u * w + Math.cos(ang) * r, y + v * h + Math.sin(ang) * r * 0.7, 3 + 4 * k, def.color, a * k);
        }
      });
      // Stardust trailing it on the way to the atlas.
      if (go > 0 && go < 1) {
        for (let i = 0; i < 24; i++) {
          const back = Math.max(0, go - i * 0.018);
          const [tx, ty] = curve([from[0], from[1]], [lerp(from[0], to[0], 0.35), from[1] - 190], [to[0], to[1]], back);
          glow(ctx, tx + hash(i) * lerp(from[2], to[2], back), ty + hash(i + 50) * lerp(from[3], to[3], back), 6, def.color, a * (1 - i / 24));
        }
      }
    }
    figure(ctx, def, x, y, w, h, def.color, a, age);
    // Home: the plate takes the figure's light.
    const home = clamp01((age - 2.75) / 0.2) * a;
    if (home > 0) {
      ctx.strokeStyle = withAlpha(def.color, home);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(plate.x, plate.y, plate.w, plate.h, 8);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  },
};
