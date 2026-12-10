// Eclipse: the Moon's shadow crosses the whole observatory from west to east. At totality the Moon
// stands before the Sun over the table and the corona's filaments stream and change.

import { TABLE_H, TABLE_W } from '../../table/table-layout.js';
import { glow, withAlpha } from '../palette.js';
import { TAU, clamp01, ease, easeOut, shadow, sphere, standAt } from './stage-props.js';

const MID = { x: 280, y: 400 };
const R = 70;
/** The pair hang over the upper table, this high above it. */
const SKY = { y: MID.y - 120, z: 130 };

/** How far the shadow's centre is from the middle: -1 not yet arrived, 0 totality, 1 gone. */
export const shadowAt = (age) => (age < 1.3 ? ease(age / 1.3) - 1 : age < 2.6 ? 0 : ease((age - 2.6) / 1));

function umbra(ctx, x, y, reach, alpha, w, h) {
  const g = ctx.createRadialGradient(x, y, reach * 0.35, x, y, reach);
  g.addColorStop(0, `rgba(3,0,16,${alpha})`);
  g.addColorStop(0.65, `rgba(10,2,30,${alpha * 0.8})`);
  g.addColorStop(1, 'rgba(10,2,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** The Sun, the Moon crossing it and the corona, hung in the air over the table. */
function pair(ctx, { age, a, still }, view) {
  const x = MID.x + shadowAt(age) * 300;
  const y = SKY.y;
  const cover = easeOut(age / 1.3) * (1 - ease((age - 2.6) / 0.8));
  const mx = MID.x + shadowAt(age) * 520;
  standAt(ctx, view, MID.x, y, SKY.z);
  ctx.globalCompositeOperation = 'lighter';
  // The corona: broad helmet streamers that lean and stretch, with fine looping threads inside.
  const fine = ctx.createRadialGradient(x, y, R, x, y, R * 2.9);
  fine.addColorStop(0, `rgba(255,243,214,${0.8 * a * cover})`);
  fine.addColorStop(0.35, `rgba(255,143,177,${0.34 * a * cover})`);
  fine.addColorStop(1, 'rgba(180,140,255,0)');
  const t = still ? 2 : age;
  ctx.fillStyle = fine;
  for (const [at, reach, wide] of [[0.15, 2.8, 0.5], [1.25, 1.8, 0.3], [2.5, 2.2, 0.4], [3.35, 2.9, 0.46], [4.5, 1.7, 0.28], [5.5, 2.3, 0.36]]) {
    const lean = at + 0.22 * Math.sin(t * 1.3 + at * 2);
    const len = R * (reach + 0.25 * Math.sin(t * 2.1 + at * 3));
    const p = (ang, r) => [x + Math.cos(ang) * r, y + Math.sin(ang) * r];
    ctx.beginPath();
    ctx.moveTo(...p(at - wide, R));
    ctx.quadraticCurveTo(...p(at - wide * 0.5, R * 1.7), ...p(lean, len));
    ctx.quadraticCurveTo(...p(at + wide * 0.5, R * 1.7), ...p(at + wide, R));
    ctx.fill();
  }
  ctx.strokeStyle = fine;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const ang = (i / 70) * TAU;
    const len = R * (1.25 + 0.5 * Math.abs(Math.sin(i * 12.9)) + 0.18 * Math.sin(t * 3 + i * 1.7));
    const bend = ang + 0.6 * Math.sin(i * 5.3 + t * 1.6);
    ctx.moveTo(x + Math.cos(ang) * R, y + Math.sin(ang) * R);
    ctx.quadraticCurveTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len, x + Math.cos(bend) * len, y + Math.sin(bend) * len);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  sphere(ctx, x, y, R, ['#fffbe0', '#ffbe46', '#d9541c'], a * clamp01(age / 0.3));
  sphere(ctx, mx, y, R * 1.02, ['#2e2250', '#120a24', '#020008'], a);
  ctx.globalCompositeOperation = 'lighter';
  // The ring of light round the covered disc, so totality reads as an eclipse and not as a hole.
  const over = 1 - clamp01(Math.abs(mx - x) / R);
  for (const [width, color, al] of [[16, '#ff8fb1', 0.3], [7, '#ffd9a0', 0.6], [2.5, '#fffdf2', 1]]) {
    ctx.strokeStyle = withAlpha(color, al * a * over);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(mx, y, R * 1.05, 0, TAU);
    ctx.stroke();
  }
  // Prominences at the limb, and the diamond ring as the last light slips past.
  ctx.lineWidth = 3;
  for (const [ang, h] of [[0.5, 15], [2.4, 22], [3.9, 12], [5.3, 18]]) {
    ctx.strokeStyle = withAlpha('#ff5a7a', 0.85 * a * cover);
    ctx.beginPath();
    ctx.arc(x + Math.cos(ang) * R, y + Math.sin(ang) * R, h * (0.8 + 0.2 * Math.sin(t * 3 + ang)), ang - 1.7, ang + 1.7);
    ctx.stroke();
  }
  for (const [at, ang] of [[1.15, 0.7], [2.7, 3.6]]) {
    const d = clamp01((age - at) / 0.5);
    if (d > 0 && d < 1) glow(ctx, x + Math.cos(ang) * R, y + Math.sin(ang) * R, 20 + 50 * Math.sin(Math.PI * d), '#ffffff', a * Math.sin(Math.PI * d));
  }
  ctx.globalCompositeOperation = 'source-over';
}

export const eclipsePass = {
  dur: 3.6,
  pose: 2,
  mood: ({ age }) => ({ night: 1 - Math.abs(shadowAt(age)) }),
  floor(ctx, { age, a }) {
    // Under the lamps and targets, so everything that matters stays readable.
    umbra(ctx, MID.x + shadowAt(age) * 760, MID.y, 620, 0.7 * a, TABLE_W, TABLE_H);
    shadow(ctx, MID.x + shadowAt(age) * 520, SKY.y, R * 1.5, SKY.z, a);
  },
  room(ctx, k, view, w, h) {
    const { age, a } = k;
    // The same shadow sweeps the room; the table's own is on its floor already.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    view.table.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip('evenodd');
    umbra(ctx, w / 2 + shadowAt(age) * w, h * 0.45, w * 0.8, 0.28 * a, w, h);
    ctx.restore();
    pair(ctx, k, view);
  },
};
