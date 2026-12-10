// The playfield's moving pieces, drawn each frame from their physical state: the planet bumpers,
// the flippers, the standup targets and the Comet drop targets.

import { C, artRng, brassGradient, glow, makeCanvas, withAlpha } from './palette.js';

const planetTextures = new Map();

/** Each planet's face, painted once: Mars's craters and maria, Jupiter's belts and storm, Saturn's bands. */
function planetTexture(planet) {
  if (planetTextures.has(planet)) return planetTextures.get(planet);
  const S = 64;
  const cv = makeCanvas(S, S);
  const ctx = cv.getContext('2d');
  const rng = artRng(planet.length * 977);
  if (planet === 'mars') {
    ctx.fillStyle = '#b8462a';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(120,30,14,0.35)' : 'rgba(230,140,90,0.28)';
      ctx.beginPath();
      ctx.ellipse(rng() * S, rng() * S, 3 + rng() * 10, 2 + rng() * 5, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 16; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const r = 1.5 + rng() * 4;
      ctx.fillStyle = 'rgba(70,16,8,0.55)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,150,0.45)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(x - 0.4, y - 0.4, r, Math.PI, Math.PI * 1.8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,230,0.7)';
    ctx.beginPath();
    ctx.ellipse(S / 2, 3, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet === 'jupiter') {
    const bands = ['#f1dcb4', '#c4875a', '#efd3a4', '#9e6036', '#f4e2c0', '#b5764a', '#e9cb9c', '#8f5a34', '#f0d9b0'];
    const h = S / bands.length;
    bands.forEach((c, k) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, k * h);
      for (let x = 0; x <= S; x += 4) ctx.lineTo(x, k * h + Math.sin(x * 0.3 + k) * 1.6);
      ctx.lineTo(S, (k + 1) * h + 2);
      ctx.lineTo(0, (k + 1) * h + 2);
      ctx.closePath();
      ctx.fill();
    });
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(255,246,226,0.35)' : 'rgba(110,60,30,0.3)';
      ctx.lineWidth = 0.8;
      const y = rng() * S;
      ctx.beginPath();
      ctx.moveTo(rng() * S, y);
      ctx.bezierCurveTo(rng() * S, y + 2, rng() * S, y - 2, rng() * S, y + 1);
      ctx.stroke();
    }
    // The great storm: an original swirl in rust and cream.
    ctx.fillStyle = '#b04a2a';
    ctx.beginPath();
    ctx.ellipse(40, 40, 9, 5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,190,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(40, 40, 6, 3, 0.1, 0.3, Math.PI * 1.7);
    ctx.stroke();
  } else {
    const bands = ['#f6e6bd', '#d9bc7c', '#efd9a4', '#c4a160', '#f3e1b6', '#b89252'];
    const h = S / bands.length;
    bands.forEach((c, k) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, k * h, S, h + 1);
    });
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(255,250,235,0.18)';
      ctx.fillRect(0, rng() * S, S, 0.8);
    }
  }
  planetTextures.set(planet, cv);
  return cv;
}

function saturnRings(ctx, r, front, glowA) {
  ctx.save();
  ctx.rotate(-0.32);
  const start = front ? 0 : Math.PI;
  for (const [rx, ry, w, col] of [[r + 15, 7.5, 2, '#b08c4a'], [r + 11, 5.8, 3.2, '#f3dfae'], [r + 7, 4.2, 1.4, '#d9c08a']]) {
    ctx.strokeStyle = withAlpha(col, 0.95);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, start, start + Math.PI);
    ctx.stroke();
  }
  if (glowA > 0) {
    ctx.strokeStyle = withAlpha('#fff3c9', glowA);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 19 + (1 - glowA) * 14, 9 + (1 - glowA) * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A planet bumper: a brass skirt with bolts on a dark rubber base, the planet as its cap. A hit
 * squashes the cap, lights the skirt and (for Saturn) sends a ring of light out along its orbit.
 */
export function drawPlanetBumper(ctx, b, since, time) {
  const pulse = since < 0.18 ? 1 - since / 0.18 : 0;
  const r = b.r * (1 - pulse * 0.12);
  const hitCol = b.planet === 'mars' ? C.ember : b.planet === 'jupiter' ? C.solar : '#fff3c9';
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(4, 6, b.r + 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0b12';
  ctx.beginPath();
  ctx.arc(0, 0, b.r + 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = brassGradient(ctx, -b.r, -b.r, b.r, b.r);
  ctx.beginPath();
  ctx.arc(0, 0, b.r + 4, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    ctx.fillStyle = pulse > 0 ? withAlpha(hitCol, 0.6 + 0.4 * pulse) : '#3a2a10';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (b.r + 4), Math.sin(a) * (b.r + 4), 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pulse > 0) glow(ctx, 0, 0, b.r * 2.8, hitCol, pulse);
  if (b.planet === 'saturn') {
    // Support struts from the skirt to the rings.
    ctx.strokeStyle = C.brassLo;
    ctx.lineWidth = 2;
    for (const k of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(k * (b.r + 2), 4);
      ctx.lineTo(k * (b.r + 12), -2 * k);
      ctx.stroke();
    }
    saturnRings(ctx, r, false, 0);
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  const spin = b.planet === 'jupiter' ? (time * 4) % 64 : 0;
  const tex = planetTexture(b.planet);
  ctx.drawImage(tex, -r - spin, -r, r * 2, r * 2);
  if (spin) ctx.drawImage(tex, r - spin, -r, r * 2, r * 2);
  const shade = ctx.createRadialGradient(-r * 0.45, -r * 0.45, r * 0.1, 0, 0, r * 1.05);
  shade.addColorStop(0, 'rgba(255,255,255,0.35)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,0,10,0.7)');
  ctx.fillStyle = shade;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
  if (b.planet === 'saturn') saturnRings(ctx, r, true, pulse);
  ctx.restore();
}

export function drawFlipper(ctx, f) {
  const tip = f.tip();
  const dx = tip.x - f.px;
  const dy = tip.y - f.py;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(f.px, f.py);
  ctx.rotate(ang);
  const body = (r0, r1, fill) => {
    const a = Math.asin((r0 - r1) / len);
    ctx.beginPath();
    ctx.arc(0, 0, r0, Math.PI / 2 + a, (3 * Math.PI) / 2 - a);
    ctx.arc(len, 0, r1, -Math.PI / 2 - a, Math.PI / 2 + a);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  ctx.save();
  ctx.translate(4, 6);
  body(f.r0 + 1, f.r1 + 1, 'rgba(0,0,0,0.4)');
  ctx.restore();
  body(f.r0 + 1, f.r1 + 1, '#7a1d22');
  const g = ctx.createLinearGradient(0, -f.r0, 0, f.r0);
  g.addColorStop(0, '#fff8e6');
  g.addColorStop(0.5, C.ivory);
  g.addColorStop(1, '#a8987a');
  body(f.r0 - 1.5, f.r1 - 1.5, g);
  ctx.strokeStyle = brassGradient(ctx, 0, -4, 0, 4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(len - 8, 0);
  ctx.stroke();
  ctx.fillStyle = brassGradient(ctx, -5, -5, 5, 5);
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStandup(ctx, t, lit, since, color) {
  const [fx, fy] = t.face;
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.rotate(Math.atan2(fy, fx));
  const hit = since < 0.15 ? 2 : 0;
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(-7 - hit, -t.len / 2 - 2, 9, t.len + 4);
  ctx.fillStyle = lit ? color : withAlpha(color, 0.35);
  ctx.fillRect(-3 - hit, -t.len / 2, 6, t.len);
  if (lit) glow(ctx, 2, 0, 16, color, 0.6);
  ctx.restore();
}

export function drawDropTarget(ctx, t, up, since) {
  ctx.save();
  ctx.translate(t.x, t.y);
  if (!up) {
    ctx.fillStyle = withAlpha('#000', 0.55);
    ctx.fillRect(-3, -t.len / 2, 6, t.len);
    ctx.restore();
    return;
  }
  const g = ctx.createLinearGradient(-6, 0, 4, 0);
  g.addColorStop(0, '#ff9a4a');
  g.addColorStop(1, '#9c3a12');
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(-4, -t.len / 2 - 2, 10, t.len + 4);
  ctx.fillStyle = g;
  ctx.fillRect(-6 + (since < 0.1 ? 2 : 0), -t.len / 2, 8, t.len);
  // Comet glyph.
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(-2, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
