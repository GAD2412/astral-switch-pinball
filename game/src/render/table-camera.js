// The camera. The table is always drawn flat, in table coordinates; the tilted view then projects
// that finished picture, row by row, as a plane seen from the player's end. Ball, flippers, ramps,
// lights and effects are one layer, so they cannot drift from each other, and physics never knows.

import { TABLE_H, TABLE_W } from '../table/table-layout.js';

/** Screen trapezoid of the tilted view: centred on cx, far (top) and near (bottom) widths. The
 * space above it is the backbox. */
export const TILT = { cx: 640, y: 80, h: 712, far: 480, near: 690 };

/** Table row (0..1) and half width seen at screen row t (0 far … 1 near). */
export function projectRow(t) {
  const r = TILT.far / TILT.near;
  const v = t / (r + t * (1 - r));
  const depth = 1 / r - (1 / r - 1) * v;
  return { v, half: TILT.near / depth / 2 };
}

/** Where table point (u, v), `z` table px above the playfield, falls on the screen: [x, y, scale]. */
export function toScreen(u, v, z = 0) {
  const r = TILT.far / TILT.near;
  const k = v / TABLE_H;
  const t = (k * r) / (1 - k * (1 - r));
  const px = (projectRow(t).half * 2) / TABLE_W;
  return [TILT.cx + (u - TABLE_W / 2) * px, TILT.y + t * TILT.h - z * px * 0.9, px];
}

/** The close view: how much it magnifies, and the screen point it holds. */
export const CLOSE = { zoom: 1.85, x: 640, y: 400 };

/**
 * Where the close camera looks: the lowest ball in play (the one the flippers must answer), kept far
 * enough from the table's edges that the view stays on the cabinet. While the Meridian Gate holds the
 * ball it draws back to take in the gate, both course plates and their return paths.
 * Table coordinates in, [screen x, screen y, magnification] out.
 */
export function closeAim(balls, choosing = false) {
  const low = balls.reduce((a, b) => (!a || b.y > a.y ? b : a), null);
  const zoom = choosing ? 1.5 : CLOSE.zoom;
  // Near the bottom it holds the flippers in frame under the ball.
  const [x, y] = choosing ? toScreen(TABLE_W / 2, 400) : toScreen(low ? low.x : TABLE_W / 2, !low || low.y > 470 ? Math.max(low?.y ?? 0, 625) : low.y);
  const halfW = CLOSE.x / zoom;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  return [
    clamp(x, TILT.cx - TILT.near / 2 + halfW - 20, TILT.cx + TILT.near / 2 - halfW + 20),
    clamp(y, TILT.y + CLOSE.y / zoom - 40, TILT.y + TILT.h - (800 - CLOSE.y) / zoom + 10),
    zoom,
  ];
}

export function blitTilted(ctx, flat, ox = 0, oy = 0, STEP = 2) {
  const sy = flat.height / TABLE_H;
  let { v: v0, half } = projectRow(0);
  for (let j = 0; j < TILT.h; j += STEP) {
    const next = projectRow(Math.min(1, (j + STEP) / TILT.h));
    ctx.drawImage(flat, 0, v0 * TABLE_H * sy, TABLE_W * sy, (next.v - v0) * TABLE_H * sy, TILT.cx - half + ox, TILT.y + j + oy, half * 2, STEP + 0.6);
    v0 = next.v;
    half = next.half;
  }
}
