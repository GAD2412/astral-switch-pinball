// The mechanical orrery at the heart of the playfield: a gear train under three engraved brass
// rings, arms carrying the planets, and a sun lamp. It is decoration under the play surface (no
// collision), but it is driven by the game: its gears turn with play, run fast during events,
// light one planet per restored constellation and wear the Astral Switch's route colour.

import { ORRERY_INSERT } from '../table/table-layout.js';
import { C, ROUTE_COLOR, glow, withAlpha } from './palette.js';

const GEARS = [
  { dx: -64, dy: 58, r: 20, teeth: 14, dir: 1 },
  { dx: -36, dy: 72, r: 13, teeth: 10, dir: -1.55 },
  { dx: 62, dy: 60, r: 17, teeth: 12, dir: -1.2 },
  { dx: 40, dy: 74, r: 11, teeth: 9, dir: 1.9 },
];
const ARMS = [
  { r: 24, size: 3.4, color: '#c9b9a0', speed: 1.6 },
  { r: 36, size: 4.4, color: '#ff9a5c', speed: 1.05 },
  { r: 48, size: 4.2, color: '#9fd3ff', speed: 0.72 },
  { r: 59, size: 6.2, color: '#e7c08a', speed: 0.48 },
  { r: 68, size: 5.2, color: '#b48cff', speed: 0.33 },
];

function gearPath(ctx, x, y, r, teeth, angle) {
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = angle + (i / (teeth * 2)) * Math.PI * 2;
    const a1 = angle + ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r + 3 : r - 1;
    ctx.lineTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr);
    ctx.lineTo(x + Math.cos(a1) * rr, y + Math.sin(a1) * rr);
  }
  ctx.closePath();
}

function brassFill(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, 1, x, y, r * 1.2);
  g.addColorStop(0, '#fbe4a6');
  g.addColorStop(0.5, '#c79a4e');
  g.addColorStop(1, '#5e4116');
  return g;
}

/**
 * @param phase   accumulated turn of the mechanism (radians), advanced by the caller
 * @param route   the Astral Switch's route, the colour of the sun ring
 * @param lit     how many planets are lit (restored constellations)
 * @param event   0..1 strength of a running event (multiball, Radiant, Eclipse)
 */
/** Bearing of the aligned arms: up and left, toward the Astral Switch turret. */
const ALIGN_BEARING = -2.2;

export function drawOrreryMechanism(ctx, phase, route, lit, event, time, align = 0) {
  const { x, y } = ORRERY_INSERT;
  const col = ROUTE_COLOR[route] ?? C.solar;
  ctx.save();
  // Gear train, half hidden under the ring plate.
  for (const g of GEARS) {
    const gx = x + g.dx;
    const gy = y + g.dy;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    gearPath(ctx, gx + 3, gy + 4, g.r, g.teeth, phase * g.dir);
    ctx.fill();
    ctx.fillStyle = brassFill(ctx, gx, gy, g.r);
    gearPath(ctx, gx, gy, g.r, g.teeth, phase * g.dir);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,36,8,0.9)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,36,8,0.7)';
    for (let k = 0; k < 4; k++) {
      const a = phase * g.dir + (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * 4, gy + Math.sin(a) * 4);
      ctx.lineTo(gx + Math.cos(a) * (g.r - 4), gy + Math.sin(a) * (g.r - 4));
      ctx.stroke();
    }
    ctx.fillStyle = '#2a1a06';
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ring plate: three engraved rings, an outer one carrying the route colour.
  ctx.fillStyle = 'rgba(12,10,30,0.72)';
  ctx.beginPath();
  ctx.arc(x, y, 72, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, x, y, 92, col, 0.16 + event * 0.3);
  for (const [r, w, a] of [[71, 2.5, 0.95], [54, 1.6, 0.8], [30, 1.6, 0.8]]) {
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = w + 2;
    ctx.beginPath();
    ctx.arc(x + 1, y + 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(C.brassHi, a);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = withAlpha(col, 0.55 + event * 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 64, phase * 0.4, phase * 0.4 + Math.PI * 1.4);
  ctx.stroke();
  // Arms and planets: the lit ones glow; the rest are dark brass beads.
  ARMS.forEach((arm, i) => {
    // Syzygy: every arm swings to the same bearing (toward the Astral Switch) and holds, then lets go.
    const free = phase * arm.speed + i * 1.3;
    const d = Math.atan2(Math.sin(ALIGN_BEARING - free), Math.cos(ALIGN_BEARING - free));
    const a = free + d * align;
    const px = x + Math.cos(a) * arm.r;
    const py = y + Math.sin(a) * arm.r;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y + 2);
    ctx.lineTo(px + 1.5, py + 2);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(C.brassHi, 0.85);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(px, py);
    ctx.stroke();
    const on = i < lit;
    if (on) glow(ctx, px, py, arm.size * 3.2, arm.color, 0.75);
    const pg = ctx.createRadialGradient(px - arm.size * 0.4, py - arm.size * 0.4, 0.5, px, py, arm.size);
    pg.addColorStop(0, on ? '#ffffff' : '#a08a60');
    pg.addColorStop(0.5, on ? arm.color : '#6a5430');
    pg.addColorStop(1, on ? withAlpha(arm.color, 0.6) : '#2e2210');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, arm.size, 0, Math.PI * 2);
    ctx.fill();
    if (i === 3) {
      ctx.strokeStyle = on ? withAlpha('#f3dfae', 0.9) : 'rgba(150,120,70,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(px, py, arm.size + 4, 2.2, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  // The sun lamp.
  glow(ctx, x, y, 26 + event * 16 + Math.sin(time * 3) * 2, C.solar, 0.9);
  ctx.fillStyle = brassFill(ctx, x, y, 9);
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
