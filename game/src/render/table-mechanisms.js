// The two toys: the Astral Switch turret and the Moon Cradle.

import { RAMPS, SWITCH, onRing } from '../table/table-layout.js';
import { CRADLE_SLOTS } from '../table/table-machine.js';
import { C, ROUTE_COLOR, brassGradient, font, glow, spacedText, withAlpha } from './palette.js';
import { post } from './solids.js';

/** How far the turret's face stands above the playfield. */
export const TURRET_H = 14;

/**
 * The Astral Switch turret, the table's signature: a geared brass drum on the ramp head. Its outer
 * ring turns with the flap; each exit carries an engraved route plate that lights when selected,
 * and the flap itself, a brass scoop in the route's colour, points at the exit the ball will take.
 */
export function drawSwitchTurret(ctx, sw, time) {
  const { x, y, r } = SWITCH;
  const aim = (sw.aim * Math.PI) / 180;
  const col = ROUTE_COLOR[sw.route];
  const fired = sw.sinceFire < 0.25 ? 1 - sw.sinceFire / 0.25 : 0;
  ctx.save();
  // Shadow and geared outer ring (teeth turn with the flap).
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(x + 10, y + 13, r + 8, 0, Math.PI * 2);
  ctx.fill();
  // The drum itself: a turned brass wall under the geared ring.
  const drum = ctx.createLinearGradient(x - r - 7, 0, x + r + 7, 0);
  drum.addColorStop(0, '#2e1e06');
  drum.addColorStop(0.35, '#d9b25e');
  drum.addColorStop(0.6, '#8a6424');
  drum.addColorStop(1, '#241606');
  post(ctx, x, y, r + 5, TURRET_H, drum, drum);
  ctx.translate(0, -TURRET_H);
  ctx.fillStyle = brassGradient(ctx, x - r, y - r, x + r, y + r);
  ctx.beginPath();
  const teeth = 36;
  for (let i = 0; i < teeth * 2; i++) {
    const a = aim + (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r + 7 : r + 4;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(50,30,6,0.9)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Enamel face.
  const g = ctx.createRadialGradient(x - 10, y - 12, 2, x, y, r);
  g.addColorStop(0, '#3e2c66');
  g.addColorStop(1, '#0c0720');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r + 1, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, x, y, r * 1.6, col, 0.25 + fired * 0.6);
  ctx.strokeStyle = withAlpha(C.brassHi, 0.6);
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.lineTo(x + Math.cos(a) * (r - (i % 2 ? 5 : 8)), y + Math.sin(a) * (r - (i % 2 ? 5 : 8)));
    ctx.stroke();
  }
  // Route plates at each exit: engraved names, lit for the selected route.
  for (const route of SWITCH.order) {
    const a = SWITCH.exits[route];
    const on = route === sw.route;
    const [lx, ly] = onRing(a, r + 16);
    if (on) glow(ctx, lx, ly, 30, ROUTE_COLOR[route], 0.85 + 0.15 * Math.sin(time * 6));
    ctx.fillStyle = on ? ROUTE_COLOR[route] : 'rgba(20,14,34,0.92)';
    ctx.strokeStyle = on ? '#fff3d6' : withAlpha(ROUTE_COLOR[route], 0.7);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(lx, ly, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = on ? '#1a0e04' : ROUTE_COLOR[route];
    ctx.font = font(8, '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(route[0].toUpperCase(), lx, ly + 0.5);
  }
  // The flap: a brass scoop that swings to the exit, its lip in the route colour.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.moveTo(r - 3, 4);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = brassGradient(ctx, -10, -10, r, 10);
  ctx.beginPath();
  ctx.moveTo(r - 2, -3);
  ctx.quadraticCurveTo(r * 0.4, -14, -10, -10);
  ctx.lineTo(-10, 10);
  ctx.quadraticCurveTo(r * 0.4, 14, r - 2, 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(r - 2, -3);
  ctx.lineTo(r - 2, 3);
  ctx.stroke();
  ctx.fillStyle = withAlpha(col, 0.9);
  ctx.beginPath();
  ctx.moveTo(r - 8, 0);
  ctx.lineTo(4, -5);
  ctx.lineTo(4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = brassGradient(ctx, x - 7, y - 7, x + 7, y + 7);
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a06';
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Name plate under the drum: the active route in its colour.
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,22,0.88)';
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 30, y + r + 9, 60, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.font = font(10, '700');
  spacedText(ctx, sw.route.toUpperCase(), x, y + r + 21, 2.4);
  ctx.restore();
}

/** The Moon Cradle: a silver crescent with two lock cups and a latch that closes over a held moon. */
export function drawMoonCradle(ctx, cradle, time) {
  const [cx, cy] = RAMPS.lunar.cradle;
  ctx.save();
  glow(ctx, cx - 12, cy, 40, C.lunar, 0.3 + 0.2 * Math.sin(time * 2.2) + cradle.length * 0.15);
  // Crescent body.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.arc(cx - 8, cy + 10, 28, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.arc(cx - 8, cy + 2, 22, 0.9 * Math.PI, 0.1 * Math.PI, true);
  ctx.fill();
  const g = ctx.createLinearGradient(cx - 40, cy, cx + 20, cy + 30);
  g.addColorStop(0, '#f2f7ff');
  g.addColorStop(0.5, '#9fb4d6');
  g.addColorStop(1, '#4b5a7a');
  for (let h = 8; h > 0; h -= 2) {
    ctx.fillStyle = h > 4 ? '#26314c' : '#42527a';
    ctx.beginPath();
    ctx.arc(cx - 12, cy + 6 + h, 27, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.arc(cx - 12, cy - 1 + h, 21, 0.92 * Math.PI, 0.08 * Math.PI, true);
    ctx.fill();
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx - 12, cy + 6, 27, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.arc(cx - 12, cy - 1, 21, 0.92 * Math.PI, 0.08 * Math.PI, true);
  ctx.fill();
  ctx.strokeStyle = withAlpha('#ffffff', 0.7);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Lock cups and latches.
  for (let i = 0; i < CRADLE_SLOTS.length; i++) {
    const s = CRADLE_SLOTS[i];
    const full = i < cradle.length;
    ctx.fillStyle = full ? 'rgba(20,30,60,0.8)' : 'rgba(10,14,34,0.85)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = full ? C.lunar : withAlpha(C.lunar, 0.45);
    ctx.lineWidth = full ? 2 : 1;
    ctx.stroke();
    ctx.save();
    ctx.translate(s.x, s.y - 11);
    ctx.rotate(full ? 0 : -0.9);
    ctx.fillStyle = brassGradient(ctx, -6, -2, 6, 2);
    ctx.fillRect(-1, -1.5, 13, 3);
    ctx.restore();
  }
  ctx.fillStyle = withAlpha(C.lunar, 0.95);
  ctx.font = font(8, '700');
  spacedText(ctx, cradle.length ? `MOON CRADLE  ${cradle.length}/2` : 'MOON CRADLE', cx - 12, cy + 44, 1.5);
  ctx.restore();
}
