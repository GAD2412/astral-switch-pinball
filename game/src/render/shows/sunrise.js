// Solar Phoenix (Radiant): sunrise inside the observatory. A sun climbs over the far end of the
// table throwing looping prominences, its light front travels down the playfield and every planet's
// shadow swings out behind it.

import { BUMPERS, TABLE_H, TABLE_W } from '../../table/table-layout.js';
import { glow, withAlpha } from '../palette.js';
import { TAU, clamp01, ease, easeOut, hash, sphere } from './stage-props.js';

const SUN = [280, 150];

export const sunrise = {
  dur: 3.4,
  pose: 1.5,
  mood: ({ age }) => ({ warm: easeOut(age / 1.2) }),
  floor(ctx, { age, a }) {
    // The planets throw long shadows toward the player, longer as the sun is lower.
    const low = 1 - easeOut(age / 1.8);
    for (const b of BUMPERS) {
      const dx = (b.x - SUN[0]) * 0.8;
      const dy = (b.y - SUN[1]) * 0.8 + 60;
      const len = 1 + low * 2.2;
      ctx.strokeStyle = `rgba(20,4,0,${0.45 * a})`;
      ctx.lineWidth = b.r * 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + dx * len * 0.5, b.y + dy * len * 0.5);
      ctx.stroke();
    }
    // Daybreak: a band of warm light that travels down the table and stays behind it.
    const front = ease(age / 1.6) * (TABLE_H + 200);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, front - 220, 0, front + 30);
    g.addColorStop(0, 'rgba(255,150,40,0.10)');
    g.addColorStop(0.85, `rgba(255,214,120,${0.4 * a})`);
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TABLE_W, Math.max(0, Math.min(TABLE_H, front + 30)));
    ctx.globalCompositeOperation = 'source-over';
  },
  room(ctx, { age, a, still }, view) {
    const up = ease(age / 1.5);
    const [x, y, px] = view.at(SUN[0], SUN[1] + 40, up * 150 - 40);
    const r = (46 + 26 * up) * px;
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y, r * 2.6, '#ff9a2a', 0.5 * a);
    // A brass sunburst behind the disc: long and short rays turning slowly, ringed like an astrolabe.
    const turn = still ? 0 : age * 0.3;
    for (let i = 0; i < 32; i++) {
      const at = (i / 32) * TAU + turn;
      const long = i % 2 === 0;
      const reach = r * (long ? 2.55 : 1.85) * (0.5 + 0.5 * up);
      const wide = long ? 0.07 : 0.045;
      const ray = ctx.createLinearGradient(x + Math.cos(at) * r, y + Math.sin(at) * r, x + Math.cos(at) * reach, y + Math.sin(at) * reach);
      ray.addColorStop(0, withAlpha('#fff2b8', 0.95 * a));
      ray.addColorStop(1, withAlpha('#ff7a1c', 0));
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(at - wide) * r, y + Math.sin(at - wide) * r);
      ctx.lineTo(x + Math.cos(at) * reach, y + Math.sin(at) * reach);
      ctx.lineTo(x + Math.cos(at + wide) * r, y + Math.sin(at + wide) * r);
      ctx.fill();
    }
    for (const [at, width] of [[1.32, 2.4], [1.5, 1]]) {
      ctx.strokeStyle = withAlpha('#ffe1a0', 0.85 * a);
      ctx.lineWidth = width * px;
      ctx.beginPath();
      ctx.arc(x, y, r * at, 0, TAU);
      ctx.stroke();
    }
    // Prominences: arches of plasma that lift off the limb and fall back.
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const at = i * 0.9 + 0.3 + (still ? 0 : age * 0.25);
      const lift = still ? 0.7 : Math.abs(Math.sin(age * 1.7 + i * 2.4));
      const foot = (d) => [x + Math.cos(at + d) * r * 0.94, y + Math.sin(at + d) * r * 0.94];
      const reach = r * (1.3 + 0.75 * lift);
      for (const [width, color, alpha] of [[9, '#ff5a1c', 0.35], [3, '#ffd65a', 0.95]]) {
        ctx.strokeStyle = withAlpha(color, alpha * a);
        ctx.lineWidth = width * px * (0.5 + lift * 0.5);
        ctx.beginPath();
        ctx.moveTo(...foot(-0.25));
        ctx.bezierCurveTo(x + Math.cos(at - 0.4) * reach, y + Math.sin(at - 0.4) * reach, x + Math.cos(at + 0.4) * reach, y + Math.sin(at + 0.4) * reach, ...foot(0.25));
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    sphere(ctx, x, y, r, ['#fffdf0', '#ffc23a', '#c2430f'], a);
    // Granules drifting round the face.
    for (let i = 0; i < 60; i++) {
      const lon = hash(i) * TAU + (still ? 0 : age * 0.5);
      const lat = (hash(i + 90) - 0.5) * 2.6;
      if (Math.cos(lon) <= 0) continue;
      ctx.fillStyle = withAlpha(i % 3 ? '#fff0b0' : '#b8420c', a * 0.5 * Math.cos(lon));
      ctx.beginPath();
      ctx.arc(x + Math.sin(lon) * Math.cos(lat) * r * 0.9, y + Math.sin(lat) * r * 0.9, (1.5 + hash(i + 5) * 3) * px, 0, TAU);
      ctx.fill();
    }
    if (still) return;
    // Embers lifting off the whole table into the warm air.
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const k = (age * (0.35 + hash(i + 2) * 0.35) + hash(i)) % 1;
      const [ex, ey, es] = view.at(hash(i + 20) * TABLE_W, 120 + hash(i + 40) * 600, k * 190);
      glow(ctx, ex, ey, (3 + hash(i) * 5) * es, '#ffb13d', a * Math.sin(Math.PI * k) * clamp01(age / 0.5));
    }
    ctx.globalCompositeOperation = 'source-over';
  },
};
