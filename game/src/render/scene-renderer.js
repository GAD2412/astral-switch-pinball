// Composes one frame: night-sky backdrop, the two instruments, the cabinet, and the table in
// draw order: floor, lights, floor balls, flippers, ramps, ramp balls, turret, effects, callouts.

import { LAYER_RAMP } from '../physics/physics-world.js';
import { ROUTES } from '../table/astral-switch.js';
import { CRADLE_SLOTS } from '../table/table-machine.js';
import { RAMPS, SWITCH, TABLE_H, TABLE_W } from '../table/table-layout.js';
import { drawBall, drawHeldBall } from './ball-and-effects.js';
import { drawOrreryHud } from './orrery-hud-panel.js';
import { C, ROUTE_COLOR, artRng, font, glow, makeCanvas, spacedText, withAlpha } from './palette.js';
import { drawStarAtlas } from './star-atlas-panel.js';
import {
  BUMPERS, DROP_TARGETS, PLUNGER, SHOT_INSERTS, STANDUPS, TOP_LANES, drawDropTarget, drawFlipper, drawInsert, drawMoonCradle,
  drawOrreryPlanets, drawPlanetBumper, drawStandup, drawSwitchTurret, drawTopLane, paintFloor, paintRamps,
} from './table-artwork.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const TABLE_X = 360;
export const TABLE_Y = 10;

export class SceneRenderer {
  constructor(scale = 1) {
    this.scale = scale;
    this.floor = paintFloor(scale);
    this.ramps = paintRamps(scale);
    this.backdrop = paintBackdrop(scale);
  }

  draw(ctx, session, effects, time, records) {
    ctx.drawImage(this.backdrop, 0, 0, VIEW_W, VIEW_H);
    drawStarAtlas(ctx, session, time);
    drawOrreryHud(ctx, session, time, records);
    ctx.save();
    const s = effects.shake;
    ctx.translate(TABLE_X + (s ? (Math.random() - 0.5) * s : 0), TABLE_Y + (s ? (Math.random() - 0.5) * s : 0));
    this.drawTable(ctx, session, effects, time);
    ctx.restore();
    if (effects.flash) {
      // A brief rim of light around the table, never a veil over the play.
      const k = 1 - effects.flash.age / effects.flash.life;
      const g = ctx.createRadialGradient(TABLE_X + TABLE_W / 2, TABLE_Y + 400, 220, TABLE_X + TABLE_W / 2, TABLE_Y + 400, 520);
      g.addColorStop(0, withAlpha(effects.flash.color, 0));
      g.addColorStop(1, withAlpha(effects.flash.color, 0.28 * k));
      ctx.fillStyle = g;
      ctx.fillRect(TABLE_X, TABLE_Y, TABLE_W, TABLE_H);
    }
    ctx.save();
    ctx.translate(TABLE_X, TABLE_Y);
    drawCallouts(ctx, session.callouts);
    ctx.restore();
  }

  drawTable(ctx, session, effects, time) {
    const m = session.machine;
    const sw = m.switch;
    ctx.drawImage(this.floor, 0, 0, TABLE_W, TABLE_H);

    // Lights.
    const goal = session.over ? { inserts: [] } : session.nextGoal();
    const pending = sw.pendingRoute();
    for (const [id, ins] of Object.entries(SHOT_INSERTS)) {
      let color = C.solar;
      if (id === 'orrery') color = ROUTE_COLOR[pending];
      if (id === 'center') color = C.parchment;
      if (id === 'compass') color = C.teal;
      if (id === 'telescope') color = session.radiant > 0 ? C.solar : C.teal;
      const lit = goal.inserts.includes(id) ? 'blink' : session.highlight?.insert === id && session.time - session.highlight.t < 1 ? 'solid' : null;
      drawInsert(ctx, ins, color, lit, time);
    }
    for (const lane of TOP_LANES) drawTopLane(ctx, lane, session.topLanes.has(lane.id), time);
    const idx = ROUTES.indexOf(pending);
    for (const t of STANDUPS) {
      let color = C.teal;
      let lit = false;
      if (t.id === 'alignBack') {
        color = ROUTE_COLOR[ROUTES[(idx + 2) % 3]];
        lit = true;
      } else if (t.id === 'alignFwd') {
        color = ROUTE_COLOR[ROUTES[(idx + 1) % 3]];
        lit = true;
      } else {
        const want = session.compassOrder[session.compassStep];
        lit = !session.progress.restored('brokenCompass') && t.id === want && Math.sin(time * 8) > -0.2;
      }
      drawStandup(ctx, t, lit, m.sinceStruck(t.id), color);
      if (t.id.startsWith('compass')) {
        ctx.fillStyle = withAlpha(C.parchment, 0.7);
        ctx.font = font(8, '700');
        ctx.textBaseline = 'middle';
        spacedText(ctx, t.label, t.x - 13, t.y, 0);
        ctx.textBaseline = 'alphabetic';
      }
    }
    // ALIGN plate between the two arrows.
    ctx.fillStyle = withAlpha(C.parchment, 0.75);
    ctx.font = font(8, '700');
    spacedText(ctx, '◀ ALIGN ▶', 269, 420, 1);
    DROP_TARGETS.forEach((t, i) => drawDropTarget(ctx, t, m.drops[i].enabled, m.sinceStruck(t.id)));

    const eventSpeed = session.multiball || session.radiant > 0 || session.eclipse > 0 ? 2.6 : 0.6;
    drawOrreryPlanets(ctx, time, eventSpeed, [C.parchment, C.ember, C.lunar, C.deep]);
    effects.drawUnder(ctx);
    for (const b of BUMPERS) drawPlanetBumper(ctx, b, m.sinceStruck(b.id), time);

    const floorBalls = m.world.balls.filter((b) => b.active && b.layer !== LAYER_RAMP);
    const rampBalls = m.world.balls.filter((b) => b.active && b.layer === LAYER_RAMP);
    for (const b of floorBalls) {
      effects.drawTrail(ctx, b);
      drawBall(ctx, b);
    }
    drawFlipper(ctx, m.flipperL);
    drawFlipper(ctx, m.flipperR);
    drawPlunger(ctx, m.plunger);

    ctx.drawImage(this.ramps, 0, 0, TABLE_W, TABLE_H);
    drawRouteLights(ctx, pending, time);
    drawMoonCradle(ctx, m.cradle, time);
    for (const b of rampBalls) {
      effects.drawTrail(ctx, b);
      drawBall(ctx, b);
    }
    m.cradle.forEach((b, i) => {
      const slot = CRADLE_SLOTS[Math.min(i, CRADLE_SLOTS.length - 1)];
      drawHeldBall(ctx, slot.x, slot.y, b.r, C.lunar, time);
    });
    drawSwitchTurret(ctx, sw, time);
    if (sw.held) drawHeldBall(ctx, SWITCH.x, SWITCH.y, sw.held.r, ROUTE_COLOR[sw.route], time);
    effects.drawOver(ctx);
    if (session.tilted) {
      ctx.fillStyle = withAlpha('#ff6b6b', 0.7 + 0.3 * Math.sin(time * 8));
      ctx.font = font(44, '700');
      spacedText(ctx, 'TILT', 264, 560, 12);
    }
  }
}

/** Chevron lights running along the selected route's wire, so the switch state reads at a glance. */
function drawRouteLights(ctx, route, time) {
  const line = RAMPS[route].line;
  const color = ROUTE_COLOR[route];
  let total = 0;
  const segs = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    segs.push(l);
    total += l;
  }
  const n = Math.floor(total / 28);
  for (let k = 0; k < n; k++) {
    let d = k * 28 + ((time * 60) % 28);
    let i = 0;
    while (i < segs.length && d > segs[i]) d -= segs[i++];
    if (i >= segs.length) break;
    const a = line[i];
    const b = line[i + 1];
    const t = d / segs[i];
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = withAlpha(color, 0.85);
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(-3, -4);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawPlunger(ctx, p) {
  const pull = p.pull;
  const x = PLUNGER.x;
  const top = PLUNGER.restY + 12 + pull * 22;
  ctx.save();
  const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
  g.addColorStop(0, '#6a6f7c');
  g.addColorStop(0.5, '#f1f3f8');
  g.addColorStop(1, '#6a6f7c');
  ctx.fillStyle = g;
  ctx.fillRect(x - 7, top, 14, TABLE_H - top);
  ctx.fillStyle = C.brass;
  ctx.fillRect(x - 10, top, 20, 5);
  if (pull > 0) {
    ctx.fillStyle = withAlpha(C.solar, 0.9);
    ctx.fillRect(x - 13, TABLE_H - 8 - pull * 120, 4, pull * 120);
  }
  ctx.restore();
}

function drawCallouts(ctx, callouts) {
  if (!callouts.length) return;
  const c = callouts[callouts.length - 1];
  const life = c.big ? 3.2 : 2.4;
  const appear = Math.min(1, c.t / 0.12);
  const fade = Math.min(1, (life - c.t) / 0.4);
  const a = Math.max(0, Math.min(appear, fade));
  const y = 330;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,6,18,0.72)';
  ctx.beginPath();
  ctx.roundRect(34, y - (c.big ? 46 : 34), 460, c.big ? 78 : 58, 12);
  ctx.fill();
  ctx.strokeStyle = withAlpha(c.color, 0.8);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = c.color;
  ctx.shadowColor = c.color;
  ctx.shadowBlur = 16;
  const size = c.big ? 32 : 24;
  ctx.font = font(size, '700');
  let scale = 1;
  const width = ctx.measureText(c.text).width + c.text.length * 3;
  if (width > 430) scale = 430 / width;
  ctx.font = font(Math.floor(size * scale), '700');
  spacedText(ctx, c.text, 264, y + (c.big ? 0 : -2), 3);
  ctx.shadowBlur = 0;
  if (c.sub) {
    ctx.fillStyle = withAlpha(C.parchment, 0.9);
    ctx.font = font(13, '400');
    spacedText(ctx, c.sub, 264, y + (c.big ? 22 : 16), 0.8);
  }
  ctx.restore();
}

function paintBackdrop(scale) {
  const cv = makeCanvas(VIEW_W * scale, VIEW_H * scale);
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0a0d24');
  g.addColorStop(1, '#030409');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rng = artRng(42);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = withAlpha('#dfe6ff', 0.15 + rng() * 0.5);
    ctx.beginPath();
    ctx.arc(rng() * VIEW_W, rng() * VIEW_H, rng() * 1.1 + 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, 640, 400, 520, '#3a2a7a', 0.35);
  // Cabinet: walnut side rails with brass trim around the table.
  const x0 = TABLE_X - 22;
  const x1 = TABLE_X + TABLE_W + 22;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x0 - 8, 0, x1 - x0 + 16, VIEW_H);
  for (const [x, w] of [[x0, 22], [x1 - 22, 22]]) {
    const wg = ctx.createLinearGradient(x, 0, x + w, 0);
    wg.addColorStop(0, '#1a0c05');
    wg.addColorStop(0.5, C.walnutHi);
    wg.addColorStop(1, '#1a0c05');
    ctx.fillStyle = wg;
    ctx.fillRect(x, 0, w, VIEW_H);
    ctx.fillStyle = C.brass;
    ctx.fillRect(x + (x === x0 ? w - 3 : 0), 0, 3, VIEW_H);
  }
  return cv;
}
