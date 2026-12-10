// What the shows share: timing curves, a lit sphere, and shadows on the playfield. Every show is a
// pure function of its age, so a replay's frames repeat; none of them reads or writes the game.

import { artRng, makeCanvas, star, withAlpha } from '../palette.js';

export const TAU = Math.PI * 2;
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const easeOut = (k) => 1 - (1 - clamp01(k)) ** 3;
export const ease = (k) => clamp01(k) * clamp01(k) * (3 - 2 * clamp01(k));
export const lerp = (a, b, k) => a + (b - a) * k;
/** A point on the quadratic curve from a through the pull of c to b; each is an array of numbers. */
export const curve = (a, c, b, k) => a.map((v, i) => lerp(lerp(v, c[i], k), lerp(c[i], b[i], k), k));
/** A repeatable 0..1 value for index i. */
export const hash = (i) => Math.abs(Math.sin(i * 127.1 + 31.7) * 43758.5453) % 1;

/** The shadow something at table point (u, v) throws on the floor; it fades and spreads with height. */
export function shadow(ctx, u, v, r, z, alpha) {
  const a = alpha * clamp01(1 - z / 420);
  if (a <= 0.01) return;
  const x = u + z * 0.12;
  const y = v + z * 0.16;
  const rr = r * (1 + z / 500);
  const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
  g.addColorStop(0, `rgba(2,0,10,${a})`);
  g.addColorStop(1, 'rgba(2,0,10,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rr, 0, TAU);
  ctx.fill();
}

/** A lit globe: highlight up and to the left, dark limb opposite. */
export function sphere(ctx, x, y, r, [light, mid, dark], alpha = 1) {
  if (r <= 0.5 || alpha <= 0) return;
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.08, x - r * 0.05, y - r * 0.08, r * 1.12);
  g.addColorStop(0, withAlpha(light, alpha));
  g.addColorStop(0.45, withAlpha(mid, alpha));
  g.addColorStop(1, withAlpha(dark, alpha));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

let moonFace = null;

/** The cratered surface, painted once; each moon lays its own light over it. */
function craters() {
  if (moonFace) return moonFace;
  moonFace = makeCanvas(128, 128);
  const m = moonFace.getContext('2d');
  const rng = artRng(5);
  m.beginPath();
  m.arc(64, 64, 63, 0, TAU);
  m.clip();
  m.fillStyle = '#cfdcf2';
  m.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) {
    const cx = rng() * 128;
    const cy = rng() * 128;
    const cr = 2 + rng() * (i < 8 ? 20 : 7);
    m.fillStyle = `rgba(70,90,140,${0.12 + rng() * 0.22})`;
    m.beginPath();
    m.arc(cx, cy, cr, 0, TAU);
    m.fill();
    m.strokeStyle = 'rgba(255,255,255,0.4)';
    m.lineWidth = 1;
    m.beginPath();
    m.arc(cx, cy, cr, 0.4, 2.4);
    m.stroke();
  }
  return moonFace;
}

/** Half of the silver orbit round a moon: `from` 0 is the half in front, PI the half behind. */
function orbitArc(ctx, r, from, alpha) {
  for (const [width, color, al] of [[r * 0.085, '#31508c', 0.9], [r * 0.045, '#dbeaff', 1]]) {
    ctx.strokeStyle = withAlpha(color, al * alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.42, r * 0.4, -0.38, from, from + Math.PI);
    ctx.stroke();
  }
}

/**
 * A silver crescent moon in the round: earthshine on the night side, a lit sickle with fine horns,
 * and an engraved orbit passing behind and in front of it. A negative `turn` mirrors the sickle, so
 * a pair faces each other; `phase` 0..1 widens it.
 */
export function moon(ctx, x, y, r, turn, phase, alpha) {
  if (r <= 0.5 || alpha <= 0) return;
  const face = (turn < 0 ? 0 : Math.PI) + Math.sin(turn * 0.7) * 0.28;
  ctx.save();
  ctx.translate(x, y);
  orbitArc(ctx, r, Math.PI, alpha * 0.8);
  sphere(ctx, 0, 0, r, ['#4a62a8', '#161f4e', '#04061a'], alpha);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.clip();
  ctx.globalAlpha *= 0.2 * alpha;
  ctx.rotate(turn * 0.4);
  ctx.drawImage?.(craters(), -r, -r, r * 2, r * 2);
  ctx.restore();
  // The sickle: the limb itself, closed by a flatter curve inside it; the horns reach past halfway.
  const horn = 2.05;
  const waist = r * (1.35 - 0.4 * clamp01(phase));
  ctx.save();
  ctx.rotate(face);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.015, -horn, horn);
  ctx.quadraticCurveTo(waist, 0, Math.cos(horn) * r * 1.015, -Math.sin(horn) * r * 1.015);
  ctx.closePath();
  const lit = ctx.createRadialGradient(r * 0.75, -r * 0.35, r * 0.05, r * 0.2, 0, r * 1.5);
  lit.addColorStop(0, withAlpha('#ffffff', alpha));
  lit.addColorStop(0.4, withAlpha('#d6e8ff', alpha));
  lit.addColorStop(1, withAlpha('#4f7fd0', alpha));
  ctx.fillStyle = lit;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha *= 0.4 * alpha;
  ctx.drawImage?.(craters(), -r, -r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = withAlpha('#f4faff', alpha);
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.stroke();
  // Cold light along the far limb, and a glint on each horn.
  ctx.strokeStyle = withAlpha('#7fb4ff', 0.75 * alpha);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.98, horn, TAU - horn);
  ctx.stroke();
  ctx.fillStyle = withAlpha('#ffffff', alpha);
  for (const side of [-1, 1]) {
    star(ctx, Math.cos(horn) * r, Math.sin(horn) * r * side, r * 0.2, 4, 0.18);
    ctx.fill();
  }
  ctx.restore();
  orbitArc(ctx, r, 0, alpha);
  const bead = turn * 1.3;
  const bx = Math.cos(bead) * r * 1.42;
  const by = Math.sin(bead) * r * 0.4;
  if (Math.sin(bead) > 0) sphere(ctx, bx * 0.929 + by * 0.371, -bx * 0.371 + by * 0.929, r * 0.11, ['#ffffff', '#a8ccff', '#2c4a8c'], alpha);
  ctx.restore();
}

/** Draw what follows standing `z` above table point (u, v): table units, centred there, in perspective. */
export function standAt(ctx, view, u, v, z) {
  const [x, y, px] = view.at(u, v, z);
  ctx.translate(x, y);
  ctx.scale(px, px);
  ctx.translate(-u, -v);
}
