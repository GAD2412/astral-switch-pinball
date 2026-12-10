// The table's artwork, painted from the same layout data the physics is built from: every rail,
// post and target is drawn where its collision shape is. Static layers (the lacquered star-map
// playfield and the wire ramps) are painted once into offscreen canvases; the moving parts
// (bumpers, flippers, targets, the Astral Switch turret, the Moon Cradle) are drawn each frame.

import { paintEnamels } from './table-enamels.js';
import { CRADLE_SLOTS } from '../table/table-machine.js';
import {
  BUMPERS, DROP_TARGETS, FLIPPER_SPECS, KICKBACK, ORRERY_INSERT, PLUNGER, RAMPS, SIDE_BLOCK, SLINGS, RAMP_HALF_WIDTH, SHOT_INSERTS, STANDUPS, SWITCH,
  TABLE_H, TABLE_W, TOP_LANES, buildTableShapes, channelRails, domePoints, onRing,
} from '../table/table-layout.js';
import { paintApron, paintMoon, paintOrreryBase, paintSky, paintStarChart, paintSun } from './celestial-engravings.js';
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
  paintSky(ctx);
  paintStarChart(ctx);
  paintEnamels(ctx);
  paintSun(ctx);
  paintMoon(ctx);
  // General illumination: warm lamp pools under the slings, the bumper cluster and the lanes.
  for (const [x, y, r, col, a] of [
    [120, 600, 90, '#ffb36b', 0.26], [408, 600, 90, '#ffb36b', 0.26], [266, 215, 110, '#ffd59a', 0.26],
    [272, 86, 90, '#ffe1a0', 0.2], [60, 470, 70, '#54d7c5', 0.2], [468, 470, 70, '#ff8a4a', 0.2],
    [122, 140, 70, '#b48cff', 0.2],
  ]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, withAlpha(col, a));
    g.addColorStop(1, withAlpha(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  paintApron(ctx);
  paintDrain(ctx);
  paintOrreryBase(ctx);
  paintLanes(ctx);
  paintInsertBases(ctx);
  ctx.restore();

  paintWalls(ctx);
  paintSlings(ctx);
  paintPlungerLane(ctx);
  return cv;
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

const TUBE = {
  chrome: [[0, '#454a5a'], [0.22, '#ffffff'], [0.42, '#c7ccda'], [0.7, '#737a8c'], [1, '#2c3040']],
  brass: [[0, '#5e4116'], [0.25, '#ffeeb4'], [0.45, '#d9b25e'], [0.75, '#8a6424'], [1, '#3e2a0c']],
};

/** A rail or guide as a lit cylinder: contact shadow, dark seat, a shaded barrel and a specular line. */
function tube(ctx, w, kind, r) {
  const dx = w.bx - w.ax;
  const dy = w.by - w.ay;
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const mx = (w.ax + w.bx) / 2;
  const my = (w.ay + w.by) / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.translate(2, 3);
  capsule(ctx, w, 'rgba(0,0,0,0.42)', r * 2 + 2);
  ctx.restore();
  capsule(ctx, w, '#06060c', r * 2 + 2.5);
  const g = ctx.createLinearGradient(mx - nx * r, my - ny * r, mx + nx * r, my + ny * r);
  for (const [t, c] of TUBE[kind]) g.addColorStop(t, c);
  capsule(ctx, w, g, r * 2);
  ctx.save();
  ctx.translate(-nx * r * 0.38, -ny * r * 0.38);
  capsule(ctx, w, 'rgba(255,255,255,0.9)', Math.max(0.8, r * 0.28));
  ctx.restore();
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
    if (w.layers !== 1 || w.kind === 'gate' || w.kind === 'standup' || w.kind === 'drop' || w.kind === 'sling' || w.kind === 'meridian') continue;
    switch (w.art) {
      case 'side':
      case 'apron':
        tube(ctx, w, 'brass', w.r);
        break;
      case 'laneWall':
      case 'laneGuide':
        tube(ctx, w, 'chrome', Math.max(2.2, w.r));
        break;
      case 'structure':
        tube(ctx, w, 'brass', w.r);
        break;
      case 'slingBody':
      case 'slingRubber':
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
    SIDE_BLOCK.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    const g = ctx.createLinearGradient(8, 392, 56, 536);
    g.addColorStop(0, '#3a2350');
    g.addColorStop(1, '#140b26');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Enamel inlay and a compass-rose (left) or comet (right) engraving on the plinth.
    ctx.strokeStyle = withAlpha(C.brassHi, 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, 412);
    ctx.lineTo(46, 424);
    ctx.lineTo(46, 492);
    ctx.lineTo(24, 506);
    ctx.stroke();
    for (const [rx, ry] of [[18, 404], [50, 418], [50, 490], [16, 522]]) {
      ctx.fillStyle = C.brassHi;
      ctx.beginPath();
      ctx.arc(rx, ry, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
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
  for (const sl of SLINGS) {
    const [a, b, c] = [sl.a, sl.b, sl.c];
    ctx.save();
    // Shadowed plastic over a lit cavity, then the engraved sun.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.moveTo(a[0] + 4, a[1] + 6);
    ctx.lineTo(b[0] + 4, b[1] + 6);
    ctx.lineTo(c[0] + 4, c[1] + 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.closePath();
    const g = ctx.createLinearGradient(a[0], a[1], c[0], c[1]);
    g.addColorStop(0, '#5a2f6e');
    g.addColorStop(0.6, '#2c1640');
    g.addColorStop(1, '#170b26');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = brassGradient(ctx, a[0], a[1], c[0], c[1]);
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    const mx = (a[0] + b[0] + c[0]) / 3;
    const my = (a[1] + b[1] + c[1]) / 3;
    glow(ctx, mx, my, 26, '#ff9a3c', 0.45);
    ctx.fillStyle = withAlpha(C.solar, 0.85);
    star(ctx, mx, my, 8, 8, 0.45);
    ctx.fill();
    ctx.strokeStyle = withAlpha(C.brassHi, 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx, my, 12, 0, Math.PI * 2);
    ctx.stroke();
    // Chrome corner posts.
    for (const [px, py] of [a, b, c]) {
      ctx.fillStyle = '#0a0a12';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      const pg = ctx.createRadialGradient(px - 1.5, py - 1.5, 0.5, px, py, 5);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(1, '#7c8292');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The sling rubbers, drawn each frame: the kicking band bows out for a moment when it fires. */
export function drawSlingRubbers(ctx, since) {
  for (const sl of SLINGS) {
    const [a, c] = [sl.a, sl.c];
    const t = since(sl.id);
    const kick = t < 0.12 ? Math.sin((t / 0.12) * Math.PI) * 6 : 0;
    let nx = c[1] - a[1];
    let ny = -(c[0] - a[0]);
    const l = Math.hypot(nx, ny);
    nx /= l;
    ny /= l;
    if (nx * (264 - a[0]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const midx = (a[0] + c[0]) / 2 + nx * kick;
    const midy = (a[1] + c[1]) / 2 + ny * kick;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [w, col] of [[7, '#0a0a12'], [5, '#f4efe4'], [1.2, 'rgba(255,255,255,0.9)']]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(midx, midy, c[0], c[1]);
      ctx.stroke();
    }
    if (kick > 0) glow(ctx, midx, midy, 30, C.solar, kick / 6);
    ctx.restore();
  }
}

/**
 * The drain: a recessed black mouth under the flippers with a bevelled brass lip, a row of dim
 * warning chevrons and the outlane gutters; reads as a hole in the playfield, not a gap in the art.
 */
function paintDrain(ctx) {
  ctx.save();
  const cx = 264;
  const top = 722;
  const hole = ctx.createRadialGradient(cx, TABLE_H + 10, 4, cx, TABLE_H + 10, 110);
  hole.addColorStop(0, '#000000');
  hole.addColorStop(0.7, '#05030a');
  hole.addColorStop(1, 'rgba(5,3,10,0)');
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.moveTo(cx - 118, TABLE_H + 10);
  ctx.quadraticCurveTo(cx - 70, top + 20, cx - 20, top + 24);
  ctx.lineTo(cx + 20, top + 24);
  ctx.quadraticCurveTo(cx + 70, top + 20, cx + 118, TABLE_H + 10);
  ctx.closePath();
  ctx.fill();
  // The bevelled brass lip.
  ctx.lineCap = 'round';
  for (const [w, c] of [[6, 'rgba(0,0,0,0.7)'], [3.4, C.brassLo], [1.6, C.brassHi]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(cx - 108, TABLE_H);
    ctx.quadraticCurveTo(cx - 66, top + 24, cx - 18, top + 28);
    ctx.moveTo(cx + 108, TABLE_H);
    ctx.quadraticCurveTo(cx + 66, top + 24, cx + 18, top + 28);
    ctx.stroke();
  }
  // Warning chevrons pointing down into it.
  for (let i = 0; i < 3; i++) {
    const y = 748 + i * 9;
    ctx.strokeStyle = withAlpha('#c05a3c', 0.65 - i * 0.12);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, y - 3);
    ctx.lineTo(cx, y + 3);
    ctx.lineTo(cx + 8, y - 3);
    ctx.stroke();
  }
  ctx.restore();
}

function paintPlungerLane(ctx) {
  ctx.save();
  const g = ctx.createLinearGradient(PLUNGER.laneLeft, 0, PLUNGER.laneRight, 0);
  g.addColorStop(0, '#05070f');
  g.addColorStop(0.5, '#111833');
  g.addColorStop(1, '#05070f');
  ctx.fillStyle = g;
  ctx.fillRect(PLUNGER.laneLeft + 2, 270, PLUNGER.laneRight - PLUNGER.laneLeft - 4, TABLE_H - 270);
  // Ribbed lane floor and rising chevrons: the way the ball goes.
  ctx.strokeStyle = 'rgba(255,230,170,0.09)';
  ctx.lineWidth = 1;
  for (let y = 290; y < TABLE_H - 20; y += 9) {
    ctx.beginPath();
    ctx.moveTo(PLUNGER.laneLeft + 4, y);
    ctx.lineTo(PLUNGER.laneRight - 4, y);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const y = 690 - i * 70;
    ctx.strokeStyle = withAlpha(C.brassHi, 0.55 - i * 0.07);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(PLUNGER.x - 9, y + 5);
    ctx.lineTo(PLUNGER.x, y - 4);
    ctx.lineTo(PLUNGER.x + 9, y + 5);
    ctx.stroke();
  }
  // A brass launch plate at the foot of the lane.
  ctx.fillStyle = '#120a22';
  ctx.strokeStyle = C.brass;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(PLUNGER.laneLeft + 4, 600, PLUNGER.laneRight - PLUNGER.laneLeft - 8, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.brassHi;
  star(ctx, PLUNGER.x, 609, 5, 5, 0.45);
  ctx.fill();
  ctx.restore();
}

/** Points every `step` px along a polyline, with the local direction. */
function along(line, step) {
  const out = [];
  let carry = step / 2;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, ay] = line[i];
    const [bx, by] = line[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    let d = carry;
    while (d < l) {
      out.push({ x: ax + ((bx - ax) * d) / l, y: ay + ((by - ay) * d) / l, dx: (bx - ax) / l, dy: (by - ay) / l });
      d += step;
    }
    carry = d - l;
  }
  return out;
}

const RAMP_LIFT = { x: 7, y: 10 };

/**
 * The raised layer, drawn above floor balls. The Orrery and Telescope ramps are plastic channels
 * on twin steel rails; the Solar, Lunar and Deep routes are three-wire forms. Each stands on brass
 * columns whose feet and shadows fall on the playfield, so the height reads.
 */
export function paintRamps(scale = 1) {
  const cv = makeCanvas(Math.round(TABLE_W * scale), Math.round(TABLE_H * scale));
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const shadow = (line, width) => {
    ctx.save();
    ctx.translate(RAMP_LIFT.x, RAMP_LIFT.y);
    smoothPath(ctx, line);
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  };
  /**
   * Supports: a bolted brass flange on the playfield, a shaded post and a saddle clamp that cradles
   * the rail, so each ramp visibly stands on something.
   */
  const columns = (line, step, skipStart = 0) => {
    for (const p of along(line, step).slice(skipStart)) {
      const fx = p.x + RAMP_LIFT.x;
      const fy = p.y + RAMP_LIFT.y;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(fx + 3, fy + 3, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const fl = ctx.createRadialGradient(fx - 2, fy - 2, 1, fx, fy, 7);
      fl.addColorStop(0, C.brassHi);
      fl.addColorStop(1, C.brassLo);
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 7, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(fx + k * 4.3, fy, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      const g = ctx.createLinearGradient(fx - 3.5, 0, fx + 3.5, 0);
      g.addColorStop(0, '#4d340f');
      g.addColorStop(0.35, '#fff0bb');
      g.addColorStop(0.7, '#b8893a');
      g.addColorStop(1, '#4d340f');
      ctx.strokeStyle = g;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(fx, fy - 1);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.lineCap = 'round';
      // The saddle where the post meets the rail.
      ctx.fillStyle = '#1b1208';
      ctx.beginPath();
      ctx.roundRect(p.x - 6, p.y - 3.5, 12, 7, 2);
      ctx.fill();
      ctx.fillStyle = C.brassHi;
      ctx.beginPath();
      ctx.roundRect(p.x - 5, p.y - 2.5, 10, 5, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(40,24,6,0.8)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const brackets = (line, step, half, color) => {
    for (const p of along(line, step)) {
      const nx = -p.dy;
      const ny = p.dx;
      ctx.strokeStyle = 'rgba(10,10,18,0.9)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(p.x + nx * (half + 3), p.y + ny * (half + 3));
      ctx.lineTo(p.x - nx * (half + 3), p.y - ny * (half + 3));
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      for (const k of [1, -1]) {
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath();
        ctx.arc(p.x + nx * (half + 2) * k, p.y + ny * (half + 2) * k, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  const plasticRamp = (name, line) => {
    const tint = RAMP_TINT[name];
    shadow(line, RAMP_HALF_WIDTH * 2 + 8);
    columns(line, 92, 1);
    // Channel floor: tinted plastic, lighter down the middle where the ball rolls.
    smoothPath(ctx, line);
    ctx.strokeStyle = withAlpha(tint, 0.3);
    ctx.lineWidth = RAMP_HALF_WIDTH * 2 + 4;
    ctx.stroke();
    // Printed decal down the channel: a thin line of the ramp's colour with star marks.
    smoothPath(ctx, line);
    ctx.strokeStyle = withAlpha(tint, 0.55);
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    smoothPath(ctx, line);
    ctx.strokeStyle = withAlpha('#ffffff', 0.07);
    ctx.lineWidth = RAMP_HALF_WIDTH;
    ctx.stroke();
    const { left, right } = channelRails(line, RAMP_HALF_WIDTH);
    for (const rail of [left, right]) {
      for (const [w, col] of [[6, '#090912'], [4, '#9aa1b2'], [2.2, '#e6e9f0'], [0.9, 'rgba(255,255,255,0.95)']]) {
        smoothPath(ctx, rail);
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.stroke();
      }
    }
    brackets(line, 84, RAMP_HALF_WIDTH, '#aeb4c2');
  };
  const wireForm = (name, line) => {
    const tint = RAMP_TINT[name];
    shadow(line, 14);
    columns(line, 120, 0);
    const { left, right } = channelRails(line, 9);
    const mid = channelRails(line, 0.01).left;
    for (const rail of [left, right, mid]) {
      for (const [w, col] of [[4, '#090912'], [2.2, rail === mid ? withAlpha(tint, 0.95) : '#d9dde6'], [0.8, 'rgba(255,255,255,0.9)']]) {
        smoothPath(ctx, rail);
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.stroke();
      }
    }
    // Wire hoops that hold the three wires together.
    for (const p of along(line, 34)) {
      const nx = -p.dy;
      const ny = p.dx;
      ctx.strokeStyle = '#c9ced8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x + nx * 11, p.y + ny * 11);
      ctx.lineTo(p.x - nx * 11, p.y - ny * 11);
      ctx.stroke();
    }
  };
  wireForm('deep', RAMPS.deep.line);
  wireForm('solar', RAMPS.solar.line);
  wireForm('lunar', RAMPS.lunar.line);
  plasticRamp('orrery', RAMPS.orrery.line);
  plasticRamp('telescope', RAMPS.telescope.line);
  // Ramp entrances: a brass lip with a name plate, so the shot's mouth is unmistakable.
  for (const [name, label] of [['orrery', 'ORRERY'], ['telescope', 'TELESCOPE']]) {
    const m = RAMPS[name].mouth;
    const lip = ctx.createLinearGradient(m.x - m.half, 0, m.x + m.half, 0);
    lip.addColorStop(0, C.brassLo);
    lip.addColorStop(0.5, C.brassHi);
    lip.addColorStop(1, C.brassLo);
    ctx.fillStyle = lip;
    ctx.beginPath();
    ctx.roundRect(m.x - m.half - 2, m.y - 8, m.half * 2 + 4, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#120a22';
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(m.x - 33, m.y - 66, 66, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = C.brassHi;
    ctx.font = font(9, '700');
    spacedText(ctx, label, m.x, m.y - 54.5, 1.6);
  }
  // Wire exits: a ring where each route sets the ball down.
  for (const [route, p] of [['solar', RAMPS.solar.exit], ['deep', RAMPS.deep.exit], ['telescope', RAMPS.telescope.exit]]) {
    ctx.strokeStyle = withAlpha(RAMP_TINT[route], 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p[0], p[1], 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  return cv;
}

// ---- moving parts -----------------------------------------------------------------------------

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

/**
 * An Astral Flow insert: a moulded arrow lens in front of a shot, always visible as dark plastic, lit
 * by its guide state. Shape and motion carry the meaning as well as colour: a steady star for done,
 * chasing chevrons for combo and mission, a crescent for a lock, a starburst for a jackpot and a
 * double counter-turning burst for a super jackpot. `primary` adds the halo and the reward plate.
 */
/** The arrow insets in the playfield: a lens of enamel in a brass bezel, not a drawing on top of the glass. */
const INSERT_SCALE = 1.12;
const PRIMARY_SCALE = 1.3;

/** Engraved chevron line (a groove: dark cut with a light lower lip), used on the unlit lens. */
function engravedChevron(ctx, y, w) {
  for (const [dy, c] of [[1, 'rgba(255,236,190,0.22)'], [0, 'rgba(0,0,0,0.7)']]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-w, y + dy + w * 0.55);
    ctx.lineTo(0, y + dy - w * 0.35);
    ctx.lineTo(w, y + dy + w * 0.55);
    ctx.stroke();
  }
}

function brassBezel(ctx, hotRim) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 8;
  ctx.stroke();
  const g = ctx.createLinearGradient(-14, -34, 14, 30);
  g.addColorStop(0, C.brassHi);
  g.addColorStop(0.5, C.brassLo);
  g.addColorStop(1, C.brass);
  ctx.strokeStyle = g;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = hotRim ? 'rgba(255,248,226,0.95)' : 'rgba(255,236,190,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** A round brass medallion at the arrow's tail for the symbol (star, crescent, burst). */
function medallion(ctx, y, r, lit, col) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(1.5, y + 2, r + 3, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(-r, y - r, r, y + r);
  g.addColorStop(0, C.brassHi);
  g.addColorStop(0.5, C.brassLo);
  g.addColorStop(1, C.brass);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, y, r + 3, 0, Math.PI * 2);
  ctx.fill();
  const e = ctx.createRadialGradient(0, y - r * 0.3, 1, 0, y, r);
  e.addColorStop(0, lit ? withAlpha(col, 0.95) : '#2a2c52');
  e.addColorStop(1, lit ? withAlpha(col, 0.55) : '#0d0f26');
  ctx.fillStyle = e;
  ctx.beginPath();
  ctx.arc(0, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGuideInsert(ctx, ins, color, g, primary, time, still = false) {
  const st = g.state;
  if (st === 'off') return;
  const hot = st === 'mission' || st === 'lock' || st === 'jackpot' || st === 'super';
  const lit = hot || st === 'combo' || st === 'done';
  const col = st === 'jackpot' || st === 'super' ? '#ffd65a' : st === 'lock' ? C.lunar : st === 'combo' ? '#fff0cf' : color;
  const pulse = still ? 1 : 0.8 + 0.2 * Math.sin(time * 7);
  const sc = primary ? PRIMARY_SCALE : INSERT_SCALE;
  ctx.save();
  ctx.translate(ins.x, ins.y);
  ctx.rotate(ins.angle + Math.PI / 2);
  ctx.scale(sc, sc);

  // Light bleeding into the playfield around a lit insert; the primary shot is the brightest thing here.
  if (hot || primary) {
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, -2, primary ? 54 : 30, col, (primary ? 0.85 : 0.4) * pulse);
    ctx.globalCompositeOperation = 'source-over';
  }
  // Seat shadow, bezel, then the lens.
  arrowPath(ctx, 1);
  ctx.save();
  ctx.translate(1.5, 2.5);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  ctx.restore();
  arrowPath(ctx, 1);
  ctx.fillStyle = '#0b0d24';
  ctx.fill();
  brassBezel(ctx, primary);
  arrowPath(ctx, 1);
  ctx.save();
  ctx.clip();
  if (lit) {
    const k = st === 'done' ? 0.38 : st === 'combo' ? 0.7 : 1;
    const lens = ctx.createLinearGradient(0, -34, 0, 26);
    lens.addColorStop(0, withAlpha('#ffffff', 0.95 * k * pulse));
    lens.addColorStop(0.25, withAlpha(col, 0.95 * k));
    lens.addColorStop(1, withAlpha(col, 0.45 * k));
    ctx.fillStyle = lens;
    ctx.fillRect(-16, -36, 32, 64);
  } else {
    // Available: enamel in the shot's own colour, dark until the shot matters.
    const lens = ctx.createLinearGradient(0, -34, 0, 26);
    lens.addColorStop(0, withAlpha(color, 0.5));
    lens.addColorStop(1, withAlpha(color, 0.16));
    ctx.fillStyle = lens;
    ctx.fillRect(-16, -36, 32, 64);
  }
  // Chevrons: engraved grooves; when lit they fill with light and sweep toward the mouth.
  for (let k = 0; k < 3; k++) {
    const y = 6 - k * 14;
    if (!(st === 'combo' || hot)) {
      engravedChevron(ctx, y, 8);
      continue;
    }
    const phase = still ? 1 : (((time * (hot ? 3.2 : 4.5) - k / 3) % 1) + 1) % 1;
    const a = still ? (k === 0 ? 1 : 0.8) : 0.3 + 0.7 * (1 - phase);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-8, y + 5);
    ctx.lineTo(0, y - 3);
    ctx.lineTo(8, y + 5);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(hot ? '#fffdf2' : '#ffffff', a);
    ctx.lineWidth = 3.4;
    ctx.stroke();
  }
  ctx.restore();

  // The symbol medallion at the tail: done = star, lock = crescent, jackpot/super = burst.
  if (st === 'done' || st === 'lock' || st === 'jackpot' || st === 'super' || (st === 'mission' && !g.reward)) {
    const y = 20;
    medallion(ctx, y, 8.5, true, st === 'lock' ? '#5a8fc9' : st === 'done' ? '#c98a1a' : st === 'mission' ? col : '#e0900f');
    ctx.save();
    ctx.translate(0, y);
    if (st === 'lock') {
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.arc(2.6, -1.8, 5.2, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
    } else if (st === 'jackpot' || st === 'super') {
      ctx.rotate(still ? 0 : time * 1.6);
      ctx.fillStyle = '#fffbe2';
      star(ctx, 0, 0, st === 'super' ? 9 : 8, 8, 0.4);
      ctx.fill();
      if (st === 'super') {
        ctx.rotate(still ? 0.4 : -2 * time * 1.6 + 0.4);
        ctx.fillStyle = '#ff7aa6';
        star(ctx, 0, 0, 5.5, 8, 0.5);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#fff6d2';
      star(ctx, 0, 0, 6.5, 5, 0.45);
      ctx.fill();
    }
    ctx.restore();
  }
  if (primary && !still) {
    const r = 22 + ((time * 26) % 22);
    ctx.strokeStyle = withAlpha(col, 0.65 * (1 - (r - 22) / 22));
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  if (primary && g.reward) drawRewardPlate(ctx, ins, col, g.reward);
}

function arrowPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, -34 * s);
  ctx.lineTo(13 * s, -14 * s);
  ctx.lineTo(8 * s, -14 * s);
  ctx.lineTo(8 * s, 26 * s);
  ctx.lineTo(-8 * s, 26 * s);
  ctx.lineTo(-8 * s, -14 * s);
  ctx.lineTo(-13 * s, -14 * s);
  ctx.closePath();
}

function chevron(ctx, x, y, w) {
  ctx.beginPath();
  ctx.moveTo(x, y - w * 0.9);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w * 0.55, y + w * 0.25);
  ctx.lineTo(x, y - w * 0.35);
  ctx.lineTo(x - w * 0.55, y + w * 0.25);
  ctx.lineTo(x - w, y);
  ctx.closePath();
  ctx.fill();
}

/** The live award of the primary shot, on a small brass plate beside its insert. */
function drawRewardPlate(ctx, ins, color, reward) {
  const text = reward >= 1e6 ? `${(reward / 1e6).toFixed(reward % 1e6 ? 1 : 0)}M` : `${Math.round(reward / 1000)}K`;
  ctx.save();
  ctx.font = font(11, '700');
  const w = ctx.measureText(text).width + 12;
  const x = Math.min(548 - w / 2, Math.max(12 + w / 2, ins.x));
  const y = ins.y + 36;
  ctx.fillStyle = 'rgba(12,8,4,0.88)';
  ctx.strokeStyle = withAlpha(color, 0.9);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 8, w, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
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

/**
 * The Astral Switch turret, the table's signature: a geared brass drum on the ramp head. Its outer
 * ring turns with the flap; each exit carries an engraved route plate that lights when selected,
 * and the flap itself, a brass scoop in the route's colour, points at the exit the ball will take.
 */
export function drawSwitchTurret(ctx, sw, time) {
  const { x, y, r } = SWITCH;
  const aim = (sw.aim * Math.PI) / 180;
  const col = ROUTE_COLOR[sw.route];
  const fired = sw.sinceFire < 0.25 ? 1 - sw.sinceFire / 0.25 : 0;
  ctx.save();
  // Shadow and geared outer ring (teeth turn with the flap).
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(x + 6, y + 9, r + 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = brassGradient(ctx, x - r, y - r, x + r, y + r);
  ctx.beginPath();
  const teeth = 36;
  for (let i = 0; i < teeth * 2; i++) {
    const a = aim + (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r + 7 : r + 4;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(50,30,6,0.9)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Enamel face.
  const g = ctx.createRadialGradient(x - 10, y - 12, 2, x, y, r);
  g.addColorStop(0, '#3e2c66');
  g.addColorStop(1, '#0c0720');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r + 1, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, x, y, r * 1.6, col, 0.25 + fired * 0.6);
  ctx.strokeStyle = withAlpha(C.brassHi, 0.6);
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.lineTo(x + Math.cos(a) * (r - (i % 2 ? 5 : 8)), y + Math.sin(a) * (r - (i % 2 ? 5 : 8)));
    ctx.stroke();
  }
  // Route plates at each exit: engraved names, lit for the selected route.
  for (const route of SWITCH.order) {
    const a = SWITCH.exits[route];
    const on = route === sw.route;
    const [lx, ly] = onRing(a, r + 16);
    if (on) glow(ctx, lx, ly, 30, ROUTE_COLOR[route], 0.85 + 0.15 * Math.sin(time * 6));
    ctx.fillStyle = on ? ROUTE_COLOR[route] : 'rgba(20,14,34,0.92)';
    ctx.strokeStyle = on ? '#fff3d6' : withAlpha(ROUTE_COLOR[route], 0.7);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(lx, ly, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = on ? '#1a0e04' : ROUTE_COLOR[route];
    ctx.font = font(8, '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(route[0].toUpperCase(), lx, ly + 0.5);
  }
  // The flap: a brass scoop that swings to the exit, its lip in the route colour.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.moveTo(r - 3, 4);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = brassGradient(ctx, -10, -10, r, 10);
  ctx.beginPath();
  ctx.moveTo(r - 2, -3);
  ctx.quadraticCurveTo(r * 0.4, -14, -10, -10);
  ctx.lineTo(-10, 10);
  ctx.quadraticCurveTo(r * 0.4, 14, r - 2, 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(r - 2, -3);
  ctx.lineTo(r - 2, 3);
  ctx.stroke();
  ctx.fillStyle = withAlpha(col, 0.9);
  ctx.beginPath();
  ctx.moveTo(r - 8, 0);
  ctx.lineTo(4, -5);
  ctx.lineTo(4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = brassGradient(ctx, x - 7, y - 7, x + 7, y + 7);
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a06';
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Name plate under the drum: the active route in its colour.
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,22,0.88)';
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 30, y + r + 9, 60, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.font = font(10, '700');
  spacedText(ctx, sw.route.toUpperCase(), x, y + r + 21, 2.4);
  ctx.restore();
}

/** The Moon Cradle: a silver crescent with two lock cups and a latch that closes over a held moon. */
export function drawMoonCradle(ctx, cradle, time) {
  const [cx, cy] = RAMPS.lunar.cradle;
  ctx.save();
  glow(ctx, cx - 12, cy, 40, C.lunar, 0.3 + 0.2 * Math.sin(time * 2.2) + cradle.length * 0.15);
  // Crescent body.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.arc(cx - 8, cy + 10, 28, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.arc(cx - 8, cy + 2, 22, 0.9 * Math.PI, 0.1 * Math.PI, true);
  ctx.fill();
  const g = ctx.createLinearGradient(cx - 40, cy, cx + 20, cy + 30);
  g.addColorStop(0, '#f2f7ff');
  g.addColorStop(0.5, '#9fb4d6');
  g.addColorStop(1, '#4b5a7a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx - 12, cy + 6, 27, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.arc(cx - 12, cy - 1, 21, 0.92 * Math.PI, 0.08 * Math.PI, true);
  ctx.fill();
  ctx.strokeStyle = withAlpha('#ffffff', 0.7);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Lock cups and latches.
  for (let i = 0; i < CRADLE_SLOTS.length; i++) {
    const s = CRADLE_SLOTS[i];
    const full = i < cradle.length;
    ctx.fillStyle = full ? 'rgba(20,30,60,0.8)' : 'rgba(10,14,34,0.85)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = full ? C.lunar : withAlpha(C.lunar, 0.45);
    ctx.lineWidth = full ? 2 : 1;
    ctx.stroke();
    ctx.save();
    ctx.translate(s.x, s.y - 11);
    ctx.rotate(full ? 0 : -0.9);
    ctx.fillStyle = brassGradient(ctx, -6, -2, 6, 2);
    ctx.fillRect(-1, -1.5, 13, 3);
    ctx.restore();
  }
  ctx.fillStyle = withAlpha(C.lunar, 0.95);
  ctx.font = font(8, '700');
  spacedText(ctx, cradle.length ? `MOON CRADLE  ${cradle.length}/2` : 'MOON CRADLE', cx - 12, cy + 44, 1.5);
  ctx.restore();
}

export { BUMPERS, DROP_TARGETS, FLIPPER_SPECS, SHOT_INSERTS, STANDUPS, TOP_LANES, PLUNGER };
