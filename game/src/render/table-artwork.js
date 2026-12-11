// The table's artwork, painted from the same layout data the physics is built from: every rail,
// post and target is drawn where its collision shape is. Static layers (the lacquered star-map
// playfield and the wire ramps) are painted once into offscreen canvases; the moving parts
// (bumpers, flippers, targets, the Astral Switch turret, the Moon Cradle) are drawn each frame.

import { PLUNGER, SIDE_BLOCK, SLINGS, SHOT_INSERTS, TABLE_H, TABLE_W, TOP_LANES, buildTableShapes, domePoints, RAMPS, RAMP_HALF_WIDTH } from '../table/table-layout.js';
import { paintApron, paintMoon, paintOrreryBase, paintSky, paintStarChart, paintSun } from './celestial-engravings.js';
import { paintEnamels } from './table-enamels.js';
import { C, artRng, brassGradient, glow, makeCanvas, star, strokePath, withAlpha } from './palette.js';
import { face, post, slab } from './solids.js';

/** How tall the rails, posts and plastics stand, in table px. */
const RAIL_H = 9;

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
  // The steel flap at each ramp's mouth, riveted to the playfield: the ball climbs it onto the ramp.
  for (const name of ['orrery', 'telescope']) {
    const [[x0, y0], [x1, y1]] = RAMPS[name].line;
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(Math.atan2(x1 - x0, y0 - y1));
    const lip = [[-RAMP_HALF_WIDTH - 3, 22], [-RAMP_HALF_WIDTH, -2], [RAMP_HALF_WIDTH, -2], [RAMP_HALF_WIDTH + 3, 22]];
    const trace = (dy) => {
      ctx.beginPath();
      lip.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)));
      ctx.closePath();
    };
    trace(5);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fill();
    trace(0);
    const steel = ctx.createLinearGradient(0, 22, 0, -2);
    steel.addColorStop(0, '#4a5060');
    steel.addColorStop(0.55, '#e9ecf3');
    steel.addColorStop(1, '#7d8497');
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.strokeStyle = '#1b1d26';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#20222c';
    for (const x of [-RAMP_HALF_WIDTH + 4, RAMP_HALF_WIDTH - 4]) {
      ctx.beginPath();
      ctx.arc(x, 15, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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
  ctx.translate(6, 7);
  capsule(ctx, w, 'rgba(0,0,0,0.4)', r * 2 + 3);
  ctx.restore();
  // The rail's upright side, then its lit top.
  capsule(ctx, w, '#06060c', r * 2 + 2);
  face(ctx, w.ax, w.ay, w.bx, w.by, RAIL_H, kind === 'brass' ? '#4d340f' : '#3b4152');
  w = { ax: w.ax, ay: w.ay - RAIL_H, bx: w.bx, by: w.by - RAIL_H };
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
  for (let i = 0; i + 1 < dome.length; i++) face(ctx, ...dome[i], ...dome[i + 1], RAIL_H + 4, '#5a3d14');
  ctx.translate(0, -(RAIL_H + 4));
  strokePath(ctx, dome);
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
    const g = ctx.createLinearGradient(8, 392, 56, 536);
    g.addColorStop(0, '#5a3a78');
    g.addColorStop(1, '#241240');
    slab(ctx, SIDE_BLOCK, 12, '#12081f', g);
    ctx.translate(0, -12);
    ctx.beginPath();
    SIDE_BLOCK.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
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
    post(ctx, c.x + 5, c.y + 6, c.r + 2, 0, 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.4)');
    const g = ctx.createRadialGradient(c.x - 1.5, c.y - RAIL_H - 2, 0.5, c.x, c.y - RAIL_H, c.r + 1);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#8a8f9c');
    post(ctx, c.x, c.y, c.r + 1, RAIL_H, '#3b4152', g);
  }
}

const SLING_H = 13;

function paintSlings(ctx) {
  for (const sl of SLINGS) {
    const [a, b, c] = [sl.a, sl.b, sl.c];
    ctx.save();
    // A plastic standing on three posts over a lit cavity, then the engraved sun.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.moveTo(a[0] + 9, a[1] + 11);
    ctx.lineTo(b[0] + 9, b[1] + 11);
    ctx.lineTo(c[0] + 9, c[1] + 11);
    ctx.closePath();
    ctx.fill();
    const g = ctx.createLinearGradient(a[0], a[1], c[0], c[1]);
    g.addColorStop(0, '#8a4aa8');
    g.addColorStop(0.6, '#462264');
    g.addColorStop(1, '#241238');
    slab(ctx, [a, b, c], SLING_H, 'rgba(26,12,40,0.92)', g);
    ctx.translate(0, -SLING_H);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.closePath();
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
    // Chrome corner pillars standing proud of the plastic, each capped and screwed down.
    for (const [px, py] of [a, b, c]) {
      post(ctx, px, py, 6, 3, '#0a0a12', '#15151f');
      const side = ctx.createLinearGradient(px - 5, 0, px + 5, 0);
      side.addColorStop(0, '#333846');
      side.addColorStop(0.35, '#f4f6fb');
      side.addColorStop(1, '#3a3f4e');
      const dome = ctx.createRadialGradient(px - 1.6, py - 10, 0.4, px, py - 8, 5.5);
      dome.addColorStop(0, '#ffffff');
      dome.addColorStop(1, '#757c8e');
      post(ctx, px, py - 1, 4.6, 8, side, dome);
      ctx.strokeStyle = '#2a2d38';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px - 2, py - 7.5);
      ctx.lineTo(px + 2, py - 10.5);
      ctx.stroke();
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
    ctx.translate(0, -7);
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
