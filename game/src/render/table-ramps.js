// The raised layer: plastic ramp channels and three-wire forms on brass columns, painted once
// from the same centre lines the physics rails are built from.

import { RAMPS, RAMP_HALF_WIDTH, TABLE_H, TABLE_W, channelRails } from '../table/table-layout.js';
import { C, font, makeCanvas, smoothPath, spacedText, withAlpha } from './palette.js';
import { face } from './solids.js';

const RAMP_TINT = { orrery: C.brass, telescope: C.teal, solar: C.solar, lunar: C.lunar, deep: C.deep };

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

const RAMP_LIFT = { x: 14, y: 22 };
/** Height of a channel ramp's clear side walls. */
const WALL_H = 13;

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
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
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
    // Clear tinted walls standing on both edges, lit along their lips.
    for (const rail of [left, right]) {
      for (let i = 0; i + 1 < rail.length; i++) face(ctx, ...rail[i], ...rail[i + 1], WALL_H, withAlpha(tint, 0.13));
      ctx.save();
      ctx.translate(0, -WALL_H);
      smoothPath(ctx, rail);
      ctx.strokeStyle = withAlpha(tint, 0.75);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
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
