// The table's artwork, painted from the same layout data the physics is built from: every rail,
// post and target is drawn where its collision shape is. Static layers (the lacquered star-map
// playfield and the wire ramps) are painted once into offscreen canvases; the moving parts
// (bumpers, flippers, targets, the Astral Switch turret, the Moon Cradle) are drawn each frame.

import { CRADLE_SLOTS } from '../table/table-machine.js';
import {
  BUMPERS, DROP_TARGETS, FLIPPER_SPECS, ORRERY_INSERT, PLUNGER, RAMPS, RAMP_HALF_WIDTH, SHOT_INSERTS, STANDUPS, SWITCH,
  TABLE_H, TABLE_W, TOP_LANES, buildTableShapes, channelRails, domePoints, onRing,
} from '../table/table-layout.js';
import { C, ROUTE_COLOR, artRng, brassGradient, font, glow, makeCanvas, smoothPath, spacedText, star, strokePath, withAlpha } from './palette.js';

const RAMP_TINT = { orrery: C.brass, telescope: C.teal, solar: C.solar, lunar: C.lunar, deep: C.deep };

function playfieldClip(ctx) {
  const dome = domePoints(60);
  ctx.beginPath();
  ctx.moveTo(8, TABLE_H + 10);
  for (const [x, y] of dome) ctx.lineTo(x, y);
  ctx.lineTo(552, TABLE_H + 10);
  ctx.closePath();
}

/** The lacquered floor: night-blue star map, celestial grid, gold engravings, lanes and inserts. */
export function paintFloor(scale = 1) {
  const cv = makeCanvas(Math.round(TABLE_W * scale), Math.round(TABLE_H * scale));
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  const rng = artRng(1977);

  // Cabinet wood behind everything (shows in the dome's corners).
  const wood = ctx.createLinearGradient(0, 0, TABLE_W, 0);
  wood.addColorStop(0, '#1b0d06');
  wood.addColorStop(0.5, C.walnut);
  wood.addColorStop(1, '#1b0d06');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);

  ctx.save();
  playfieldClip(ctx);
  ctx.clip();
  const sky = ctx.createRadialGradient(270, 300, 40, 270, 380, 620);
  sky.addColorStop(0, '#1d2a66');
  sky.addColorStop(0.45, '#111a44');
  sky.addColorStop(1, '#05081a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  // Nebulae.
  for (const [x, y, r, col] of [[140, 330, 210, '#5b3aa8'], [420, 250, 190, '#1f6a8a'], [290, 620, 220, '#7a3e6a'], [90, 640, 150, '#24507a']]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, withAlpha(col, 0.32));
    g.addColorStop(1, withAlpha(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Star field.
  for (let i = 0; i < 520; i++) {
    const x = rng() * TABLE_W;
    const y = rng() * TABLE_H;
    const big = rng() < 0.06;
    ctx.fillStyle = withAlpha(big ? '#fff6dc' : '#cfd8ff', 0.25 + rng() * 0.6);
    ctx.beginPath();
    ctx.arc(x, y, big ? 1.4 : 0.6 + rng() * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Celestial sphere: meridians and parallels engraved in gold.
  ctx.strokeStyle = withAlpha(C.brass, 0.16);
  ctx.lineWidth = 1;
  for (let i = 1; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(264, 430, 60 * i, 34 * i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 12;
    ctx.beginPath();
    ctx.ellipse(264, 430, 420 * Math.abs(Math.cos(a)) + 2, 420, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Faint background constellations.
  ctx.strokeStyle = withAlpha('#cfd8ff', 0.18);
  ctx.fillStyle = withAlpha('#ffffff', 0.55);
  for (const shape of [[[110, 500], [150, 470], [196, 486], [222, 452]], [[350, 520], [392, 540], [420, 512], [455, 530]], [[300, 330], [330, 300], [372, 320]]]) {
    strokePath(ctx, shape);
    ctx.stroke();
    for (const [x, y] of shape) {
      star(ctx, x, y, 2.5, 4, 0.35);
      ctx.fill();
    }
  }

  // General illumination: warm lamp pools under the slings, the bumper cluster and the lanes.
  for (const [x, y, r, col, a] of [
    [120, 600, 90, '#ffb36b', 0.32], [408, 600, 90, '#ffb36b', 0.32], [266, 215, 110, '#ffd59a', 0.3],
    [272, 86, 90, '#ffe1a0', 0.22], [60, 470, 70, '#54d7c5', 0.22], [468, 470, 70, '#ff8a4a', 0.22],
    [264, 700, 120, '#ffcf8a', 0.16], [122, 140, 70, '#b48cff', 0.22],
  ]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, withAlpha(col, a));
    g.addColorStop(1, withAlpha(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  paintOrreryInsert(ctx);
  paintZodiacApron(ctx);
  paintLanes(ctx);
  paintInsertBases(ctx);
  ctx.restore();

  paintWalls(ctx);
  paintSlings(ctx);
  paintPlungerLane(ctx);
  return cv;
}

function paintOrreryInsert(ctx) {
  const { x, y, r } = ORRERY_INSERT;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 4, x, y, r + 16);
  g.addColorStop(0, withAlpha('#ffe7a8', 0.28));
  g.addColorStop(0.6, withAlpha('#2a3a86', 0.35));
  g.addColorStop(1, withAlpha('#0a1030', 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r + 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha(C.brass, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  // Degree ticks.
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36;
    const l = i % 6 === 0 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8));
    ctx.lineTo(x + Math.cos(a) * (r + 8 - l), y + Math.sin(a) * (r + 8 - l));
    ctx.stroke();
  }
  // Orbit rings (the planets ride them in the dynamic layer).
  ctx.strokeStyle = withAlpha(C.brassHi, 0.28);
  for (const rr of [18, 32, 47, 62]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rr, rr * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintZodiacApron(ctx) {
  // Brass lettering above the flippers: the game's name, engraved.
  ctx.save();
  ctx.fillStyle = withAlpha(C.brassHi, 0.55);
  ctx.font = font(11, '600');
  spacedText(ctx, 'THE LAST OBSERVATORY', 264, 640, 3);
  ctx.restore();
}

function paintLanes(ctx) {
  // Top planet lanes.
  for (const lane of TOP_LANES) {
    ctx.fillStyle = withAlpha('#05081a', 0.6);
    ctx.beginPath();
    ctx.ellipse(lane.x, lane.y + 6, 13, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Inlane arrows.
  ctx.fillStyle = withAlpha(C.brass, 0.35);
  for (const [x, flip] of [[62, 1], [466, -1]]) {
    ctx.save();
    ctx.translate(x, 590);
    ctx.scale(flip, 1);
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function paintInsertBases(ctx) {
  for (const ins of Object.values(SHOT_INSERTS)) {
    ctx.save();
    ctx.translate(ins.x, ins.y);
    ctx.rotate(ins.angle + Math.PI / 2);
    ctx.fillStyle = withAlpha('#000010', 0.5);
    star(ctx, 0, 0, 12, 4, 0.4);
    ctx.fill();
    ctx.strokeStyle = withAlpha(C.brass, 0.55);
    ctx.lineWidth = 1;
    ctx.stroke();
    // Arrow toward the shot.
    ctx.fillStyle = withAlpha('#000010', 0.55);
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(8, -18);
    ctx.lineTo(-8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function capsule(ctx, w, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w.ax, w.ay);
  ctx.lineTo(w.bx, w.by);
  ctx.stroke();
}

function paintWalls(ctx) {
  const shapes = buildTableShapes();
  // Dome rim: thick brass band.
  const dome = domePoints(60);
  ctx.save();
  ctx.lineJoin = 'round';
  strokePath(ctx, dome);
  ctx.strokeStyle = '#1a0f06';
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = brassGradient(ctx, 0, 0, 0, 260);
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = withAlpha(C.brassHi, 0.8);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  for (const w of shapes.walls) {
    if (w.layers !== 1 || w.kind === 'gate' || w.kind === 'standup' || w.kind === 'drop' || w.kind === 'sling') continue;
    switch (w.art) {
      case 'side':
      case 'apron':
        capsule(ctx, w, '#1a0f06', w.r * 2 + 6);
        capsule(ctx, w, brassGradient(ctx, w.ax - 6, 0, w.ax + 6, 0), w.r * 2);
        break;
      case 'laneWall':
      case 'laneGuide':
        capsule(ctx, w, '#0a0a12', w.r * 2 + 3);
        capsule(ctx, w, '#c9ced8', w.r * 2 - 1);
        capsule(ctx, w, withAlpha('#ffffff', 0.85), 1.2);
        break;
      case 'structure':
        capsule(ctx, w, '#1a0f06', w.r * 2 + 4);
        capsule(ctx, w, C.brass, w.r * 2);
        break;
      case 'slingBody':
        break;
      case 'rampFlank':
        capsule(ctx, w, withAlpha('#c9ced8', 0.9), w.r * 2);
        break;
      default:
        if (w.art !== 'dome' && w.art !== 'plungerTip') capsule(ctx, w, C.brass, w.r * 2);
    }
  }
  // Side structure fills: the Compass and Comet bank plinths.
  for (const flip of [1, -1]) {
    ctx.save();
    if (flip < 0) {
      ctx.translate(528, 0);
      ctx.scale(-1, 1);
    }
    ctx.beginPath();
    ctx.moveTo(8, 392);
    ctx.lineTo(56, 412);
    ctx.lineTo(56, 500);
    ctx.lineTo(26, 522);
    ctx.lineTo(8, 522);
    ctx.closePath();
    const g = ctx.createLinearGradient(8, 392, 56, 522);
    g.addColorStop(0, '#2b1a3f');
    g.addColorStop(1, '#120a22');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  // Posts.
  for (const c of shapes.circles) {
    if (c.kind !== 'post') continue;
    ctx.fillStyle = '#0a0a12';
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r + 2, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(c.x - 1.5, c.y - 1.5, 0.5, c.x, c.y, c.r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#8a8f9c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintSlings(ctx) {
  for (const flip of [1, -1]) {
    ctx.save();
    if (flip < 0) {
      ctx.translate(528, 0);
      ctx.scale(-1, 1);
    }
    ctx.beginPath();
    ctx.moveTo(88, 540);
    ctx.lineTo(88, 612);
    ctx.lineTo(150, 644);
    ctx.closePath();
    const g = ctx.createLinearGradient(88, 540, 150, 644);
    g.addColorStop(0, '#3a2350');
    g.addColorStop(1, '#1a0f2a');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // A small sun engraved on each plinth.
    ctx.fillStyle = withAlpha(C.solar, 0.7);
    star(ctx, 104, 600, 7, 8, 0.5);
    ctx.fill();
    ctx.restore();
  }
}

function paintPlungerLane(ctx) {
  ctx.save();
  const g = ctx.createLinearGradient(PLUNGER.laneLeft, 0, PLUNGER.laneRight, 0);
  g.addColorStop(0, '#05070f');
  g.addColorStop(0.5, '#111833');
  g.addColorStop(1, '#05070f');
  ctx.fillStyle = g;
  ctx.fillRect(PLUNGER.laneLeft + 2, 270, PLUNGER.laneRight - PLUNGER.laneLeft - 4, TABLE_H - 270);
  ctx.fillStyle = withAlpha(C.brassHi, 0.5);
  ctx.font = font(9);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(PLUNGER.x, 700 - i * 60, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The raised layer: translucent ramp floors and their wire rails, drawn above floor balls. */
export function paintRamps(scale = 1) {
  const cv = makeCanvas(Math.round(TABLE_W * scale), Math.round(TABLE_H * scale));
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const draw = (name, line, plastic) => {
    const tint = RAMP_TINT[name];
    // Shadow on the playfield.
    ctx.save();
    ctx.translate(6, 8);
    smoothPath(ctx, line);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = RAMP_HALF_WIDTH * 2 + 6;
    ctx.stroke();
    ctx.restore();
    if (plastic) {
      smoothPath(ctx, line);
      ctx.strokeStyle = withAlpha(tint, 0.2);
      ctx.lineWidth = RAMP_HALF_WIDTH * 2 + 4;
      ctx.stroke();
    }
    const { left, right } = channelRails(line, RAMP_HALF_WIDTH);
    for (const rail of [left, right]) {
      smoothPath(ctx, rail);
      ctx.strokeStyle = '#0b0b14';
      ctx.lineWidth = 5;
      ctx.stroke();
      smoothPath(ctx, rail);
      ctx.strokeStyle = plastic ? withAlpha(tint, 0.95) : '#d9dde6';
      ctx.lineWidth = 3;
      ctx.stroke();
      smoothPath(ctx, rail);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Cross ties every so often.
    ctx.strokeStyle = withAlpha('#d9dde6', 0.55);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < left.length; i++) {
      ctx.beginPath();
      ctx.moveTo(left[i][0], left[i][1]);
      ctx.lineTo(right[i][0], right[i][1]);
      ctx.stroke();
    }
  };
  draw('orrery', RAMPS.orrery.line, true);
  draw('telescope', RAMPS.telescope.line, true);
  draw('solar', RAMPS.solar.line, false);
  draw('lunar', RAMPS.lunar.line, false);
  draw('deep', RAMPS.deep.line, false);
  // Ramp mouth signs.
  for (const [name, label] of [['orrery', 'ORRERY'], ['telescope', 'TELESCOPE']]) {
    const m = RAMPS[name].mouth;
    ctx.fillStyle = '#120a22';
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(m.x - 30, m.y - 64, 60, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = C.brassHi;
    ctx.font = font(9, '700');
    spacedText(ctx, label, m.x, m.y - 53, 1.5);
  }
  return cv;
}

// ---- moving parts -----------------------------------------------------------------------------

export function drawPlanetBumper(ctx, b, since, time) {
  const pulse = since < 0.18 ? 1 - since / 0.18 : 0;
  const r = b.r * (1 - pulse * 0.12);
  ctx.save();
  ctx.translate(b.x, b.y);
  // Skirt ring.
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath();
  ctx.arc(2, 3, b.r + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = brassGradient(ctx, -b.r, -b.r, b.r, b.r);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, b.r + 3, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + time * 0.6;
    ctx.fillStyle = withAlpha('#ffe7a8', 0.55 + 0.45 * Math.max(pulse, Math.sin(time * 4 + i) * 0.5 + 0.5));
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (b.r + 3), Math.sin(a) * (b.r + 3), 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pulse > 0) glow(ctx, 0, 0, b.r * 2.6, b.planet === 'mars' ? C.ember : b.planet === 'jupiter' ? C.solar : C.parchment, pulse);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  if (b.planet === 'mars') {
    const g = ctx.createRadialGradient(-r * 0.4, -r * 0.4, 1, 0, 0, r);
    g.addColorStop(0, '#ffb08a');
    g.addColorStop(0.5, '#c4472a');
    g.addColorStop(1, '#4a120a');
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(70,15,8,0.45)';
    for (const [cx, cy, cr] of [[-6, 4, 4], [7, -5, 3], [3, 9, 2.5], [-9, -7, 2]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.planet === 'jupiter') {
    const g = ctx.createLinearGradient(0, -r, 0, r);
    const bands = ['#f3dcb2', '#c98d58', '#efd2a1', '#a86a3c', '#f6e2bd', '#b9794a', '#e7c79a'];
    bands.forEach((c, i) => g.addColorStop(i / (bands.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(160,60,30,0.75)';
    ctx.beginPath();
    ctx.ellipse(r * 0.3 + Math.sin(time * 0.4) * 2, r * 0.3, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    const shade = ctx.createRadialGradient(-r * 0.4, -r * 0.4, 1, 0, 0, r * 1.1);
    shade.addColorStop(0, 'rgba(255,255,255,0.25)');
    shade.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = shade;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  } else {
    const g = ctx.createRadialGradient(-r * 0.4, -r * 0.4, 1, 0, 0, r);
    g.addColorStop(0, '#fff1c9');
    g.addColorStop(0.55, '#d6b46e');
    g.addColorStop(1, '#5a4218');
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  }
  ctx.restore();
  if (b.planet === 'saturn') {
    // Saturn's ring passes in front of the planet.
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(-0.35);
    ctx.strokeStyle = withAlpha('#f3dfae', 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.r + 11, 6, 0, 0, Math.PI);
    ctx.stroke();
    ctx.strokeStyle = withAlpha('#b08c4a', 0.8);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.r + 15, 8, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }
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

/** A shot insert: dark when unlit, glowing (and optionally blinking) when lit. */
export function drawInsert(ctx, ins, color, state, time) {
  if (!state) return;
  const blink = state === 'blink' ? (Math.sin(time * 10) > 0 ? 1 : 0.25) : 1;
  ctx.save();
  ctx.translate(ins.x, ins.y);
  ctx.rotate(ins.angle + Math.PI / 2);
  glow(ctx, 0, -6, 34, color, 0.55 * blink);
  ctx.fillStyle = withAlpha(color, 0.95 * blink);
  star(ctx, 0, 0, 11, 4, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -29);
  ctx.lineTo(7, -19);
  ctx.lineTo(-7, -19);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawTopLane(ctx, lane, lit, time) {
  ctx.save();
  ctx.font = font(15, '700');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lit) glow(ctx, lane.x, lane.y + 6, 20, C.solar, 0.8);
  ctx.fillStyle = lit ? '#fff3d6' : withAlpha(C.brass, 0.6 + 0.1 * Math.sin(time * 2));
  ctx.fillText(lane.glyph, lane.x, lane.y + 6);
  ctx.restore();
}

/** The Astral Switch turret: a brass orrery dial whose pointer swings to the route. */
export function drawSwitchTurret(ctx, sw, time) {
  const { x, y, r } = SWITCH;
  const aim = (sw.aim * Math.PI) / 180;
  ctx.save();
  // Route lamps at each exit.
  for (const route of SWITCH.order) {
    const a = SWITCH.exits[route];
    const [lx, ly] = onRing(a, r + 2);
    const on = route === sw.route;
    if (on) glow(ctx, lx, ly, 26, ROUTE_COLOR[route], 0.85 + 0.15 * Math.sin(time * 6));
    ctx.fillStyle = on ? ROUTE_COLOR[route] : withAlpha(ROUTE_COLOR[route], 0.25);
    ctx.beginPath();
    ctx.arc(lx, ly, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Housing.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.arc(x + 5, y + 7, r, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - 8, y - 10, 2, x, y, r);
  g.addColorStop(0, '#3a2a5a');
  g.addColorStop(1, '#0e0820');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = brassGradient(ctx, x - r, y - r, x + r, y + r);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Zodiac ticks.
  ctx.strokeStyle = withAlpha(C.brassHi, 0.6);
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6));
    ctx.lineTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10));
    ctx.stroke();
  }
  // Pointer (the cup and kicker).
  const col = ROUTE_COLOR[sw.route];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(r - 8, 0);
  ctx.lineTo(-6, -8);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = brassGradient(ctx, x - 6, y - 6, x + 6, y + 6);
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Name plate.
  ctx.save();
  ctx.fillStyle = withAlpha(col, 0.95);
  ctx.font = font(9, '700');
  spacedText(ctx, sw.route.toUpperCase(), x, y + r + 16, 2);
  ctx.restore();
}

export function drawMoonCradle(ctx, cradle, time) {
  const [cx, cy] = RAMPS.lunar.cradle;
  ctx.save();
  glow(ctx, cx - 10, cy, 34, C.lunar, 0.35 + 0.25 * Math.sin(time * 2.2));
  ctx.strokeStyle = '#e8f4ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx - 12, cy + 4, 22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = withAlpha(C.lunar, 0.9);
  ctx.font = font(8, '700');
  spacedText(ctx, 'MOON CRADLE', cx - 12, cy + 38, 1.5);
  ctx.restore();
  for (let i = 0; i < CRADLE_SLOTS.length; i++) {
    const s = CRADLE_SLOTS[i];
    if (i >= cradle.length) {
      ctx.strokeStyle = withAlpha(C.lunar, 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

/** The orrery insert's planets, turning slowly; faster while an event runs. */
export function drawOrreryPlanets(ctx, time, speed, colors) {
  const { x, y } = ORRERY_INSERT;
  const rings = [18, 32, 47, 62];
  ctx.save();
  glow(ctx, x, y, 22, C.solar, 0.9);
  ctx.fillStyle = '#ffe7a8';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  rings.forEach((rr, i) => {
    const a = time * speed * (1.4 / (i + 1)) + i * 1.7;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr * 0.62;
    ctx.fillStyle = colors[i];
    glow(ctx, px, py, 9, colors[i], 0.6);
    ctx.beginPath();
    ctx.arc(px, py, 3.2 + i * 0.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

export { BUMPERS, DROP_TARGETS, FLIPPER_SPECS, SHOT_INSERTS, STANDUPS, TOP_LANES, PLUNGER };
