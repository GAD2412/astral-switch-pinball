// What the shows share: timing curves, a lit sphere, and shadows on the playfield. Every show is a
// pure function of its age, so a replay's frames repeat; none of them reads or writes the game.

import { artRng, makeCanvas, withAlpha } from '../palette.js';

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

/** A cratered moon, painted once and turned as it is drawn; `phase` slides the night side across. */
export function moon(ctx, x, y, r, turn, phase, alpha) {
  if (!moonFace) {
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
  }
  if (r <= 0.5 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.save();
  ctx.rotate(turn);
  ctx.drawImage?.(moonFace, -r, -r, r * 2, r * 2);
  ctx.restore();
  const g = ctx.createRadialGradient(-r * (0.7 - phase), -r * 0.4, r * 0.2, 0, 0, r * 1.5);
  g.addColorStop(0, 'rgba(255,255,255,0.12)');
  g.addColorStop(0.55, 'rgba(20,24,70,0.35)');
  g.addColorStop(1, 'rgba(4,4,24,0.92)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}
