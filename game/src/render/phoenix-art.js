// The Phoenix of the observatory, in the table's own Celestial Art Deco: engraved brass edges,
// three ranks of blade feathers, a sun halo ruled like an astrolabe. It climbs out of the orrery,
// opens its wings, flares, and comes apart into stardust. Motion is a function of age alone.

import { ORRERY_INSERT } from '../table/table-layout.js';
import { glow, star, withAlpha } from './palette.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (k) => 1 - (1 - clamp01(k)) ** 3;
const easeBack = (k) => {
  const t = clamp01(k) - 1;
  return 1 + t * t * (2.6 * t + 1.6);
};
const INK = '#1a0a22';
const BRASS = '#ffdf8e';

/** Seconds at which it flares, and at which it starts to come apart. */
export const PHOENIX_FLARE = 0.95;
export const PHOENIX_SCATTER = 2.15;

/** One blade feather: pointed, ridged, edged in brass, over its own shadow. */
function blade(ctx, f, alpha) {
  const [ax, ay, bx, by, w, bow, stops] = f;
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 3 || alpha <= 0.01) return;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const at = (k, off, dx = 0, dy = 0) => [ax + ux * len * k - uy * off + dx, ay + uy * len * k + ux * off + dy];
  const outline = (dx, dy) => {
    ctx.beginPath();
    ctx.moveTo(...at(0, w * 0.35, dx, dy));
    ctx.bezierCurveTo(...at(0.3, w + bow * 0.5, dx, dy), ...at(0.72, w * 0.8 + bow, dx, dy), ...at(1, bow * 1.3, dx, dy));
    ctx.bezierCurveTo(...at(0.7, bow * 0.8 - w * 0.55, dx, dy), ...at(0.3, bow * 0.4 - w * 0.7, dx, dy), ...at(0, -w * 0.35, dx, dy));
    ctx.closePath();
  };
  ctx.fillStyle = `rgba(8,2,20,${alpha * 0.42})`;
  outline(5, 7);
  ctx.fill();
  const g = ctx.createLinearGradient(ax, ay, bx, by);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), withAlpha(c, alpha)));
  ctx.fillStyle = g;
  outline(0, 0);
  ctx.fill();
  ctx.strokeStyle = withAlpha(INK, alpha * 0.85);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // The engraved quill and a second line beside it: the Deco rib.
  ctx.strokeStyle = withAlpha(BRASS, alpha * 0.9);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(...at(0.06, 0));
  ctx.quadraticCurveTo(...at(0.5, bow * 0.7), ...at(0.9, bow * 1.15));
  ctx.stroke();
  ctx.strokeStyle = withAlpha('#fff8de', alpha * 0.45);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(...at(0.15, w * 0.32));
  ctx.quadraticCurveTo(...at(0.45, w * 0.55 + bow * 0.7), ...at(0.72, w * 0.3 + bow));
  ctx.stroke();
}

const FLIGHT = ['#ffe9a8', '#ffab2c', '#d9381f', '#5b124f'];
const MID_RANK = ['#fff4c9', '#ffc13a', '#ef5d1c'];
const COVERT = ['#fffbe6', '#ffd76a', '#d98d24'];

/**
 * Every feather of both wings and the tail, in painting order. `spread` 0 folds the wings against
 * the body; `beat` lifts and lowers the wrists.
 */
function plumage(x, y, spread, beat) {
  const list = [];
  for (const side of [-1, 1]) {
    const P = (px, py) => [x + side * px, y + py];
    const wrist = [34 + 92 * spread, -18 - (86 + 14 * beat) * spread];
    const elbow = [18 + 34 * spread, -22 - (74 + 6 * beat) * spread];
    const arm = (t) => [2 * (1 - t) * t * elbow[0] + t * t * wrist[0] + (1 - t) * 12, 2 * (1 - t) * t * elbow[1] + t * t * wrist[1]];
    const add = (root, deg, len, w, bow, stops) => {
      // Folded, every feather points down along the body; spread, it takes its own angle.
      const a = ((88 + (deg - 88) * spread) * Math.PI) / 180;
      list.push([...P(...root), ...P(root[0] + Math.cos(a) * len, root[1] + Math.sin(a) * len), w, side * bow, stops]);
    };
    // Primaries: the great fingers of the wing, from the wrist, sweeping upward.
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      add(arm(1 - t * 0.2), -78 + 104 * t + 5 * beat * (1 - t), 150 - 52 * t * t, 11, -13 * (1 - t) - 3, FLIGHT);
    }
    // Secondaries, hanging from the arm.
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      add(arm(t * 0.86), 86 - 52 * t, 62 + 40 * t, 11, -5, MID_RANK);
    }
    // Coverts: two short rows of brass plates over the roots.
    for (let i = 0; i < 9; i++) add(arm(i / 9), 70 - 62 * (i / 9), 40 + 8 * Math.sin((i / 8) * Math.PI), 9, -3, COVERT);
    for (let i = 0; i < 7; i++) add(arm(i / 7.5), 48 - 50 * (i / 7), 22, 7, -2, COVERT);
  }
  // Tail: five long plumes below the body, the middle one longest.
  for (const i of [-2, 2, -1, 1, 0]) {
    const sway = 12 * Math.sin(beat * 2 + i);
    list.push([x + i * 6, y + 40, x + i * 34 * spread + sway, y + 40 + (150 - Math.abs(i) * 30) * (0.45 + 0.55 * spread), 12, i * 7 + sway * 0.3, FLIGHT]);
  }
  return list;
}

/** The sun behind it: ruled rings, alternating rays and four guide stars. */
function halo(ctx, x, y, open, alpha, age) {
  if (open <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(age * 0.12);
  ctx.lineCap = 'butt';
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    const [r0, r1] = [128 * open, (i % 4 === 0 ? 206 : i % 2 === 0 ? 180 : 162) * open];
    ctx.strokeStyle = withAlpha(BRASS, alpha * (i % 2 === 0 ? 0.75 : 0.4));
    ctx.lineWidth = i % 4 === 0 ? 3 : 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }
  for (const [r, w] of [[120, 3.5], [128, 1.2], [168, 1.8]]) {
    ctx.strokeStyle = withAlpha(BRASS, alpha * 0.8);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, r * open, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    star(ctx, Math.cos(a) * 168 * open, Math.sin(a) * 168 * open, 11, 4, 0.28);
    ctx.fillStyle = withAlpha('#fffbe6', alpha);
    ctx.fill();
  }
  ctx.restore();
}

/** Neck, breast and a head in profile with its three-plume crest. */
function bodyAndHead(ctx, x, y, k, alpha, age) {
  if (alpha <= 0.01) return;
  const p = (px, py) => [x + px * k, y + py * k];
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(age * 5 - i) * 5;
    blade(ctx, [...p(-4, -88), ...p(-34 - i * 9 + sway, -138 + i * 17), 4.5 * k, -7, FLIGHT], alpha);
  }
  const g = ctx.createLinearGradient(x, y - 96 * k, x, y + 52 * k);
  for (const [stop, c] of [[0, '#fffbe6'], [0.35, '#ffd35a'], [0.75, '#f06a1c'], [1, '#8a1c3e']]) g.addColorStop(stop, withAlpha(c, alpha));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(...p(0, 56));
  ctx.bezierCurveTo(...p(-30, 30), ...p(-27, -12), ...p(-9, -34));
  ctx.bezierCurveTo(...p(0, -50), ...p(-19, -62), ...p(-11, -83));
  ctx.bezierCurveTo(...p(-3, -101), ...p(18, -99), ...p(22, -86));
  ctx.lineTo(...p(40, -77));
  ctx.quadraticCurveTo(...p(27, -79), ...p(20, -72));
  ctx.bezierCurveTo(...p(4, -66), ...p(8, -52), ...p(15, -38));
  ctx.bezierCurveTo(...p(32, -12), ...p(29, 28), ...p(0, 56));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha(INK, alpha);
  ctx.lineWidth = 2;
  ctx.stroke();
  // Breast scales, stepped like a Deco fan.
  ctx.strokeStyle = withAlpha('#7a2a10', alpha * 0.7);
  ctx.lineWidth = 1.3;
  for (let row = 0; row < 4; row++) {
    for (let i = -(row % 2); i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + (i * 11 + (row % 2) * 5.5) * k, y + (-18 + row * 12) * k, 6 * k, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }
  ctx.fillStyle = withAlpha(INK, alpha);
  ctx.beginPath();
  ctx.arc(...p(9, -85), 2.8 * k, 0, TAU);
  ctx.fill();
  glow(ctx, ...p(9, -85), 9 * k, '#ffffff', alpha * 0.8);
}

/** Warm light and the bird's shadow, under the lamps and balls. */
export function drawPhoenixLight(ctx, a, age) {
  const y = ORRERY_INSERT.y - 130 * easeOut(age / 0.7);
  glow(ctx, ORRERY_INSERT.x, y, 330, '#ff8a2a', 0.55 * a);
  ctx.globalCompositeOperation = 'source-over';
  glow(ctx, ORRERY_INSERT.x, y + 30, 210, '#08030f', 0.5 * a);
}

/** The bird itself, over the hardware. The caller has already cut the balls out of the clip. */
export function drawPhoenix(ctx, a, age) {
  const x = ORRERY_INSERT.x;
  const rise = easeOut(age / 0.7);
  const y = ORRERY_INSERT.y - 135 * rise - 3 * Math.sin(age * 4);
  const k = 0.55 + 0.45 * rise;
  const spread = easeBack((age - 0.25) / 0.7);
  const beat = Math.sin((age - PHOENIX_FLARE) * 4.2);
  const gone = clamp01((age - PHOENIX_SCATTER) / 0.85);
  const feathers = plumage(x, y, spread * k, beat);

  ctx.globalCompositeOperation = 'source-over';
  halo(ctx, x, y - 42 * k, easeOut((age - 0.4) / 0.55), a * (1 - gone), age);
  // It comes apart from the wingtips inward.
  const alphaAt = (f) => a * (1 - clamp01(gone * 1.9 - 0.9 + Math.min(1, Math.hypot(f[2] - x, f[3] - y) / 230) * 0.9));
  for (const f of feathers) blade(ctx, f, alphaAt(f));
  bodyAndHead(ctx, x, y, k, a * (1 - clamp01((gone - 0.45) / 0.5)), age);

  ctx.globalCompositeOperation = 'lighter';
  // The flare: one hit of light as the wings reach their full width.
  const hit = clamp01((age - PHOENIX_FLARE + 0.12) / 0.55);
  if (hit > 0 && hit < 1) {
    const f = Math.sin(Math.PI * hit);
    glow(ctx, x, y - 30, 90 + 190 * hit, '#fff0bd', 0.75 * a * f);
    ctx.strokeStyle = withAlpha('#fff0bd', a * (1 - hit) * 0.9);
    ctx.lineWidth = 7 * (1 - hit) + 1;
    ctx.beginPath();
    ctx.arc(x, y - 30, 60 + 250 * easeOut(hit), 0, TAU);
    ctx.stroke();
  }
  glow(ctx, x, y - 20, 70, '#ffd65a', 0.35 * a * (1 - gone));
  // Stardust: motes shed along the feathers, then the feathers themselves as they go.
  const drift = Math.max(0, age - PHOENIX_SCATTER);
  feathers.forEach((f, i) => {
    for (let j = 0; j < 3; j++) {
      const along = 0.45 + j * 0.27;
      const seed = Math.abs(Math.sin(i * 17.3 + j * 5.1));
      const shed = (age * (0.5 + seed) + seed * 7) % 1;
      const loose = drift * (0.5 + seed);
      const px = f[0] + (f[2] - f[0]) * along + Math.sin(i + j + age * 2) * (6 + 60 * loose) * (seed - 0.3);
      const py = f[1] + (f[3] - f[1]) * along - (drift ? 120 * loose * loose + 20 * loose : 26 * shed);
      const al = a * (drift ? clamp01(gone * 3) * (1 - clamp01(gone - 0.35) * 1.4) : (i + j) % 4 === 0 ? 0.8 * (1 - shed) : 0);
      if (al <= 0.02) continue;
      const r = (1.6 + 3.2 * seed) * (drift ? 1.2 - gone * 0.7 : 1);
      if (seed > 0.72) {
        star(ctx, px, py, r * 2, 4, 0.22);
        ctx.fillStyle = withAlpha('#fffbe6', al);
        ctx.fill();
      } else glow(ctx, px, py, r * 2.4, seed > 0.4 ? '#ffd65a' : '#ff7a2a', al);
    }
  });
}
