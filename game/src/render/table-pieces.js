// The playfield's moving pieces, drawn each frame from their physical state: the planet bumpers,
// the flippers, the standup targets and the Comet drop targets.

import { C, artRng, brassGradient, glow, makeCanvas, withAlpha } from './palette.js';
import { post, slab } from './solids.js';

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
export function drawPlanetBumper(ctx, b, since, time, blow = null) {
  const pulse = since < 0.18 ? 1 - since / 0.18 : 0;
  const r = b.r * (1 - pulse * 0.12);
  const hitCol = b.planet === 'mars' ? C.ember : b.planet === 'jupiter' ? C.solar : '#fff3c9';
  // The globe floats on a brass pedestal, so it stands well clear of the playfield.
  const bob = Math.sin(time * 1.7 + b.x) * 1.2;
  ctx.save();
  ctx.translate(b.x, b.y);
  contactShadow(ctx, 9, 11, b.r + 20, b.r + 14, 0.7);
  const wall = chrome(ctx, -b.r - 8, b.r + 8);
  post(ctx, 0, 0, b.r + 8, 9, wall, '#14100c');
  // Flutes machined into the housing, and the slotted screws that bolt its flange down.
  ctx.strokeStyle = 'rgba(8,8,14,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 9; i++) {
    const a = (i * Math.PI) / 9;
    const x = Math.cos(a) * (b.r + 8);
    const y = Math.sin(a) * (b.r + 8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 9);
    ctx.stroke();
  }
  ctx.translate(0, -9);
  for (const a of [0.5, 2.64, 4.71]) screw(ctx, Math.cos(a) * (b.r + 6), Math.sin(a) * (b.r + 6), 2.6, a);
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
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, b.r + 5.5, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
  // The pop ring: it rides above the skirt and is yanked down when the coil fires.
  const drop = 6 - pulse * 5;
  for (const [dy, width, color] of [[-drop + 2.5, 3.4, '#4a5060'], [-drop, 2.6, chrome(ctx, -b.r, b.r)]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, dy, b.r + 1, 0, Math.PI);
    ctx.stroke();
  }
  if (pulse > 0) glow(ctx, 0, 0, b.r * 2, hitCol, pulse * 0.6);
  // The spindle and cup that carry it.
  const stem = ctx.createLinearGradient(-6, 0, 6, 0);
  stem.addColorStop(0, '#4d340f');
  stem.addColorStop(0.4, '#fff0bb');
  stem.addColorStop(1, '#4d340f');
  post(ctx, 0, 0, 6, 12, stem, stem);
  // The cradle rocks the globe away from the side it was struck, and settles.
  const rock = blow && blow.age < 0.3 ? Math.sin((blow.age / 0.3) * Math.PI) * (1 - blow.age / 0.3) * (3 + 6 * blow.k) : 0;
  ctx.translate(rock ? -Math.cos(blow.angle) * rock : 0, -13 - bob - (rock ? Math.sin(blow.angle) * rock * 0.5 : 0));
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
  // A sphere: a bright shoulder, a long terminator and brass light bouncing under it.
  const shade = ctx.createRadialGradient(-r * 0.42, -r * 0.46, r * 0.05, -r * 0.1, -r * 0.12, r * 1.25);
  shade.addColorStop(0, 'rgba(255,255,255,0.55)');
  shade.addColorStop(0.35, 'rgba(255,255,255,0)');
  shade.addColorStop(0.72, 'rgba(6,4,22,0.45)');
  shade.addColorStop(1, 'rgba(2,0,12,0.88)');
  ctx.fillStyle = shade;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.strokeStyle = 'rgba(255,196,110,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -1.5, r - 0.5, Math.PI * 0.2, Math.PI * 0.75);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.4, -r * 0.45, r * 0.16, r * 0.1, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
  if (b.planet === 'saturn') saturnRings(ctx, r, true, pulse);
  ctx.restore();
}

/** A shadow that is darkest where the piece meets the playfield and fades out from it. */
function contactShadow(ctx, x, y, rx, ry, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.45, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Turned metal lit from the left: dark edge, hot streak, dark edge. */
function chrome(ctx, x0, x1) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#2c313d');
  g.addColorStop(0.28, '#f4f6fb');
  g.addColorStop(0.5, '#8d94a6');
  g.addColorStop(0.78, '#cfd4df');
  g.addColorStop(1, '#262a34');
  return g;
}

/** A slotted screw head seen from above. */
function screw(ctx, x, y, r, a) {
  ctx.fillStyle = '#e7e9f0';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#23252e';
  ctx.lineWidth = r * 0.42;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
  ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  ctx.stroke();
}

/** The arc the bat has just swept, from its real angular velocity; nothing while it rests. */
function drawSwing(ctx, f, len) {
  if (Math.abs(f.omega) < 4) return;
  const dir = Math.sign(f.tip().x - f.px) || 1;
  const lo = Math.min(f.rest, f.up);
  const hi = Math.max(f.rest, f.up);
  const from = Math.min(hi, Math.max(lo, f.angle - f.omega * 0.045));
  if (Math.abs(f.angle - from) < 0.05) return;
  const at = (a, r) => [f.px + dir * Math.cos(a) * r, f.py + Math.sin(a) * r - 9];
  ctx.save();
  ctx.lineCap = 'round';
  for (const [r, width, alpha] of [[len, 2, 0.6], [len * 0.8, 1.2, 0.35], [len * 0.62, 0.8, 0.2]]) {
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = `rgba(255,240,205,${(alpha * (i + 1)) / 8})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(...at(from + ((f.angle - from) * i) / 8, r));
      ctx.lineTo(...at(from + ((f.angle - from) * (i + 1)) / 8, r));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawFlipper(ctx, f) {
  const tip = f.tip();
  const dx = tip.x - f.px;
  const dy = tip.y - f.py;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const lift = 9;
  drawSwing(ctx, f, len);
  ctx.save();
  ctx.translate(f.px, f.py);
  ctx.rotate(ang);
  // "Up the table" as seen from inside the flipper's own turned frame.
  const ux = -Math.sin(ang);
  const uy = -Math.cos(ang);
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
  ctx.translate(-ux * 11 + Math.cos(ang) * 4, -uy * 11 - Math.sin(ang) * 4);
  body(f.r0 + 6, f.r1 + 5, 'rgba(0,0,0,0.2)');
  body(f.r0 + 2, f.r1 + 2, 'rgba(0,0,0,0.5)');
  ctx.restore();
  // The base plate bolted to the playfield that the shaft turns in.
  ctx.fillStyle = chrome(ctx, -f.r0 - 5, f.r0 + 5);
  ctx.beginPath();
  ctx.arc(0, 0, f.r0 + 5, 0, Math.PI * 2);
  ctx.fill();
  // Rubber and bat, stacked from the playfield up.
  for (let h = 0; h < lift; h += 1.5) {
    ctx.save();
    ctx.translate(ux * h, uy * h);
    body(f.r0 + 1, f.r1 + 1, h < 3 ? '#4a1014' : h < 6 ? '#8a2228' : '#c8b592');
    ctx.restore();
  }
  ctx.translate(ux * lift, uy * lift);
  body(f.r0 + 1, f.r1 + 1, '#a8262c');
  const g = ctx.createLinearGradient(0, -f.r0, 0, f.r0);
  g.addColorStop(0, '#fff8e6');
  g.addColorStop(0.5, C.ivory);
  g.addColorStop(1, '#a8987a');
  body(f.r0 - 1.5, f.r1 - 1.5, g);
  // The moulded plastic's gloss, along the side that faces the dome.
  const side = Math.sign(ux * -Math.sin(ang) + uy * Math.cos(ang)) || 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9, side * (f.r0 - 3.6));
  ctx.lineTo(len - 6, side * (f.r1 - 2.4));
  ctx.stroke();
  ctx.strokeStyle = brassGradient(ctx, 0, -4, 0, 4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(len - 8, 0);
  ctx.stroke();
  // The pivot: a collar, a domed cap and the screw that turns with the bat.
  ctx.fillStyle = '#241606';
  ctx.beginPath();
  ctx.arc(0, 0, f.r0 - 1, 0, Math.PI * 2);
  ctx.fill();
  const cap = ctx.createRadialGradient(-2.5, -3, 0.5, 0, 0, f.r0 - 2);
  cap.addColorStop(0, '#fffbe8');
  cap.addColorStop(0.45, '#e0b75c');
  cap.addColorStop(1, '#5c3f12');
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(0, 0, f.r0 - 2.2, 0, Math.PI * 2);
  ctx.fill();
  screw(ctx, 0, 0, 3.2, 0.6);
  ctx.restore();
}

export function drawStandup(ctx, t, lit, since, color) {
  const [fx, fy] = t.face;
  const hit = since < 0.15 ? 2 : 0;
  const nx = -fy;
  const ny = fx;
  const half = t.len / 2;
  const at = (along, out) => [t.x + nx * along + fx * out, t.y + ny * along + fy * out];
  slab(ctx, [at(-half - 2, -7 - hit), at(half + 2, -7 - hit), at(half + 2, 2 - hit), at(-half - 2, 2 - hit)], 8, '#07070e', '#14141f');
  slab(ctx, [at(-half, -3 - hit), at(half, -3 - hit), at(half, 3 - hit), at(-half, 3 - hit)], 12, withAlpha(color, lit ? 0.7 : 0.22), lit ? color : withAlpha(color, 0.45));
  if (lit) glow(ctx, t.x + fx * 2, t.y + fy * 2 - 8, 18, color, 0.6);
}

export function drawDropTarget(ctx, t, up, since) {
  const half = t.len / 2;
  const box = (x, w, h2) => [[x, t.y - h2], [x + w, t.y - h2], [x + w, t.y + h2], [x, t.y + h2]];
  if (!up) {
    ctx.fillStyle = withAlpha('#000', 0.6);
    ctx.fillRect(t.x - 3, t.y - half, 6, t.len);
    return;
  }
  const x = t.x - 6 + (since < 0.1 ? 2 : 0);
  slab(ctx, box(t.x + 1, 7, half), 3, 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.4)');
  const g = ctx.createLinearGradient(x, 0, x + 8, 0);
  g.addColorStop(0, '#ffb066');
  g.addColorStop(1, '#c24c18');
  slab(ctx, box(x, 8, half), 13, '#6a2208', g);
  // Comet glyph.
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(x + 4, t.y - 13, 2.2, 0, Math.PI * 2);
  ctx.fill();
}
