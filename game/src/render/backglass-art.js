// The backglass: the illustrated head of the cabinet, painted once. An observatory on a horizon
// under a rising sun, a telescope beam into a fanned Art Deco sky. Original artwork, drawn in code.

import { C, artRng, makeCanvas, star, withAlpha } from './palette.js';

export const HORIZON = 168;
const cache = new Map();

export function backglass(w, h) {
  const key = `${w}x${h}`;
  if (!cache.has(key)) cache.set(key, paint(w, h));
  return cache.get(key);
}

function paint(w, h) {
  const cv = makeCanvas(w, h);
  const ctx = cv.getContext('2d');
  const cx = w / 2;
  const rng = artRng(303);

  // Sky: indigo at the zenith, plum and ember toward the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, '#0e0a26');
  sky.addColorStop(0.55, '#2a1950');
  sky.addColorStop(0.9, '#7a3d62');
  sky.addColorStop(1, '#e49a58');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Deco sunburst fanning from the horizon, alternate wedges lighter.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, HORIZON);
  ctx.clip();
  for (let i = 0; i < 21; i++) {
    const a = Math.PI + (i / 21) * Math.PI;
    ctx.fillStyle = i % 2 ? 'rgba(255,214,140,0.16)' : 'rgba(255,214,140,0.04)';
    ctx.beginPath();
    ctx.moveTo(cx, HORIZON);
    ctx.arc(cx, HORIZON, 300, a, a + Math.PI / 21);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Stars, a few with a cross sparkle.
  for (let i = 0; i < 70; i++) {
    const x = rng() * w;
    const y = rng() * (HORIZON - 40);
    ctx.fillStyle = `rgba(255,244,214,${0.25 + rng() * 0.6})`;
    ctx.fillRect(x, y, 1 + (rng() > 0.85 ? 1 : 0), 1 + (rng() > 0.85 ? 1 : 0));
  }
  for (const [x, y] of [[60, 30], [212, 70], [96, 96], [190, 24]]) {
    ctx.strokeStyle = 'rgba(255,244,214,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.lineTo(x + 4, y);
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + 4);
    ctx.stroke();
  }

  // Crescent moon, ringed planet.
  ctx.fillStyle = '#e8f1ff';
  ctx.beginPath();
  ctx.arc(26, 112, 11, 0, Math.PI * 2);
  ctx.arc(31, 108.5, 9.6, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  const pl = ctx.createRadialGradient(w - 30, 110, 1, w - 28, 112, 9);
  pl.addColorStop(0, '#ffe3a8');
  pl.addColorStop(1, '#b8692a');
  ctx.fillStyle = pl;
  ctx.beginPath();
  ctx.arc(w - 28, 112, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246,220,154,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w - 28, 112, 14, 3.6, -0.35, 0, Math.PI * 2);
  ctx.stroke();

  // The rising sun behind the dome: gilded, with engraved rings.
  const sun = ctx.createRadialGradient(cx, HORIZON, 4, cx, HORIZON, 62);
  sun.addColorStop(0, '#fff2c4');
  sun.addColorStop(0.5, '#ffc15a');
  sun.addColorStop(1, '#e2762e');
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, HORIZON);
  ctx.clip();
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(cx, HORIZON, 62, 0, Math.PI * 2);
  ctx.fill();
  for (const r of [50, 40, 31]) {
    ctx.strokeStyle = 'rgba(120,50,10,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, HORIZON, r, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Telescope beam rising to the sky.
  const tx = cx + 34;
  const ty = HORIZON - 52;
  const beam = ctx.createLinearGradient(tx, ty, tx + 40, 6);
  beam.addColorStop(0, 'rgba(255,248,214,0.6)');
  beam.addColorStop(1, 'rgba(255,248,214,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx + 14, 4);
  ctx.lineTo(tx + 64, 4);
  ctx.closePath();
  ctx.fill();

  // Ground and the observatory: stepped Deco towers, the great dome and its telescope.
  ctx.fillStyle = '#0a0716';
  ctx.fillRect(0, HORIZON, w, h - HORIZON);
  const tower = (x0, widths, heights) => {
    let x = x0;
    widths.forEach((ww, i) => {
      ctx.fillRect(x, HORIZON - heights[i], ww, heights[i]);
      x += ww;
    });
  };
  ctx.fillStyle = '#120c26';
  tower(14, [22, 20, 18, 16], [26, 40, 54, 34]);
  tower(w - 14 - 76, [16, 18, 20, 22], [34, 54, 40, 26]);
  // Spires.
  ctx.fillRect(14 + 42 - 1, HORIZON - 54 - 16, 2, 16);
  ctx.fillRect(w - 14 - 76 + 34 - 1, HORIZON - 54 - 16, 2, 16);
  // Lit windows.
  ctx.fillStyle = 'rgba(255,205,110,0.85)';
  for (const x of [20, 34, 52, 66, w - 82, w - 66, w - 48, w - 30]) {
    for (let k = 0; k < 4; k++) if (rng() > 0.25) ctx.fillRect(x, HORIZON - 14 - k * 9, 3, 4);
  }
  // The dome with its slit and the telescope tube.
  ctx.fillStyle = '#1b1238';
  ctx.beginPath();
  ctx.arc(cx, HORIZON, 34, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 44, HORIZON - 8, 88, 8);
  ctx.strokeStyle = C.brass;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, HORIZON, 34, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,140,0.9)';
  ctx.beginPath();
  ctx.moveTo(cx + 4, HORIZON - 34);
  ctx.lineTo(cx + 12, HORIZON - 32);
  ctx.lineTo(cx + 12, HORIZON - 4);
  ctx.lineTo(cx + 4, HORIZON - 4);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(cx + 8, HORIZON - 30);
  ctx.rotate(-0.78);
  ctx.fillStyle = '#2d2058';
  ctx.fillRect(0, -4, 44, 8);
  ctx.strokeStyle = C.brassHi;
  ctx.lineWidth = 1;
  ctx.strokeRect(0, -4, 44, 8);
  ctx.fillStyle = C.brass;
  ctx.fillRect(40, -5, 5, 10);
  ctx.restore();

  // Brass horizon band with a row of tiny stars, then the stage below.
  const band = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 5);
  band.addColorStop(0, C.brassHi);
  band.addColorStop(1, C.brassLo);
  ctx.fillStyle = band;
  ctx.fillRect(0, HORIZON, w, 4);
  ctx.fillStyle = withAlpha(C.brassHi, 0.8);
  for (let x = 12; x < w; x += 24) {
    star(ctx, x, HORIZON + 12, 2.6, 4, 0.4);
    ctx.fill();
  }
  const stage = ctx.createLinearGradient(0, HORIZON + 4, 0, h);
  stage.addColorStop(0, 'rgba(60,30,70,0.5)');
  stage.addColorStop(1, 'rgba(10,6,20,0)');
  ctx.fillStyle = stage;
  ctx.fillRect(0, HORIZON + 4, w, h - HORIZON - 4);

  // Inset brass frame and corner fans.
  ctx.strokeStyle = withAlpha(C.brassHi, 0.55);
  ctx.lineWidth = 1;
  ctx.strokeRect(5.5, 5.5, w - 11, h - 11);
  for (const [x, y, sx, sy] of [[6, 6, 1, 1], [w - 6, 6, -1, 1], [6, h - 6, 1, -1], [w - 6, h - 6, -1, -1]]) {
    ctx.strokeStyle = withAlpha(C.brassHi, 0.7);
    for (const r of [8, 13, 18]) {
      ctx.beginPath();
      ctx.arc(x, y, r, sx > 0 ? (sy > 0 ? 0 : -Math.PI / 2) : sy > 0 ? Math.PI / 2 : Math.PI, sx > 0 ? (sy > 0 ? Math.PI / 2 : 0) : sy > 0 ? Math.PI : Math.PI * 1.5);
      ctx.stroke();
    }
  }
  return cv;
}
