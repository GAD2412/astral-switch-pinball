// The Phoenix of the observatory, in the table's own Celestial Art Deco: engraved brass edges,
// three ranks of blade feathers and a sun halo ruled like an astrolabe. This file is the bird alone;
// shows/phoenix-flight.js decides where it flies and how hard it beats.

import { glow, star, withAlpha } from './palette.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (k) => 1 - (1 - clamp01(k)) ** 3;
const INK = '#1a0a22';
const BRASS = '#ffdf8e';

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

/** Neck, breast and a head in profile: a lit, rounded body with a brass collar, mask and hooked beak. */
function bodyAndHead(ctx, x, y, k, alpha, age) {
  if (alpha <= 0.01) return;
  const p = (px, py) => [x + px * k, y + py * k];
  const path = (from, ...curves) => {
    ctx.beginPath();
    ctx.moveTo(...p(...from));
    for (const c of curves) {
      if (c.length === 6) ctx.bezierCurveTo(...p(c[0], c[1]), ...p(c[2], c[3]), ...p(c[4], c[5]));
      else ctx.quadraticCurveTo(...p(c[0], c[1]), ...p(c[2], c[3]));
    }
  };
  const paint = (fill, stroke, width) => {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width * k;
      ctx.stroke();
    }
  };
  const gold = (x0, y0, x1, y1) => {
    const g = ctx.createLinearGradient(...p(x0, y0), ...p(x1, y1));
    g.addColorStop(0, withAlpha('#fff6cc', alpha));
    g.addColorStop(0.5, withAlpha('#f2b53a', alpha));
    g.addColorStop(1, withAlpha('#8a5310', alpha));
    return g;
  };
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(age * 5 - i) * 5;
    blade(ctx, [...p(-4, -88), ...p(-38 - i * 11 + sway, -146 + i * 18), 5 * k, -9, FLIGHT], alpha);
  }
  const silhouette = () => {
    path([0, 58], [-31, 31, -29, -13, -10, -35], [-1, -50, -18, -63, -11, -83], [-4, -101, 17, -101, 22, -88], [23, -79, 12, -74], [4, -66, 8, -52, 16, -38], [33, -11, 30, 29, 0, 58]);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(x, y - 96 * k, x, y + 52 * k);
  for (const [stop, c] of [[0, '#fffbe6'], [0.35, '#ffd35a'], [0.75, '#f06a1c'], [1, '#8a1c3e']]) g.addColorStop(stop, withAlpha(c, alpha));
  silhouette();
  paint(g);
  ctx.save();
  ctx.clip?.();
  // Roundness: shade down the far flank, light down the near one.
  const side = ctx.createLinearGradient(...p(-28, 0), ...p(30, 0));
  side.addColorStop(0, withAlpha('#4a0a30', 0.7 * alpha));
  side.addColorStop(0.45, withAlpha('#4a0a30', 0));
  side.addColorStop(0.78, withAlpha('#fff8da', 0.45 * alpha));
  side.addColorStop(1, withAlpha('#ff9a3a', 0.35 * alpha));
  ctx.fillStyle = side;
  ctx.fillRect(...p(-34, -104), 70 * k, 168 * k);
  // Breast scales, stepped like a Deco fan, each with a lit lower lip.
  for (let row = 0; row < 5; row++) {
    for (let i = -2; i <= 2; i++) {
      const cx = i * 11 + (row % 2) * 5.5;
      const cy = -26 + row * 12;
      for (const [dy, color, a, w] of [[0, '#7a2410', 0.75, 1.6], [1.8, '#fff0b8', 0.7, 0.9]]) {
        ctx.beginPath();
        ctx.arc(...p(cx, cy + dy), 6 * k, 0.15, Math.PI - 0.15);
        paint(null, withAlpha(color, a * alpha), w);
      }
    }
  }
  ctx.restore();
  silhouette();
  paint(null, withAlpha(INK, alpha), 2);
  // Brass collar and the observatory's star set in the breast.
  for (const dy of [0, 7]) {
    path([-8, -51 + dy], [2, -42 + dy, 14, -50 + dy]);
    paint(null, withAlpha(INK, alpha), 4.5);
    paint(null, gold(-8, -52, 14, -44), 2.6);
  }
  glow(ctx, ...p(2, -13), 24 * k, '#fff1a8', 0.75 * alpha);
  star(ctx, ...p(2, -13), 13 * k, 4, 0.26);
  paint(withAlpha('#fffdf0', alpha), withAlpha('#b8751a', alpha), 1.2);
  // Beak: a hooked upper mandible over a short lower one.
  path([18, -81], [32, -75], [19, -75]);
  ctx.closePath();
  paint(gold(18, -82, 30, -74), withAlpha(INK, alpha), 1.4);
  path([18, -93], [34, -95, 45, -84, 42, -73], [38, -81, 21, -81]);
  ctx.closePath();
  paint(gold(18, -94, 42, -74), withAlpha(INK, alpha), 1.6);
  // Brass mask sweeping back from the beak, and an amber eye inside it.
  path([20, -94], [8, -101, -8, -90], [4, -86, 18, -81]);
  ctx.closePath();
  paint(withAlpha('#7a1c34', 0.85 * alpha), gold(-8, -98, 18, -82), 1.8);
  for (const [r, color] of [[4.6, '#ffcf4a'], [2.4, INK]]) {
    ctx.beginPath();
    ctx.arc(...p(9, -89), r * k, 0, TAU);
    paint(withAlpha(color, alpha));
  }
  ctx.beginPath();
  ctx.arc(...p(10.4, -90.4), 1.1 * k, 0, TAU);
  paint(withAlpha('#ffffff', alpha));
}

/**
 * The bird, centred on its breast at (x, y). `spread` 0 folds the wings, `beat` -1..1 strokes them,
 * `tilt` and `squash` bank it, and `gone` 0..1 takes it apart from the wingtips into stardust.
 */
export function drawBird(ctx, { x, y, size, tilt = 0, squash = 1, spread = 1, beat = 0, gone = 0, alpha = 1, age = 0 }) {
  if (alpha <= 0 || size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size * squash, size);
  const feathers = plumage(0, 0, spread, beat);
  // The engraved sun rises behind it as it takes off, and is left behind.
  halo(ctx, 0, -42, easeOut((age - 0.2) / 0.5), alpha * 0.8 * (1 - clamp01((age - 1.5) / 0.5)), age);
  const alphaAt = (f) => alpha * (1 - clamp01(gone * 1.9 - 0.9 + Math.min(1, Math.hypot(f[2], f[3]) / 230) * 0.9));
  // On the downstroke the whole wing foreshortens a little: depth, not a flat sweep.
  ctx.save();
  ctx.scale(1, 1 - 0.1 * Math.max(0, beat));
  for (const f of feathers) blade(ctx, f, alphaAt(f));
  ctx.restore();
  bodyAndHead(ctx, 0, 0, 1, alpha * (1 - clamp01((gone - 0.45) / 0.5)), age);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 0, -10, 96, '#ff9a2a', 0.2 * alpha * (1 - gone));
  // Motes shed from the wingtips, then the feathers themselves as they go.
  feathers.forEach((f, i) => {
    const seed = Math.abs(Math.sin(i * 17.3));
    const along = 0.5 + seed * 0.5;
    const shed = (age * (0.5 + seed) + seed * 7) % 1;
    const al = alpha * (gone ? clamp01(gone * 3) * (1 - clamp01(gone - 0.35) * 1.4) : i % 4 === 0 ? 0.8 * (1 - shed) : 0);
    if (al <= 0.02) return;
    const px = f[0] + (f[2] - f[0]) * along + Math.sin(i + age * 2) * (6 + 90 * gone) * (seed - 0.3);
    const py = f[1] + (f[3] - f[1]) * along + (gone ? -110 * gone * gone : 26 * shed);
    const r = (1.8 + 3.2 * seed) * (1 - gone * 0.5);
    if (seed > 0.72) {
      star(ctx, px, py, r * 2, 4, 0.22);
      ctx.fillStyle = withAlpha('#fffbe6', al);
      ctx.fill();
    } else glow(ctx, px, py, r * 2.4, seed > 0.4 ? '#ffd65a' : '#ff7a2a', al);
  });
  ctx.restore();
}
