// The under-playfield illustration: a hand-engraved celestial chart painted once into the floor
// layer. Nothing here collides with anything: it sits beneath the physical parts, which are drawn
// from the layout data on top. Regions: a polar star chart and Milky Way across the sky, an
// engraved sun (left) and crescent moon (right), constellation boundaries, the zodiac band that
// frames the orrery, and an Art Deco apron above the drain.

import { ORRERY_INSERT, TABLE_H, TABLE_W } from '../table/table-layout.js';
import { C, artRng, font, glow, spacedText, star, withAlpha } from './palette.js';

export const SUN_ART = { x: 128, y: 334, r: 46 };
export const MOON_ART = { x: 404, y: 336, r: 42 };

/** Where each constellation's figure is engraved on the floor (x, y, w, h); lit by progress. */
export const FLOOR_FIGURES = {
  navigator: [98, 196, 78, 58],
  twinMoons: [350, 146, 78, 56],
  solarPhoenix: [92, 300, 82, 58],
  brokenCompass: [108, 474, 66, 60],
  eclipseGate: [352, 304, 80, 56],
};

// U+FE0E asks for the text (engraved) form of each sign, never the coloured emoji.
const ZODIAC = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => `${g}\uFE0E`);

export function paintSky(ctx) {
  const rng = artRng(1977);
  // Lacquer base with regional colour: warm by the sun, cool by the moon, plum toward the drain.
  const sky = ctx.createLinearGradient(0, 0, 0, TABLE_H);
  sky.addColorStop(0, '#0b1238');
  sky.addColorStop(0.5, '#101a4a');
  sky.addColorStop(1, '#160d2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  for (const [x, y, r, col, a] of [
    [128, 330, 190, '#a8561e', 0.34], [404, 330, 180, '#2a6e9a', 0.34], [264, 250, 170, '#3c2d86', 0.4],
    [264, 640, 260, '#5a2250', 0.36], [60, 120, 130, '#5b3aa8', 0.3], [470, 520, 120, '#1f5a6a', 0.3],
  ]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, withAlpha(col, a));
    g.addColorStop(1, withAlpha(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Milky Way: a soft band of dust and many faint stars, lower-left to upper-right.
  ctx.save();
  ctx.translate(264, 380);
  ctx.rotate(-0.95);
  const band = ctx.createLinearGradient(0, -70, 0, 70);
  band.addColorStop(0, 'rgba(190,200,255,0)');
  band.addColorStop(0.5, 'rgba(190,200,255,0.09)');
  band.addColorStop(1, 'rgba(190,200,255,0)');
  ctx.fillStyle = band;
  ctx.fillRect(-520, -70, 1040, 140);
  for (let i = 0; i < 900; i++) {
    const u = (rng() - 0.5) * 1040;
    const v = (rng() + rng() + rng() - 1.5) * 46;
    ctx.fillStyle = withAlpha('#dfe6ff', 0.12 + rng() * 0.35);
    ctx.fillRect(u, v, 0.9, 0.9);
  }
  ctx.restore();
  // Field stars by magnitude; the brightest carry a small cross of light.
  for (let i = 0; i < 420; i++) {
    const x = rng() * TABLE_W;
    const y = rng() * TABLE_H;
    const m = rng();
    const r = m < 0.04 ? 1.6 : m < 0.2 ? 1 : 0.55;
    ctx.fillStyle = withAlpha(m < 0.04 ? '#fff4d8' : '#d4dcff', 0.35 + rng() * 0.55);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (m < 0.04) {
      ctx.strokeStyle = withAlpha('#fff4d8', 0.35);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
    }
  }
}

/** A polar star chart engraved in brass: declination circles, hour lines and their numbers. */
export function paintStarChart(ctx) {
  const cx = 264;
  const cy = 232;
  ctx.save();
  ctx.strokeStyle = withAlpha(C.brass, 0.17);
  ctx.lineWidth = 0.8;
  for (let r = 70; r <= 560; r += 70) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let h = 0; h < 24; h++) {
    const a = (h / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
    ctx.lineTo(cx + Math.cos(a) * 620, cy + Math.sin(a) * 620);
    ctx.stroke();
  }
  // Hour numerals along the 210 px circle and declinations down the meridian.
  ctx.fillStyle = withAlpha(C.brassHi, 0.32);
  ctx.font = font(7, '600');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const roman = ['XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let h = 0; h < 24; h += 2) {
    const a = (h / 24) * Math.PI * 2 + Math.PI / 24;
    ctx.fillText(roman[h], cx + Math.cos(a) * 214, cy + Math.sin(a) * 214);
  }
  for (const [r, d] of [[140, '+60°'], [280, '+30°'], [420, '0°']]) ctx.fillText(d, cx + 6, cy + r - 6);
  ctx.restore();
  // Constellation boundaries: dashed brass borders like a printed atlas.
  ctx.save();
  ctx.strokeStyle = withAlpha(C.brass, 0.22);
  ctx.setLineDash([2, 4]);
  ctx.lineWidth = 1;
  for (const path of [
    [[90, 186], [182, 186], [182, 268], [90, 268]],
    [[86, 292], [180, 292], [180, 372], [86, 372]],
    [[344, 138], [436, 138], [436, 210], [344, 210]],
    [[346, 296], [440, 296], [440, 374], [346, 374]],
    [[102, 466], [182, 466], [182, 542], [102, 542]],
  ]) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/** The engraved sun: a hatched disc, a wreath of long and short rays and a face of concentric lines. */
export function paintSun(ctx) {
  const { x, y, r } = SUN_ART;
  ctx.save();
  glow(ctx, x, y, r * 2.4, '#ff9a3c', 0.35);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const long = i % 2 === 0;
    const r1 = r + 4;
    const r2 = r + (long ? 30 : 16);
    const w = long ? 0.07 : 0.05;
    ctx.fillStyle = withAlpha(long ? '#ffcf7a' : '#e8954a', long ? 0.5 : 0.38);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
    ctx.lineTo(x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1);
    ctx.closePath();
    ctx.fill();
  }
  const disc = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
  disc.addColorStop(0, 'rgba(255,214,140,0.55)');
  disc.addColorStop(0.7, 'rgba(214,120,48,0.42)');
  disc.addColorStop(1, 'rgba(120,52,20,0.5)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha('#ffd99a', 0.55);
  ctx.lineWidth = 1;
  for (let k = 0.3; k < 1; k += 0.14) {
    ctx.beginPath();
    ctx.arc(x, y, r * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = withAlpha(C.brassHi, 0.7);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = withAlpha(C.brassHi, 0.55);
  ctx.font = font(8, '700');
  spacedText(ctx, 'SOL', x, y + r + 40, 3);
  ctx.restore();
}

/** The engraved moon: a crescent with maria and craters, and its phases ringed around it. */
export function paintMoon(ctx) {
  const { x, y, r } = MOON_ART;
  ctx.save();
  glow(ctx, x, y, r * 2.2, '#7fb8ff', 0.3);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const face = ctx.createRadialGradient(x - r * 0.4, y - r * 0.3, 2, x, y, r);
  face.addColorStop(0, 'rgba(232,240,255,0.55)');
  face.addColorStop(1, 'rgba(120,140,190,0.4)');
  ctx.fillStyle = face;
  ctx.fill();
  const rng = artRng(88);
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.75;
    const cr = 2 + rng() * 6;
    ctx.fillStyle = 'rgba(70,90,140,0.35)';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,240,255,0.3)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  // The night side: a shadow disc that turns the full moon into a crescent.
  ctx.fillStyle = 'rgba(10,16,48,0.7)';
  ctx.beginPath();
  ctx.arc(x + r * 0.42, y - r * 0.08, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha('#cfe3ff', 0.7);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  // Eight phases on a ring.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * (r + 18);
    const py = y + Math.sin(a) * (r + 18);
    ctx.fillStyle = 'rgba(220,232,255,0.5)';
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(12,18,50,0.85)';
    ctx.beginPath();
    ctx.arc(px + Math.cos((i / 8) * Math.PI * 2) * 4.5, py, 4.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = withAlpha('#cfe3ff', 0.6);
  ctx.font = font(8, '700');
  spacedText(ctx, 'LUNA', x, y + r + 36, 3);
  ctx.restore();
}

/** The zodiac band and graduated rings the orrery mechanism stands on. */
export function paintOrreryBase(ctx) {
  const { x, y } = ORRERY_INSERT;
  ctx.save();
  // A sunk well with an inner shadow.
  const well = ctx.createRadialGradient(x, y, 20, x, y, 96);
  well.addColorStop(0, 'rgba(40,30,70,0.6)');
  well.addColorStop(0.8, 'rgba(10,8,26,0.75)');
  well.addColorStop(1, 'rgba(10,8,26,0)');
  ctx.fillStyle = well;
  ctx.beginPath();
  ctx.arc(x, y, 96, 0, Math.PI * 2);
  ctx.fill();
  // Zodiac band: a brass ring with twelve houses and their signs.
  ctx.lineWidth = 15;
  ctx.strokeStyle = 'rgba(70,46,18,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, 82, 0, Math.PI * 2);
  ctx.stroke();
  const band = ctx.createLinearGradient(x - 90, y - 90, x + 90, y + 90);
  band.addColorStop(0, '#8a6428');
  band.addColorStop(0.5, '#e8c77e');
  band.addColorStop(1, '#6e4f1f');
  ctx.lineWidth = 12;
  ctx.strokeStyle = band;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,24,6,0.8)';
  ctx.lineWidth = 1;
  for (const rr of [76, 88]) {
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2408';
  ctx.font = font(9, '700');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 76, y + Math.sin(a) * 76);
    ctx.lineTo(x + Math.cos(a) * 88, y + Math.sin(a) * 88);
    ctx.stroke();
    const m = a + Math.PI / 12;
    ctx.fillText(ZODIAC[i], x + Math.cos(m) * 82, y + Math.sin(m) * 82 + 0.5);
  }
  // Degree scale inside the band.
  ctx.strokeStyle = withAlpha(C.brassHi, 0.55);
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const l = i % 10 === 0 ? 6 : i % 5 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 74, y + Math.sin(a) * 74);
    ctx.lineTo(x + Math.cos(a) * (74 - l), y + Math.sin(a) * (74 - l));
    ctx.stroke();
  }
  ctx.restore();
}

/** Art Deco apron above the drain: a sunburst fan, a stepped brass plate and the machine's name. */
export function paintApron(ctx) {
  ctx.save();
  const cx = 264;
  const cy = 800;
  for (let i = 0; i < 19; i++) {
    const a = Math.PI + (i / 18) * Math.PI;
    ctx.fillStyle = i % 2 ? 'rgba(201,164,92,0.10)' : 'rgba(255,190,120,0.05)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 250, a, a + Math.PI / 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = withAlpha(C.brass, 0.45);
  ctx.lineWidth = 1;
  for (const r of [120, 150, 190]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.fillStyle = withAlpha(C.brassHi, 0.62);
  ctx.font = font(10, '700');
  spacedText(ctx, 'THE LAST OBSERVATORY', cx, 652, 3.5);
  ctx.fillStyle = withAlpha(C.brassHi, 0.4);
  ctx.font = font(7, '600');
  spacedText(ctx, 'ANNO MMXXVI  ·  ASTRAL SWITCH  ·  OBSERVATORIUM', cx, 666, 2);
  for (const dx of [-112, 112]) {
    ctx.fillStyle = withAlpha(C.brassHi, 0.5);
    star(ctx, cx + dx, 648, 4, 4, 0.35);
    ctx.fill();
  }
  ctx.restore();
}

/** One constellation figure on the floor: faint engraving, nodes lit by progress, ablaze when restored. */
export function drawFloorFigure(ctx, c, lit, restored, since, time) {
  const box = FLOOR_FIGURES[c.id];
  if (!box) return;
  const [bx, by, bw, bh] = box;
  const pos = c.stars.map(([sx, sy]) => [bx + sx * bw, by + sy * bh]);
  const burst = since < 3 ? 1 - since / 3 : 0;
  ctx.save();
  if (restored) glow(ctx, bx + bw / 2, by + bh / 2, bw * 0.9, c.color, 0.32 + burst * 0.5);
  for (const [a, b] of c.lines) {
    const on = restored || (lit.has(c.nodes[a]) && lit.has(c.nodes[b]));
    ctx.strokeStyle = on ? withAlpha(c.color, restored ? 0.9 : 0.6) : 'rgba(200,210,255,0.16)';
    ctx.lineWidth = on ? 1.6 : 0.8;
    ctx.beginPath();
    ctx.moveTo(pos[a][0], pos[a][1]);
    ctx.lineTo(pos[b][0], pos[b][1]);
    ctx.stroke();
  }
  c.nodes.forEach((n, i) => {
    const on = restored || lit.has(n);
    const [x, y] = pos[i];
    if (on) glow(ctx, x, y, 11, c.color, 0.7 + 0.2 * Math.sin(time * 3 + i));
    ctx.fillStyle = on ? '#fffbe9' : 'rgba(200,210,255,0.35)';
    star(ctx, x, y, on ? 4 : 2.6, 4, 0.35);
    ctx.fill();
  });
  ctx.restore();
}
