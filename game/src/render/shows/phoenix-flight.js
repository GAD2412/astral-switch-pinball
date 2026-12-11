// Phoenix Jackpot: the bird climbs out of the orrery, banks round the observatory beating its wings,
// sheds feathers that drift down onto the table, trails fire, and leaves through the dome.

import { ORRERY_INSERT } from '../../table/table-layout.js';
import { glow, withAlpha } from '../palette.js';
import { drawBird } from '../phoenix-art.js';
import { TAU, clamp01, curve, ease, hash, lerp, shadow } from './stage-props.js';

const O = ORRERY_INSERT;
const LEAVE = 2.7;

/** Where the bird is at `t` seconds: [u, v, z] on and above the table. */
export function flight(t) {
  if (t < 0.8) return curve([O.x, O.y, 0], [O.x - 20, O.y - 60, 170], [O.x, 400, 120], ease(t / 0.8));
  if (t < LEAVE) {
    // A slow figure: out to the left, up the table, across to the right and back.
    const k = (t - 0.8) / (LEAVE - 0.8);
    return [O.x - Math.sin(k * TAU) * 150 * clamp01(k * 2.5), 400 - Math.sin(k * Math.PI) * 190, 120 + Math.sin(k * TAU * 2) * 24];
  }
  const k = ease((t - LEAVE) / 1.1);
  return curve([O.x, 400, 120], [O.x + 170, 220, 170], [O.x, 20, 150], k);
}

const bank = (t) => Math.max(-0.5, Math.min(0.5, (flight(t + 0.06)[0] - flight(t - 0.06)[0]) / 34));

export const phoenixFlight = {
  dur: 3.9,
  pose: 1.2,
  floor(ctx, { age, a }) {
    const [u, v, z] = flight(age);
    // Its light and its shadow move over the playfield with it.
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, u, v, 170, '#ff8a2a', 0.38 * a);
    ctx.globalCompositeOperation = 'source-over';
    shadow(ctx, u, v, 130, z * 0.5, 0.55 * a);
  },
  room(ctx, { age, a, still }, view) {
    const at = (t) => view.at(...flight(t));
    const gone = clamp01((age - 3.1) / 0.8);
    if (!still) {
      // The fire it leaves behind: a tapering ribbon along the path just flown.
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 30; i > 0; i--) {
        const t = age - i * 0.045;
        if (t < 0.15) continue;
        const [x0, y0, px] = at(t);
        const [x1, y1] = at(t + 0.046);
        const k = 1 - i / 31;
        const lick = Math.sin(i * 1.9 - age * 14) * 9 * px * (1 - k);
        for (const [width, color, alpha] of [[78, '#d8321c', 0.28], [36, '#ff8a1c', 0.5], [12, '#ffe9a0', 0.85]]) {
          ctx.strokeStyle = withAlpha(color, alpha * k * a);
          ctx.lineWidth = width * k * px;
          ctx.beginPath();
          ctx.moveTo(x0 + lick, y0 + 58 * px);
          ctx.lineTo(x1 + lick, y1 + 58 * px);
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      drawFallingFeathers(ctx, age, a, view);
    }
    const [x, y, px] = at(age);
    drawBird(ctx, {
      x,
      y,
      size: px * (0.38 + 0.32 * clamp01(age / 0.9)) * (1 - 0.45 * ease((age - LEAVE) / 1.1)),
      tilt: still ? 0 : bank(age) * 0.7,
      squash: still ? 1 : 1 - Math.abs(bank(age)) * 0.45,
      spread: ease((age - 0.2) / 0.6),
      beat: still ? 0 : Math.sin((age - 1) * 7.5),
      gone,
      alpha: a,
      age,
    });
  },
};

/** Feathers shed along the way: each hangs, rocks from side to side and settles. */
function drawFallingFeathers(ctx, age, a, view) {
  for (let i = 0; i < 22; i++) {
    const born = 0.6 + i * 0.11;
    const t = age - born;
    if (t <= 0) continue;
    const [u0, v0, z0] = flight(born);
    const side = i % 2 ? 1 : -1;
    const u = u0 + side * (50 + hash(i) * 90) + Math.sin(t * 3.4 + i) * 22;
    const z = Math.max(4, z0 - t * (62 + hash(i + 7) * 40));
    const [x, y, px] = view.at(u, v0 + hash(i + 3) * 60, z);
    const alpha = a * clamp01(t / 0.15) * clamp01((2 - t) / 0.6);
    if (alpha <= 0.02) continue;
    const len = (20 + hash(i + 11) * 16) * px;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 3.4 + i) * 0.9 + side * 0.6);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, withAlpha('#fff2b8', alpha));
    g.addColorStop(0.5, withAlpha('#ffab2c', alpha));
    g.addColorStop(1, withAlpha('#b5243a', alpha * 0.6));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(0, -len * 0.42, len, lerp(0, -len * 0.2, hash(i)));
    ctx.quadraticCurveTo(0, len * 0.28, -len, 0);
    ctx.fill();
    ctx.strokeStyle = withAlpha('#fffbe4', alpha);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(len * 0.8, 0);
    ctx.stroke();
    ctx.restore();
  }
}
