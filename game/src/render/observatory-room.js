// The room the machine stands in: the observatory's stone drum and ribbed dome, arched windows on
// the night, a refractor on its pier, an armillary on a plinth and a tiled floor. The still parts are
// painted once; the instruments and the window moons move.

import { C, artRng, glow, makeCanvas, withAlpha } from './palette.js';
import { drawGear } from './cabinet-art.js';

const TAU = Math.PI * 2;
const WINDOWS = [[322, 156], [958, 156]];
const FLOOR_Y = 566;

export function paintRoom(scale, w, h) {
  const cv = makeCanvas(w * scale, h * scale);
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  const rng = artRng(42);
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, '#080a1c');
  wall.addColorStop(0.45, '#1d1630');
  wall.addColorStop(1, '#2c1c26');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);
  // Ashlar courses of the drum.
  for (let y = 110, row = 0; y < FLOOR_Y; y += 38, row++) {
    for (let x = (row % 2) * -45; x < w; x += 90) {
      ctx.fillStyle = `rgba(${rng() < 0.5 ? '255,214,170' : '0,0,0'},${0.025 + rng() * 0.035})`;
      ctx.fillRect(x + 2, y + 2, 86, 34);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x, y, 90, 2);
      ctx.fillRect(x, y, 2, 38);
    }
  }
  // The dome above: brass ribs rising to the oculus, with sky between them.
  const dome = ctx.createLinearGradient(0, 0, 0, 120);
  dome.addColorStop(0, '#040618');
  dome.addColorStop(1, '#14143a');
  ctx.fillStyle = dome;
  ctx.fillRect(0, 0, w, 104);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = withAlpha('#dfe6ff', 0.2 + rng() * 0.6);
    ctx.fillRect(rng() * w, rng() * 100, 1.3, 1.3);
  }
  for (let i = -8; i <= 8; i++) {
    for (const [width, color] of [[9, '#1a1008'], [3, 'rgba(217,178,94,0.55)']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 118, 112);
      ctx.quadraticCurveTo(w / 2 + i * 96, 16, w / 2 + i * 22, -20);
      ctx.stroke();
    }
  }
  for (const [y, hh] of [[100, 14], [FLOOR_Y - 12, 14]]) {
    const cornice = ctx.createLinearGradient(0, y, 0, y + hh);
    cornice.addColorStop(0, '#d9b25e');
    cornice.addColorStop(0.25, '#6b4515');
    cornice.addColorStop(1, '#160c04');
    ctx.fillStyle = cornice;
    ctx.fillRect(0, y, w, hh);
  }
  for (const [x, y] of WINDOWS) paintWindow(ctx, x, y, rng);
  // Tiled floor running back to the wall.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, h);
  floor.addColorStop(0, '#160e1c');
  floor.addColorStop(1, '#3a2428');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, w, h - FLOOR_Y);
  ctx.strokeStyle = 'rgba(217,178,94,0.22)';
  ctx.lineWidth = 1.2;
  for (let i = -14; i <= 14; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 54, FLOOR_Y);
    ctx.lineTo(w / 2 + i * 150, h);
    ctx.stroke();
  }
  for (let y = FLOOR_Y + 10, step = 14; y < h; y += step, step *= 1.32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Lamps on the wall, and the machine's own shadow on the floor.
  for (const x of [300, 980]) {
    glow(ctx, x, 300, 150, '#ffb36b', 0.3);
    ctx.fillStyle = '#c99a45';
    ctx.fillRect(x - 3, 300, 6, 26);
    ctx.fillStyle = '#fff0c4';
    ctx.beginPath();
    ctx.ellipse(x, 296, 7, 11, 0, 0, TAU);
    ctx.fill();
  }
  paintRefractor(ctx, 318, 468);
  paintPlinth(ctx, 962, 520);
  // The two instrument consoles stand a little off the wall.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  for (const x of [26, 1010]) ctx.fillRect(x, 78, 264, 668);
  const shade = ctx.createRadialGradient(w / 2, 560, 150, w / 2, 560, 560);
  shade.addColorStop(0, 'rgba(0,0,0,0.75)');
  shade.addColorStop(0.6, 'rgba(0,0,0,0.35)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 110, w, h - 110);
  return cv;
}

function windowPath(ctx, x, y, g) {
  ctx.beginPath();
  ctx.arc(x, y + 40, 40 + g, Math.PI, TAU);
  ctx.lineTo(x + 40 + g, y + 170 + g);
  ctx.lineTo(x - 40 - g, y + 170 + g);
  ctx.closePath();
}

function paintWindow(ctx, x, y, rng) {
  windowPath(ctx, x, y, 11);
  ctx.fillStyle = '#4a3140';
  ctx.fill();
  windowPath(ctx, x, y, 4);
  ctx.fillStyle = '#b8893a';
  ctx.fill();
  windowPath(ctx, x, y, 0);
  const g = ctx.createLinearGradient(0, y, 0, y + 170);
  g.addColorStop(0, '#0a1240');
  g.addColorStop(1, '#3a2f6e');
  ctx.fillStyle = g;
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = withAlpha('#eef2ff', 0.3 + rng() * 0.6);
    ctx.fillRect(x - 36 + rng() * 72, y + 8 + rng() * 150, 1.4, 1.4);
  }
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(x - 1.5, y, 3, 170);
  for (const dy of [58, 114]) ctx.fillRect(x - 40, y + dy, 80, 3);
}

/** The refractor: a banded brass tube aimed through the left window, on its pier. */
function paintRefractor(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#241408';
  ctx.beginPath();
  ctx.moveTo(x - 10, y);
  ctx.lineTo(x + 10, y);
  ctx.lineTo(x + 28, y + 132);
  ctx.lineTo(x - 28, y + 132);
  ctx.closePath();
  ctx.fill();
  ctx.translate(x, y - 6);
  ctx.rotate(-1.02);
  const tube = ctx.createLinearGradient(0, -17, 0, 17);
  tube.addColorStop(0, '#5e4116');
  tube.addColorStop(0.3, '#ffeeb4');
  tube.addColorStop(0.65, '#b8893a');
  tube.addColorStop(1, '#2a1a06');
  ctx.fillStyle = tube;
  for (const [from, to, r] of [[-86, -60, 8], [-60, 40, 13], [40, 112, 17]]) ctx.fillRect(from, -r, to - from, r * 2);
  ctx.fillStyle = '#2a1a06';
  for (const at of [-60, -22, 40, 106]) ctx.fillRect(at, -18, 6, 36);
  ctx.fillStyle = '#9fd0ff';
  ctx.beginPath();
  ctx.ellipse(112, 0, 4, 15, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintPlinth(ctx, x, y) {
  ctx.fillStyle = '#2a160c';
  ctx.beginPath();
  ctx.moveTo(x - 20, y);
  ctx.lineTo(x + 20, y);
  ctx.lineTo(x + 30, y + 92);
  ctx.lineTo(x - 30, y + 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c99a45';
  for (const [yy, ww] of [[y - 4, 52], [y + 90, 70]]) ctx.fillRect(x - ww / 2, yy, ww, 7);
}

/** The roof slit: it parts from the crown of the dome and shows the sky beyond, ribs riding its edges. */
function drawOpening(ctx, open, time) {
  const half = 90 + 520 * open;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(640 - half * 0.45, -2);
  ctx.lineTo(640 + half * 0.45, -2);
  ctx.lineTo(640 + half, 102);
  ctx.lineTo(640 - half, 102);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 102);
  sky.addColorStop(0, '#070b2e');
  sky.addColorStop(1, '#3a2470');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 102);
  glow(ctx, 380 + Math.sin(time * 0.3) * 30, 40, 220, '#9a5cff', 0.6 * open);
  glow(ctx, 900 - Math.sin(time * 0.24) * 30, 62, 200, '#ff8a4a', 0.42 * open);
  const rng = artRng(23);
  for (let i = 0; i < 150; i++) {
    const x = (rng() * 1280 + time * 3 * (1 + (i % 3))) % 1280;
    const r = 0.7 + rng() * 1.6;
    ctx.fillStyle = withAlpha('#eef2ff', 0.45 + 0.5 * Math.abs(Math.sin(i + time * 1.5)));
    ctx.fillRect(x, rng() * 100, r, r);
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    for (const [width, color] of [[15, '#2a1a08'], [8, '#b8893a'], [2, '#fff0bd']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(640 + side * half * 0.45, -4);
      ctx.lineTo(640 + side * half, 104);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Planets hung on wires from the dome, swaying a little: [x, drop, radius, colour, ringed]. */
const MOBILE = [[52, 40, 11, '#d9784a', 0], [128, 26, 7, '#9fd0ff', 0], [214, 44, 13, '#e6c987', 1], [1066, 46, 12, '#b48cff', 0], [1150, 28, 8, '#7fe0c8', 0], [1230, 42, 11, '#e6c987', 1]];

function drawMobile(ctx, t) {
  for (const [x, drop, r, color, ringed] of MOBILE) {
    const px = x + Math.sin(t * 0.7 + x) * 4;
    ctx.strokeStyle = 'rgba(217,178,94,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, -4);
    ctx.lineTo(px, drop - r);
    ctx.stroke();
    const g = ctx.createRadialGradient(px - r * 0.4, drop - r * 0.45, 1, px, drop, r * 1.1);
    g.addColorStop(0, '#fff6e0');
    g.addColorStop(0.35, color);
    g.addColorStop(1, '#0c0820');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, drop, r, 0, TAU);
    ctx.fill();
    if (ringed) {
      ctx.strokeStyle = '#d9b25e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(px, drop, r * 1.8, r * 0.45, -0.3, 0, TAU);
      ctx.stroke();
    }
  }
}

/** Moving parts: the moons in the windows, the armillary on its plinth, the clockwork by the floor. */
export function drawRoom(ctx, mood) {
  const { time, spin = 0, moons = 0, night = 0, warm = 0, open = 0, still = false } = mood;
  const t = still ? 0 : time * (1 + spin);
  ctx.save();
  // The room dims for an eclipse and warms for a sunrise.
  if (night > 0) {
    ctx.fillStyle = `rgba(3,1,14,${0.6 * night})`;
    ctx.fillRect(0, 0, 1280, 800);
  }
  if (warm > 0) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [x] of WINDOWS) glow(ctx, x, 200, 230, '#ff9a2a', 0.45 * warm);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (open > 0) drawOpening(ctx, open, still ? 0 : time);
  WINDOWS.forEach(([x, y], i) => {
    if (i && !moons) return;
    const r = 13 + 5 * moons;
    const mx = x + (i ? -12 : 12);
    const my = y + 40 - 14 * moons;
    glow(ctx, mx, my, r * 3.4, i ? '#6fe3ff' : '#fff3c9', 0.35 + 0.35 * moons);
    ctx.fillStyle = i ? '#cfeeff' : '#f4e9c6';
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(16,18,60,0.92)';
    ctx.beginPath();
    ctx.arc(mx + (i ? -1 : 1) * r * 0.55, my - r * 0.2, r * 0.86, 0, TAU);
    ctx.fill();
  });
  // Armillary: three tilted rings turning about a brass globe.
  const cx = 962;
  const cy = 464;
  [[46, 0.3, 0.55, 0], [40, 1.35, -0.8, 2.1], [32, -0.9, 1.1, 4.2]].forEach(([r, roll, rate, phase]) => {
    const squash = 0.18 + 0.72 * Math.abs(Math.sin(t * rate * 0.5 + phase));
    for (const [width, color] of [[6, '#241405'], [3.4, '#c99a45'], [1, '#fff0bd']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * squash, roll, 0, TAU);
      ctx.stroke();
    }
  });
  const globe = ctx.createRadialGradient(cx - 5, cy - 6, 1, cx, cy, 15);
  globe.addColorStop(0, '#fff6d8');
  globe.addColorStop(0.5, C.brass);
  globe.addColorStop(1, '#3a2508');
  ctx.fillStyle = globe;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, TAU);
  ctx.fill();
  drawMobile(ctx, t);
  drawGear(ctx, 316, 652, 38, 16, t * 0.35);
  drawGear(ctx, 340, 704, 24, 11, -t * 0.55 + 0.2);
  drawGear(ctx, 964, 660, 34, 15, -t * 0.4);
  drawGear(ctx, 942, 712, 22, 10, t * 0.62);
  ctx.restore();
}
