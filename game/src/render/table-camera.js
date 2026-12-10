// The camera. The table is always drawn flat, in table coordinates; the tilted view then projects
// that finished picture, row by row, as a plane seen from the player's end. Ball, flippers, ramps,
// lights and effects are one layer, so they cannot drift from each other, and physics never knows.

import { TABLE_H, TABLE_W } from '../table/table-layout.js';

/** Screen trapezoid of the tilted view: centred on cx, far (top) and near (bottom) widths. */
export const TILT = { cx: 640, y: 6, h: 788, far: 588, near: 694 };

const STEP = 2;

/** Table row (0..1) and half width seen at screen row t (0 far … 1 near). */
export function projectRow(t) {
  const r = TILT.far / TILT.near;
  const v = t / (r + t * (1 - r));
  const depth = 1 / r - (1 / r - 1) * v;
  return { v, half: TILT.near / depth / 2 };
}

export function blitTilted(ctx, flat, ox = 0, oy = 0) {
  const sy = flat.height / TABLE_H;
  let { v: v0, half } = projectRow(0);
  for (let j = 0; j < TILT.h; j += STEP) {
    const next = projectRow(Math.min(1, (j + STEP) / TILT.h));
    ctx.drawImage(flat, 0, v0 * TABLE_H * sy, TABLE_W * sy, (next.v - v0) * TABLE_H * sy, TILT.cx - half + ox, TILT.y + j + oy, half * 2, STEP + 0.6);
    v0 = next.v;
    half = next.half;
  }
}

/** The tilted cabinet: walnut rails with a brass edge following the table's two sides. */
export function paintTiltedRails(ctx, walnut, brass) {
  const top = projectRow(0).half;
  const bottom = projectRow(1).half;
  for (const side of [-1, 1]) {
    const edge = (half, y, out) => [TILT.cx + side * (half + out), y];
    ctx.beginPath();
    ctx.moveTo(...edge(top, TILT.y, 0));
    ctx.lineTo(...edge(bottom, TILT.y + TILT.h, 0));
    ctx.lineTo(...edge(bottom, TILT.y + TILT.h, 20));
    ctx.lineTo(...edge(top, TILT.y, 14));
    ctx.closePath();
    ctx.fillStyle = walnut;
    ctx.fill();
    ctx.strokeStyle = brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(...edge(top, TILT.y, 1.5));
    ctx.lineTo(...edge(bottom, TILT.y + TILT.h, 1.5));
    ctx.stroke();
  }
}
