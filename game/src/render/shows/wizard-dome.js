// Wizard mode: the dome's shutters part, a brass armillary rises off the playfield and turns, the
// five restored figures circle it, and starlight is drawn up from the table into the open sky.

import { CONSTELLATIONS } from '../../rules/constellations.js';
import { TABLE_W } from '../../table/table-layout.js';
import { glow, star, withAlpha } from '../palette.js';
import { figure } from './constellation-flight.js';
import { TAU, clamp01, curve, ease, easeOut, hash, shadow, sphere } from './stage-props.js';

const MID = { x: 280, y: 420 };
const RINGS = [
  { r: 206, tilt: 1.22, spin: 0.7, roll: 0.35 },
  { r: 172, tilt: 1.05, spin: -1, roll: -0.7 },
  { r: 138, tilt: 1.38, spin: 1.4, roll: 1.45 },
];

/** One half of the armillary: `front` is the half toward the player. */
function armillary(ctx, a, grow, age, front) {
  RINGS.forEach((ring, n) => {
    const tilt = ring.tilt + 0.2 * Math.sin(age * 1.1 + n * 2);
    const roll = ring.roll + age * ring.spin;
    const point = (i, k = 1) => {
      const t = (i / 72) * TAU;
      const px = Math.cos(t) * ring.r * grow * k;
      const flat = Math.sin(t) * ring.r * grow * k;
      const py = flat * Math.cos(tilt);
      return [MID.x + px * Math.cos(roll) - py * Math.sin(roll), MID.y + px * Math.sin(roll) + py * Math.cos(roll), flat * Math.sin(tilt)];
    };
    const arc = new Array(73).fill(0).map((_, i) => point(i));
    const path = () => {
      ctx.beginPath();
      for (let i = 0; i < 72; i++) {
        if ((arc[i][2] + arc[i + 1][2] >= 0) !== front) continue;
        ctx.moveTo(arc[i][0], arc[i][1]);
        ctx.lineTo(arc[i + 1][0], arc[i + 1][1]);
      }
    };
    // A brass band: shadow, metal, glint and its engraved graduations.
    const dim = front ? 1 : 0.5;
    ctx.lineCap = 'round';
    for (const [width, color, alpha] of [[11, '#1c0f06', 0.8], [7, '#b9822f', 1], [2.4, '#fff0bd', 1]]) {
      ctx.strokeStyle = withAlpha(color, alpha * dim * a);
      ctx.lineWidth = width * (front ? 1 : 0.65);
      path();
      ctx.stroke();
    }
    ctx.strokeStyle = withAlpha('#fff3c9', 0.8 * dim * a);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 72; i += 3) {
      if ((arc[i][2] >= 0) !== front) continue;
      const [ix, iy] = point(i, 0.955);
      ctx.moveTo(ix, iy);
      ctx.lineTo(arc[i][0], arc[i][1]);
    }
    ctx.stroke();
  });
}

/** The five figures on a tilted circle round the instrument: [index, u, v, depth]. */
const circle = (age, grow) => CONSTELLATIONS.map((def, i) => {
  const ang = -Math.PI / 2 + (i / CONSTELLATIONS.length) * TAU + age * 0.5;
  return [i, MID.x + Math.cos(ang) * 200 * grow, MID.y + Math.sin(ang) * 140 * grow, Math.sin(ang)];
});

export const wizardDome = {
  dur: 4.4,
  pose: 2,
  mood: ({ age }) => ({ open: ease((age - 0.2) / 1.1), chase: 3 }),
  floor(ctx, { age, a }) {
    shadow(ctx, MID.x, MID.y + 40, 230 * easeOut(age / 1), 60, 0.6 * a);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, MID.x, MID.y, 260 * easeOut(age / 0.8), '#ffd65a', 0.3 * a);
    ctx.globalCompositeOperation = 'source-over';
  },
  air(ctx, { age, a }) {
    const grow = easeOut(age / 1.1);
    ctx.save();
    // It lifts off the table as it opens.
    ctx.translate(0, -46 * ease((age - 0.3) / 1.2));
    armillary(ctx, a, grow, age, false);
    sphere(ctx, MID.x, MID.y, 38 * grow, ['#fffdf0', '#ffc94e', '#7a4410'], a);
    armillary(ctx, a, grow, age, true);
    ctx.restore();
    for (const [i, u, v, depth] of circle(age, grow)) {
      const k = 0.85 + 0.25 * depth;
      const def = CONSTELLATIONS[i];
      figure(ctx, def, u - 62 * k, v - 44 * k - 70, 124 * k, 88 * k, def.color, a, age - i * 0.2);
    }
  },
  room(ctx, { age, a, still }, view) {
    if (still) return;
    // Starlight drawn up off the table and out through the open dome.
    for (let i = 0; i < 70; i++) {
      const t = (age * 0.55 + hash(i)) % 1;
      if (age < 0.5 + hash(i + 9) * 0.6) continue;
      const from = view.at(60 + hash(i + 30) * (TABLE_W - 120), 200 + hash(i + 60) * 520, 0);
      const to = [640 + (hash(i + 80) - 0.5) * 400, 14 + hash(i + 5) * 40];
      const [x, y] = curve([from[0], from[1]], [from[0] + (hash(i + 1) - 0.5) * 220, 200], to, t);
      const al = a * Math.sin(Math.PI * clamp01(t));
      ctx.fillStyle = withAlpha(i % 3 ? '#fff3c9' : '#ffd65a', al);
      star(ctx, x, y, 2.5 + hash(i + 12) * 5, 4, 0.24);
      ctx.fill();
    }
  },
};
