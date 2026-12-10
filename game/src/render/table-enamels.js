// Cabinet enamels: each shot group stands on its own coloured field with an engraved brass
// bezel, so the table reads as regions from across the room: the Compass rose (teal), the Comet
// bank (vermilion), the planet orchestra (amber), the top lanes (violet) and the two ramp feet.

import { C, withAlpha } from './palette.js';

/** A sunburst field: alternating rays inside a ring, then a double brass bezel with rivets. */
function medallion(ctx, x, y, rx, ry, hi, lo, rays) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  g.addColorStop(0, withAlpha(hi, 0.85));
  g.addColorStop(1, withAlpha(lo, 0.85));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha('#fff3d6', 0.09);
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, rx - 5, a, a + Math.PI / rays);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = C.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(C.brassHi, 0.7);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, rx - 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C.brassHi;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (rx - 2.5), Math.sin(a) * (rx - 2.5), 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function paintEnamels(ctx) {
  medallion(ctx, 266, 214, 82, 82, '#a65a12', '#3a1606', 24);
  medallion(ctx, 272, 82, 92, 46, '#5a2d9c', '#190c38', 18);
  medallion(ctx, 82, 468, 58, 66, '#128c86', '#06302f', 16);
  medallion(ctx, 446, 468, 58, 66, '#b8391f', '#3d0d08', 16);
  medallion(ctx, 112, 596, 56, 66, '#274fb0', '#0a1440', 12);
  medallion(ctx, 416, 596, 56, 66, '#274fb0', '#0a1440', 12);
}
