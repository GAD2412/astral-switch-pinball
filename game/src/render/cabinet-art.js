// The machine around the playfield, drawn in screen space with the camera's own projection: walnut
// side walls with real height, the brass lockdown bar at the player's end, and a domed backbox whose
// shutters can open on the sky. Nothing here covers the playfield or knows about physics.

import { TABLE_H, TABLE_W } from '../table/table-layout.js';
import { C, artRng, font, glow, makeCanvas, spacedText, star, withAlpha } from './palette.js';
import { TILT, toScreen } from './table-camera.js';

const WALL = 34;
const TAU = Math.PI * 2;
/** The backbox arch: centre, half width and height of its glazed dome. */
export const DOME = { x: 640, y: 84, rx: 262, ry: 80 };

function poly(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

const rows = (u, z) => Array.from({ length: 14 }, (_, i) => toScreen(u, (i / 13) * TABLE_H, z));

/** Static body of the cabinet: painted once into its own canvas and laid over the blitted table. */
export function paintCabinet(scale, w, h) {
  const cv = makeCanvas(w * scale, h * scale);
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  const rng = artRng(7);
  for (const side of [-1, 1]) {
    const inner = side < 0 ? 0 : TABLE_W;
    const outer = inner + side * 22;
    // Inner face: the wall the ball would run along, darkest where it meets the playfield.
    const face = ctx.createLinearGradient(TILT.cx + side * 240, 0, TILT.cx + side * 366, 0);
    face.addColorStop(0, '#120804');
    face.addColorStop(0.5, '#5a3014');
    face.addColorStop(1, '#2a1408');
    poly(ctx, [...rows(inner, 0), ...rows(inner, WALL).reverse()], face);
    // Wood grain along the face.
    for (let i = 0; i < 9; i++) {
      const z = 4 + (i / 9) * (WALL - 8);
      ctx.strokeStyle = `rgba(${rng() < 0.5 ? '20,8,2' : '170,110,60'},0.35)`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      rows(inner, z).forEach(([x, y], j) => (j ? ctx.lineTo(x, y + rng() * 1.4) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    // Outer skin below the top rail, then the rail itself with its brass cap and glass edge.
    poly(ctx, [...rows(outer, WALL), ...rows(outer, -26).reverse()], '#1c0d06');
    const top = ctx.createLinearGradient(TILT.cx + side * 250, 0, TILT.cx + side * 370, 0);
    top.addColorStop(0, '#9a6a2c');
    top.addColorStop(0.45, '#ffe6a6');
    top.addColorStop(1, '#6b4515');
    poly(ctx, [...rows(inner, WALL), ...rows(outer, WALL).reverse()], top);
    poly(ctx, [...rows(inner + side * 6, WALL), ...rows(inner + side * 17, WALL).reverse()], '#3a1d0c');
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(225,240,255,0.6)';
    ctx.beginPath();
    rows(inner, WALL + 1).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    for (let v = 40; v < TABLE_H; v += 118) {
      const [x, y, px] = toScreen(inner + side * 11.5, v, WALL);
      const g = ctx.createRadialGradient(x - 1.5, y - 1.5, 0.5, x, y, 5 * px);
      g.addColorStop(0, '#fff6d8');
      g.addColorStop(1, '#5a3a10');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 4.4 * px, 0, TAU);
      ctx.fill();
    }
  }
  // The far wall under the backbox: a brass beam on two turned posts.
  const [lx, ly] = toScreen(0, 0, WALL);
  const [rx] = toScreen(TABLE_W, 0, WALL);
  for (const x of [lx - 16, rx + 16]) {
    const post = ctx.createLinearGradient(x - 11, 0, x + 11, 0);
    post.addColorStop(0, '#3e2a0c');
    post.addColorStop(0.35, '#ffeeb4');
    post.addColorStop(1, '#4d340f');
    ctx.fillStyle = post;
    ctx.fillRect(x - 9, 30, 18, TILT.y - 24);
    for (const y of [30, 44, TILT.y + 4]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 4.5, 0, 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, 20, 9, 0, TAU);
    ctx.fill();
    ctx.fillRect(x - 1.5, 2, 3, 14);
  }
  const beam = ctx.createLinearGradient(0, ly - 4, 0, TILT.y + 6);
  beam.addColorStop(0, '#ffe6a6');
  beam.addColorStop(0.35, '#b8893a');
  beam.addColorStop(1, '#2a1a06');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.roundRect(lx - 14, TILT.y - 8, rx - lx + 28, 13, 4);
  ctx.fill();
  // Lockdown bar.
  const [bl] = toScreen(-24, TABLE_H);
  const [br] = toScreen(TABLE_W + 24, TABLE_H);
  const bar = ctx.createLinearGradient(0, h - 14, 0, h);
  bar.addColorStop(0, '#fff2c4');
  bar.addColorStop(0.3, '#c99a45');
  bar.addColorStop(1, '#3a2508');
  ctx.fillStyle = bar;
  ctx.beginPath();
  ctx.roundRect(bl, h - 11, br - bl, 18, 7);
  ctx.fill();
  paintDomeFrame(ctx);
  return cv;
}

function archPath(ctx, grow) {
  ctx.beginPath();
  ctx.ellipse(DOME.x, DOME.y - 10, DOME.rx + grow, DOME.ry - 10 + grow, 0, Math.PI, TAU);
}

function paintDomeFrame(ctx) {
  ctx.lineCap = 'round';
  for (const [grow, width, color] of [[9, 12, '#2a1408'], [11, 3, '#c99a45'], [2, 6, '#8a6424'], [0.5, 1.5, '#fff0bd']]) {
    archPath(ctx, grow);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

/** The backbox glazing, drawn each frame: stars, shutters, marquee, gears and a chase of bulbs. */
export function drawBackbox(ctx, mood) {
  const { time, spin = 0, open = 0, chase = 1, still = false } = mood;
  ctx.save();
  archPath(ctx, 0);
  ctx.closePath();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, DOME.y);
  sky.addColorStop(0, '#050a26');
  sky.addColorStop(1, '#2a1c55');
  ctx.fillStyle = sky;
  ctx.fillRect(DOME.x - DOME.rx, 0, DOME.rx * 2, DOME.y);
  if (open > 0) {
    // What the shutters uncover: a nebula band and brighter stars.
    glow(ctx, DOME.x - 70, 34, 120, '#9a5cff', 0.7 * open);
    glow(ctx, DOME.x + 90, 50, 130, '#ff8a4a', 0.45 * open);
  }
  const rng = artRng(11);
  for (let i = 0; i < 90; i++) {
    const x = DOME.x - DOME.rx + rng() * DOME.rx * 2;
    const y = rng() * DOME.y;
    const bright = 0.35 + 0.35 * Math.abs(Math.sin(i * 7 + (still ? 0 : time * (1 + (i % 3)))));
    ctx.fillStyle = `rgba(228,236,255,${bright * (0.6 + 0.4 * open)})`;
    if (i % 11 === 0 && open > 0.3) {
      star(ctx, x, y, 5 * open, 4, 0.25);
      ctx.fill();
    } else ctx.fillRect(x, y, 1.4, 1.4);
  }
  // Two ribbed brass shutters meet at the top; open, they slide down the sides.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(DOME.x, DOME.y + 20);
    ctx.rotate(side * open * 1.05);
    const leaf = ctx.createLinearGradient(0, 0, side * DOME.rx, 0);
    leaf.addColorStop(0, 'rgba(60,36,14,0.97)');
    leaf.addColorStop(0.5, 'rgba(146,104,46,0.97)');
    leaf.addColorStop(1, 'rgba(52,30,10,0.97)');
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -DOME.ry * 1.4);
    ctx.lineTo(side * DOME.rx * 1.1, -DOME.ry * 1.2);
    ctx.lineTo(side * DOME.rx * 1.1, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,160,0.4)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 6);
      const a = -Math.PI / 2 + side * (i / 9) * (Math.PI / 2);
      ctx.lineTo(Math.cos(a) * 330, 6 + Math.sin(a) * 330);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  // Marquee plate, engraved.
  ctx.save();
  const plate = ctx.createLinearGradient(0, 34, 0, 72);
  plate.addColorStop(0, '#2a1c55');
  plate.addColorStop(1, '#0c0720');
  ctx.fillStyle = plate;
  ctx.strokeStyle = '#d9b25e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(DOME.x - 156, 30, 312, 42, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'middle';
  const gold = ctx.createLinearGradient(0, 36, 0, 58);
  gold.addColorStop(0, '#fffbe9');
  gold.addColorStop(1, '#e0a53a');
  ctx.fillStyle = gold;
  ctx.font = font(24, '700');
  spacedText(ctx, 'ASTRAL SWITCH', DOME.x, 47, 4);
  ctx.fillStyle = withAlpha(C.parchment, 0.8);
  ctx.font = font(8, '700');
  spacedText(ctx, 'THE LAST OBSERVATORY', DOME.x, 64, 5);
  ctx.restore();
  for (const side of [-1, 1]) drawGear(ctx, DOME.x + side * 188, 60, 20, 12, side * (still ? 0 : time * (0.5 + spin)));
  // Bulbs round the arch.
  for (let i = 0; i <= 28; i++) {
    const a = Math.PI + (i / 28) * Math.PI;
    const x = DOME.x + Math.cos(a) * (DOME.rx + 5);
    const y = DOME.y - 10 + Math.sin(a) * (DOME.ry - 5);
    const on = still ? i % 2 === 0 : (i + Math.floor(time * 4 * chase)) % 4 < 2;
    if (on) glow(ctx, x, y, 8, '#ffd65a', 0.75);
    ctx.fillStyle = on ? '#fff6d0' : '#6a4a1c';
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, TAU);
    ctx.fill();
  }
}

/** A brass gear with its shadow, toothed rim, spokes and hub. */
export function drawGear(ctx, x, y, r, teeth, angle, alpha = 1) {
  const outline = (dx, dy) => {
    ctx.beginPath();
    for (let i = 0; i < teeth * 4; i++) {
      const a = angle + (i / (teeth * 4)) * TAU;
      const rr = i % 4 < 2 ? r : r * 0.82;
      ctx.lineTo(x + dx + Math.cos(a) * rr, y + dy + Math.sin(a) * rr);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  outline(r * 0.14, r * 0.2);
  ctx.fill();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, '#ffe6a6');
  g.addColorStop(0.5, '#a8782e');
  g.addColorStop(1, '#4a300c');
  ctx.fillStyle = g;
  outline(0, 0);
  ctx.fill();
  ctx.fillStyle = '#1b1006';
  for (let i = 0; i < 5; i++) {
    const a = angle + (i / 5) * TAU;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, r * 0.17, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#ffeeb4';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.16, 0, TAU);
  ctx.fill();
  ctx.restore();
}
