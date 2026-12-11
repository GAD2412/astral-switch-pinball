// Composes one frame: night-sky backdrop, the two instruments, the cabinet, and the table in
// draw order: floor, lights, floor balls, flippers, ramps, ramp balls, turret, effects, callouts.

import { LAYER_RAMP } from '../physics/physics-world.js';
import { ROUTES } from '../table/astral-switch.js';
import { CRADLE_SLOTS } from '../table/table-machine.js';
import { CONSTELLATIONS } from '../rules/constellations.js';
import { shotGuide } from '../rules/shot-guidance.js';
import { BUMPERS, DROP_TARGETS, KICKBACK, MERIDIAN, PLUNGER, RAMPS, RAMP_HALF_WIDTH, SHOT_INSERTS, STANDUPS, SWITCH, TABLE_H, TABLE_W, TOP_LANES } from '../table/table-layout.js';
import { drawFloorFigure } from './celestial-engravings.js';
import { drawOrreryMechanism } from './orrery-mechanism.js';
import { drawMeridian, drawMeridianChoice, drawSurgeStatus } from './meridian-art.js';
import { drawBall, drawHeldBall } from './ball-and-effects.js';
import { HUD, drawOrreryHud } from './orrery-hud-panel.js';
import { CLOSE, TILT, blitTilted, closeAim, projectRow, toScreen } from './table-camera.js';
import { drawBackbox, paintCabinet } from './cabinet-art.js';
import { drawRoom, paintRoom } from './observatory-room.js';
import { C, ROUTE_COLOR, artRng, font, glow, makeCanvas, spacedText, withAlpha } from './palette.js';
import { ATLAS, drawStarAtlas } from './star-atlas-panel.js';
import { paintFloor, drawSlingRubbers } from './table-artwork.js';
import { paintRamps } from './table-ramps.js';
import { drawPlanetBumper, drawFlipper, drawStandup, drawDropTarget } from './table-pieces.js';
import { drawGuideInsert, drawTopLane } from './table-inserts.js';
import { drawShotTags, shotTags } from './shot-values.js';
import { TURRET_H, drawSwitchTurret, drawMoonCradle } from './table-mechanisms.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const TABLE_X = 360;
export const TABLE_Y = 10;

/** Side panels shrink a little in the tilted view, to give the table the room. */
const TILTED_PANEL = 0.87;

export class SceneRenderer {
  constructor(scale = 1, camera = 'tilted') {
    this.scale = scale;
    this.camera = camera;
    // The tilted view magnifies the near end, so the table is painted with pixels to spare.
    this.tableScale = scale * (TILT.near / TABLE_W);
    this.floor = paintFloor(this.tableScale);
    this.ramps = paintRamps(this.tableScale);
    this.backdrops = { tilted: paintRoom(scale, VIEW_W, VIEW_H), top: paintBackdrop(scale) };
    this.cabinet = paintCabinet(scale, VIEW_W, VIEW_H);
    this.glass = paintGlass(this.tableScale);
    this.flat = makeCanvas(TABLE_W * this.tableScale, TABLE_H * this.tableScale);
    /** The close camera's sharper copies of the painted layers, made the first time it is used. */
    this.near = null;
    this.aim = null;
    this.phase = null;
    this.lastTime = 0;
  }

  toggleCamera() {
    this.camera = { tilted: 'close', close: 'top', top: 'tilted' }[this.camera];
    this.aim = null;
  }

  closeLayers() {
    const scale = this.tableScale * 1.8;
    this.near ??= { scale, floor: paintFloor(scale), ramps: paintRamps(scale), glass: paintGlass(scale), flat: makeCanvas(TABLE_W * scale, TABLE_H * scale), noTags: true };
    return this.near;
  }

  /** The orrery's turn: it creeps during play and spins up while an event runs. */
  advancePhase(session, time, spin = 0) {
    const event = session.multiball || session.radiant > 0 || session.eclipse > 0 || session.finale ? 1 : 0;
    if (this.phase === null) this.phase = session.time * 0.45;
    else this.phase += Math.max(0, Math.min(0.1, time - this.lastTime)) * ((event ? 1.8 : 0.45) + spin);
    this.lastTime = time;
    return event;
  }

  draw(ctx, session, effects, time, records) {
    // The close camera is the tilted view, magnified round the ball and painted from sharper layers.
    const close = this.camera === 'close';
    const tilted = this.camera !== 'top';
    ctx.save();
    if (close) {
      const to = closeAim(session.machine.world.balls.filter((b) => b.active), session.meridian.choosing());
      // Live play glides after the ball; a single held frame is already on it.
      const gap = time - this.lastTime;
      this.aim = this.aim && gap > 0 && gap < 0.2 ? this.aim.map((v, i) => v + (to[i] - v) * Math.min(1, gap * 7)) : to;
      ctx.translate(CLOSE.x, CLOSE.y);
      ctx.scale(this.aim[2], this.aim[2]);
      ctx.translate(-this.aim[0], -this.aim[1]);
    }
    ctx.drawImage(this.backdrops[tilted ? 'tilted' : 'top'], 0, 0, VIEW_W, VIEW_H);
    const still = effects.reduced;
    // A running mode keeps the room changed; the show that opened it does the changing.
    const show = effects.resonance.mood();
    const mood = {
      time,
      still,
      spin: effects.resonance.spin() + (session.finale ? 2 : 0),
      chase: show.chase ?? 1,
      moons: Math.max(session.multiball ? 1 : 0, show.moons ?? 0),
      open: Math.max(session.finale ? 0.85 : 0, show.open ?? 0),
      night: Math.max(session.eclipse > 0 ? 0.55 : 0, show.night ?? 0),
      warm: Math.max(session.radiant > 0 ? 0.6 : 0, show.warm ?? 0),
    };
    if (tilted) drawRoom(ctx, mood);
    const guide = shotGuide(session);
    if (!close) this.panels(ctx, tilted, () => drawStarAtlas(ctx, session, time), () => drawOrreryHud(ctx, session, time, records, guide));
    const s = effects.reduced ? 0 : effects.shake;
    const ox = s ? (effects.rand() - 0.5) * s : 0;
    const oy = s ? (effects.rand() - 0.5) * s : 0;
    if (tilted) {
      const art = close ? this.closeLayers() : null;
      const target = art?.flat ?? this.flat;
      const scale = art?.scale ?? this.tableScale;
      const flat = target.getContext('2d');
      flat.setTransform(scale, 0, 0, scale, 0, 0);
      flat.clearRect(0, 0, TABLE_W, TABLE_H);
      this.drawTable(flat, session, effects, time, guide, true, art ?? this);
      effects.resonance.drawCabinet(flat);
      blitTilted(ctx, target, ox, oy, close ? 1 : 2);
      ctx.drawImage(this.cabinet, ox, oy, VIEW_W, VIEW_H);
      ctx.save();
      ctx.translate(ox, oy);
      drawBackbox(ctx, mood);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(TABLE_X + ox, TABLE_Y + oy);
      this.drawTable(ctx, session, effects, time, guide);
      effects.resonance.drawCabinet(ctx);
      ctx.restore();
    }
    effects.resonance.drawRoom(ctx, VIEW_W, VIEW_H, this.view(tilted, ox, oy), session.machine.world.balls.filter((b) => b.active));
    ctx.restore();
    if (close) drawCloseHud(ctx, session, guide);
  }

  /** Where things on the table and in the atlas fall on this camera's screen. */
  view(tilted, ox = 0, oy = 0) {
    const at = tilted
      ? (u, v, z = 0) => {
        const [x, y, px] = toScreen(u, v, z);
        return [x + ox, y + oy, px];
      }
      : (u, v, z = 0) => [TABLE_X + u + ox, TABLE_Y + v - z + oy, 1];
    const k = tilted ? TILTED_PANEL : 1;
    return {
      at,
      table: [at(0, 0), at(TABLE_W, 0), at(TABLE_W, TABLE_H), at(0, TABLE_H)],
      plate: (i) => ({ x: 18 + (ATLAS.x + 14 - 18) * k, y: VIEW_H / 2 + (ATLAS.y + 70 + i * 120 - VIEW_H / 2) * k, w: (ATLAS.w - 28) * k, h: 112 * k }),
    };
  }

  /** The two instruments, drawn at full size beside the flat table, a touch smaller beside the tilted one. */
  panels(ctx, tilted, left, right) {
    if (!tilted) {
      left();
      right();
      return;
    }
    const k = TILTED_PANEL;
    for (const [draw, ax] of [[left, 18], [right, HUD.x + HUD.w]]) {
      ctx.save();
      ctx.translate(ax, VIEW_H / 2);
      ctx.scale(k, k);
      ctx.translate(-ax, -VIEW_H / 2);
      draw();
      ctx.restore();
    }
  }

  drawTable(ctx, session, effects, time, guide = shotGuide(session), prompts = true, art = this) {
    const m = session.machine;
    const sw = m.switch;
    // Everything on the playfield stays on it: no ring, ray or beam reaches the panels' text.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, TABLE_W, TABLE_H);
    ctx.clip();
    ctx.drawImage(art.floor, 0, 0, TABLE_W, TABLE_H);
    const p = session.progress;
    for (const c of CONSTELLATIONS) {
      const since = p.restoredAt.has(c.id) ? session.time - p.restoredAt.get(c.id) : 99;
      drawFloorFigure(ctx, c, p.lit.get(c.id), p.restored(c.id), since, time);
    }
    drawGeneralIllumination(ctx);
    const event = this.advancePhase(session, time, effects.resonance.spin());
    drawOrreryMechanism(ctx, this.phase, sw.pendingRoute(), p.restoredCount(), event, time, effects.alignment());
    drawKickback(ctx, session.kickback, m.sinceStruck('kickback'), time);
    const still = effects.reduced;
    if (session.eclipse > 0) drawEclipseShade(ctx, session.eclipse, time, still);
    else if (session.radiant > 0) drawRadiantSun(ctx, session.radiant, time, still);

    drawMeridian(ctx, session, time, still);

    effects.resonance.drawStage(ctx);
    // Astral Flow: every insert lit from the one guide the HUD also reads.
    const pending = sw.pendingRoute();
    for (const [id, ins] of Object.entries(SHOT_INSERTS)) {
      let color = C.solar;
      if (id === 'orrery') color = ROUTE_COLOR[pending];
      if (id === 'center') color = guide.goal.route ? ROUTE_COLOR[guide.goal.route] : C.parchment;
      if (id === 'compass') color = C.teal;
      if (id === 'telescope') color = session.radiant > 0 ? C.solar : C.teal;
      drawGuideInsert(ctx, ins, color, guide.shots[id], guide.primary === id, time, still);
    }
    effects.resonance.drawNext(ctx, SHOT_INSERTS[guide.primary]);
    for (const lane of TOP_LANES) drawTopLane(ctx, lane, session.topLanes.has(lane.id), time);
    const idx = ROUTES.indexOf(pending);
    for (const t of STANDUPS) {
      let color = C.teal;
      let lit = false;
      // ALIGN: each arrow shows the route it turns to; when a goal needs a turn, only the arrow
      // that turns to it stays lit under a pulsing halo and the other goes dark (with three routes,
      // one hit always reaches it).
      const want = guide.goal.route && guide.goal.route !== pending ? ROUTES.indexOf(guide.goal.route) : -1;
      if (t.id === 'alignBack') {
        color = ROUTE_COLOR[ROUTES[(idx + 2) % 3]];
        lit = want < 0 || want === (idx + 2) % 3;
        if (want === (idx + 2) % 3) glow(ctx, t.x, t.y, still ? 22 : 18 + 8 * Math.sin(time * 9), color, 0.9);
      } else if (t.id === 'alignFwd') {
        color = ROUTE_COLOR[ROUTES[(idx + 1) % 3]];
        lit = want < 0 || want === (idx + 1) % 3;
        if (want === (idx + 1) % 3) glow(ctx, t.x, t.y, still ? 22 : 18 + 8 * Math.sin(time * 9), color, 0.9);
      } else {
        const want = session.compassOrder[session.compassStep];
        lit = !session.progress.restored('brokenCompass') && t.id === want && Math.sin(time * 8) > -0.2;
      }
      // The ALIGN targets slide apart with the gate that carries them.
      const slide = t.id === 'alignBack' ? -1 : t.id === 'alignFwd' ? 1 : 0;
      drawStandup(ctx, slide ? { ...t, x: t.x + slide * MERIDIAN.spread * m.meridian.swing } : t, lit, m.sinceStruck(t.id), color);
      if (t.id.startsWith('compass')) {
        ctx.fillStyle = withAlpha(C.parchment, 0.7);
        ctx.font = font(8, '700');
        ctx.textBaseline = 'middle';
        spacedText(ctx, t.label, t.x - 13, t.y, 0);
        ctx.textBaseline = 'alphabetic';
      }
    }
    // ALIGN plate between the two arrows: names the route each one turns the switch to.
    ctx.fillStyle = 'rgba(10,8,24,0.8)';
    ctx.beginPath();
    ctx.roundRect(240, 410, 58, 14, 3);
    ctx.fill();
    ctx.fillStyle = withAlpha(C.parchment, 0.85);
    ctx.font = font(8, '700');
    spacedText(ctx, 'ALIGN', 269, 420.5, 1.5);
    DROP_TARGETS.forEach((t, i) => drawDropTarget(ctx, t, m.drops[i].enabled, m.sinceStruck(t.id)));

    effects.resonance.drawFloor(ctx, p);
    drawSlingRubbers(ctx, (id) => m.sinceStruck(id));
    effects.drawUnder(ctx);
    for (const b of BUMPERS) drawPlanetBumper(ctx, b, m.sinceStruck(b.id), time, effects.struck.get(b.id));

    const floorBalls = m.world.balls.filter((b) => b.active && b.layer !== LAYER_RAMP);
    const rampBalls = m.world.balls.filter((b) => b.active && b.layer === LAYER_RAMP);
    for (const b of floorBalls) {
      effects.resonance.drawBacking(ctx, b);
      effects.drawTrail(ctx, b);
      drawBall(ctx, b, null, effects.tintOf(b));
    }
    drawFlipper(ctx, m.flipperL);
    drawFlipper(ctx, m.flipperR);
    drawPlunger(ctx, m.plunger);

    ctx.drawImage(art.ramps, 0, 0, TABLE_W, TABLE_H);
    if (session.eclipse > 0 || session.finale?.phase === 'final') drawRouteGlow(ctx, RAMPS.deep.line, C.deep, time, still);
    drawRouteLights(ctx, RAMPS[pending].line, ROUTE_COLOR[pending], time, still);
    // The primary ramp's own wire chases toward its exit: the path the shot will take.
    if (guide.primary === 'orrery') drawRouteLights(ctx, RAMPS.orrery.line, ROUTE_COLOR[pending], time + 0.23, still);
    if (guide.primary === 'telescope') drawRouteLights(ctx, RAMPS.telescope.line, guide.shots.telescope.state === 'jackpot' ? '#ffd65a' : C.teal, time + 0.23, still);
    drawMoonCradle(ctx, m.cradle, time);
    effects.resonance.drawRails(ctx);
    // What each shot is worth right now, at its entrance.
    if (prompts && !art.noTags && !session.meridian.choosing()) drawShotTags(ctx, shotTags(session, guide), floorBalls, effects.made, time, still);
    effects.resonance.drawSky(ctx, floorBalls);
    for (const b of rampBalls) {
      drawRailChaser(ctx, b, sw.route);
      effects.resonance.drawBacking(ctx, b);
      effects.drawTrail(ctx, b);
      drawBall(ctx, b, null, effects.tintOf(b));
    }
    m.cradle.forEach((b, i) => {
      const slot = CRADLE_SLOTS[Math.min(i, CRADLE_SLOTS.length - 1)];
      drawHeldBall(ctx, slot.x, slot.y, b.r, C.lunar, time);
    });
    drawSwitchTurret(ctx, sw, time);
    ctx.save();
    ctx.translate(0, -TURRET_H);
    drawSwitchPending(ctx, sw, time, still);
    if (sw.held) drawHeldBall(ctx, SWITCH.x, SWITCH.y, sw.held.r, ROUTE_COLOR[sw.route], time);
    ctx.restore();
    const mb = m.meridian.ball;
    if (mb) drawHeldBall(ctx, mb.x, mb.y, mb.r, C.parchment, time);
    ctx.drawImage(art.glass, 0, 0, TABLE_W, TABLE_H);
    effects.drawBeams(ctx);
    effects.drawOver(ctx, m.world.balls);
    effects.drawFloats(ctx, m.world.balls);
    if (prompts) {
      drawSurgeStatus(ctx, session);
      drawMeridianChoice(ctx, session, time, still);
    }
    if (session.tilted) {
      ctx.fillStyle = withAlpha('#ff6b6b', 0.7 + 0.3 * Math.sin(time * 8));
      ctx.font = font(44, '700');
      spacedText(ctx, 'TILT', 264, 560, 12);
    }
    ctx.restore();
  }
}

/** With the side panels out of frame, the close view keeps the score and the goal in its corners. */
function drawCloseHud(ctx, session, guide) {
  const card = (x, w, top, bottom) => {
    ctx.fillStyle = 'rgba(8,8,22,0.9)';
    ctx.beginPath();
    ctx.roundRect(x, 12, w, 62, 8);
    ctx.fill();
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff3c9';
    // A long goal title shrinks to stay inside its card.
    let size = 26;
    for (ctx.font = font(size, '700'); size > 16 && ctx.measureText?.(top)?.width + top.length > w - 24; ) ctx.font = font(--size, '700');
    spacedText(ctx, top, x + w / 2, 42, 1);
    ctx.fillStyle = C.parchment;
    ctx.font = font(12, '700');
    spacedText(ctx, bottom, x + w / 2, 63, 1.2);
  };
  const ball = session.practice ? 'PRACTICE' : `BALL ${session.ballNumber}${session.demo ? ' · DEMO PLAY' : ''}`;
  card(12, 300, Math.round(session.score).toLocaleString('en-US'), ball);
  card(VIEW_W - 332, 320, guide.goal.title, 'C · CLOSE CAMERA');
}

/** Lamps on both rails beside a ramp ball: a chaser that travels with the real ball. */
function drawRailChaser(ctx, b, route) {
  const v = Math.hypot(b.vx, b.vy);
  if (v < 40) return;
  const nx = -b.vy / v;
  const ny = b.vx / v;
  const col = ROUTE_COLOR[route] ?? C.brassHi;
  for (const k of [1, -1]) {
    const x = b.x + nx * RAMP_HALF_WIDTH * k;
    const y = b.y + ny * RAMP_HALF_WIDTH * k;
    glow(ctx, x, y, 14, col, 0.8);
    glow(ctx, x - (b.vx / v) * 16, y - (b.vy / v) * 16, 10, col, 0.4);
  }
}

/** The Comet Kickback: an insert up the left outlane and the brass arm at its foot. */
function drawKickback(ctx, lit, since, time) {
  const { x, y } = KICKBACK;
  ctx.save();
  const on = lit ? 0.75 + 0.25 * Math.sin(time * 6) : 0;
  if (lit) glow(ctx, x, y - 64, 26, C.solar, on);
  ctx.fillStyle = lit ? withAlpha(C.solar, on) : 'rgba(40,24,10,0.85)';
  ctx.beginPath();
  ctx.moveTo(x, y - 86);
  ctx.lineTo(x + 7, y - 70);
  ctx.lineTo(x + 7, y - 44);
  ctx.lineTo(x - 7, y - 44);
  ctx.lineTo(x - 7, y - 70);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha(C.brass, 0.8);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y - 57);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = lit ? '#2a1404' : withAlpha(C.brassHi, 0.55);
  ctx.font = font(6.5, '700');
  ctx.textBaseline = 'middle';
  spacedText(ctx, 'KICK', 0, 0, 0.8);
  ctx.restore();
  const strike = since < 0.15 ? 1 - since / 0.15 : 0;
  const ay = y + 26 - strike * 18;
  ctx.fillStyle = brassArm(ctx, ay);
  ctx.beginPath();
  ctx.roundRect(x - 9, ay, 18, 7, 2);
  ctx.fill();
  if (strike > 0) glow(ctx, x, ay, 30, C.solar, strike);
  ctx.restore();
}

/** The Eclipse: a shadow disc slides across the engraved sun and the table's light turns rose. */
/**
 * General illumination: warm lamp pools under the playfield, the way a cabinet's GI lights its art
 * from below, at the slings, the shot mouths, the top lanes and the bumpers.
 */
const GI_POOLS = [[112, 600, 90], [416, 600, 90], [270, 450, 120], [272, 90, 90], [266, 210, 110], [60, 430, 70], [470, 450, 70]];
function drawGeneralIllumination(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of GI_POOLS) glow(ctx, x, y, r, '#ffcf8a', 0.16);
  ctx.restore();
}

/**
 * A turn queued while the chamber holds a ball: a blinking pointer at the exit the switch will turn
 * to once the ball is fired, so the player sees the ALIGN hit was taken.
 */
function drawSwitchPending(ctx, sw, time, still) {
  const next = sw.pendingRoute();
  if (next === sw.route) return;
  const a = (SWITCH.exits[next] * Math.PI) / 180;
  const r = SWITCH.r + 16;
  const x = SWITCH.x + Math.cos(a) * r;
  const y = SWITCH.y + Math.sin(a) * r;
  const on = still || Math.sin(time * 10) > -0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = withAlpha(ROUTE_COLOR[next], on ? 1 : 0.35);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-6, -7);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (on) glow(ctx, x, y, 16, ROUTE_COLOR[next], 0.7);
}

/** Eclipse: the Moon crosses the engraved Sun, a rose-gold corona flares round it, and an arc counts down. */
function drawEclipseShade(ctx, left, time, still) {
  const k = Math.min(1, (25 - left) / 1.5);
  const sx = 128;
  const sy = 334;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const cor = ctx.createRadialGradient(sx, sy, 40, sx, sy, 120);
  cor.addColorStop(0, withAlpha('#fff3c9', 0.85 * k));
  cor.addColorStop(0.25, withAlpha('#ff8fb1', 0.45 * k));
  cor.addColorStop(0.6, withAlpha('#8a4dd8', 0.18 * k));
  cor.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(sx, sy, 120, 0, Math.PI * 2);
  ctx.fill();
  // Corona streamers: long and short, turning slowly.
  const spin = still ? 0 : time * 0.15;
  for (let i = 0; i < 18; i++) {
    const a = spin + (i / 18) * Math.PI * 2;
    const len = 62 + (i % 3) * 18 + (still ? 0 : 6 * Math.sin(time * 2 + i));
    ctx.strokeStyle = withAlpha(i % 2 ? '#ffd6a0' : '#ff8fb1', 0.35 * k);
    ctx.lineWidth = i % 3 ? 2 : 3.5;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 46, sy + Math.sin(a) * 46);
    ctx.lineTo(sx + Math.cos(a) * len, sy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // The Moon's disk slides in from the left, with a bright limb (the diamond ring) on its trailing edge.
  const mx = sx - 46 + 46 * k;
  ctx.fillStyle = 'rgba(8,4,16,0.96)';
  ctx.beginPath();
  ctx.arc(mx, sy, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha('#fff3c9', 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx, sy, 44, Math.PI * 0.75, Math.PI * 1.25);
  ctx.stroke();
  glow(ctx, mx - 31, sy - 31, 12, '#ffffff', 0.9 * k);
  // The countdown: a rose arc that empties as the 25 s run out.
  ctx.strokeStyle = withAlpha('#ff8fb1', 0.95);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(sx, sy, 56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left / 25));
  ctx.stroke();
  ctx.fillStyle = '#ffe6ef';
  ctx.font = font(13, '700');
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(left)}`, sx, sy + 76);
  ctx.restore();
}

/** Radiant: the engraved Sun wakes, a turning sunburst and warm flares round it. */
function drawRadiantSun(ctx, left, time, still) {
  const sx = 128;
  const sy = 334;
  const pulse = still ? 1 : 0.8 + 0.2 * Math.sin(time * 5);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, sx, sy, 110, C.solar, 0.55 * pulse);
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + (still ? 0 : time * 0.3);
    const reach = 82 + (still ? 10 : 18 * Math.abs(Math.sin(time * 1.6 + i * 2)));
    ctx.strokeStyle = withAlpha(i % 2 ? '#ffd65a' : C.ember, 0.7 * pulse);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a - 0.28) * 50, sy + Math.sin(a - 0.28) * 50);
    ctx.bezierCurveTo(sx + Math.cos(a - 0.4) * reach, sy + Math.sin(a - 0.4) * reach, sx + Math.cos(a + 0.4) * reach, sy + Math.sin(a + 0.4) * reach, sx + Math.cos(a + 0.28) * 50, sy + Math.sin(a + 0.28) * 50);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = withAlpha('#ffd65a', 0.95);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(sx, sy, 56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left / 20));
  ctx.stroke();
  ctx.restore();
}

/** The Deep route glows violet over its wire while the Eclipse super jackpot is lit. */
function drawRouteGlow(ctx, line, color, time, still) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = withAlpha(color, still ? 0.35 : 0.25 + 0.15 * Math.sin(time * 6));
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

/** Chevron lights running along the selected route's wire, so the switch state reads at a glance. */
function drawRouteLights(ctx, line, color, time, still = false) {
  let total = 0;
  const segs = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    segs.push(l);
    total += l;
  }
  const n = Math.floor(total / 28);
  for (let k = 0; k < n; k++) {
    let d = k * 28 + (still ? 14 : (time * 60) % 28);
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

/** The plunger: a chrome rod on a coil spring that compresses as it is pulled, and a force gauge. */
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
  ctx.fillRect(x - 3, top, 6, TABLE_H - top);
  ctx.fillStyle = brassArm(ctx, top);
  ctx.beginPath();
  ctx.roundRect(x - 10, top, 20, 6, 2);
  ctx.fill();
  // Spring: coils between the tip and the housing, closer together the harder it is pulled.
  const s0 = top + 7;
  const s1 = TABLE_H - 4;
  const coils = 7;
  ctx.strokeStyle = '#d9dde6';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= coils * 2; i++) {
    const yy = s0 + ((s1 - s0) * i) / (coils * 2);
    ctx.lineTo(x + (i % 2 ? 7 : -7), yy);
  }
  ctx.stroke();
  // The housing the spring sits in: a brass sleeve with a collar and a ribbed cap.
  const hg = ctx.createLinearGradient(x - 11, 0, x + 11, 0);
  hg.addColorStop(0, '#3e2a0c');
  hg.addColorStop(0.3, '#ffeeb4');
  hg.addColorStop(0.6, '#b8893a');
  hg.addColorStop(1, '#3e2a0c');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.roundRect(x - 11, TABLE_H - 30, 22, 30, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1;
  for (let yy = TABLE_H - 24; yy < TABLE_H; yy += 5) {
    ctx.beginPath();
    ctx.moveTo(x - 11, yy);
    ctx.lineTo(x + 11, yy);
    ctx.stroke();
  }
  ctx.fillStyle = C.brassHi;
  ctx.fillRect(x - 12, TABLE_H - 33, 24, 4);
  // Force gauge beside the lane.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 15, TABLE_H - 130, 4, 122);
  if (pull > 0) {
    const gg = ctx.createLinearGradient(0, TABLE_H - 8, 0, TABLE_H - 128);
    gg.addColorStop(0, C.solar);
    gg.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = gg;
    ctx.fillRect(x - 15, TABLE_H - 8 - pull * 120, 4, pull * 120);
  }
  ctx.restore();
}

function brassArm(ctx, y) {
  const g = ctx.createLinearGradient(0, y, 0, y + 7);
  g.addColorStop(0, C.brassHi);
  g.addColorStop(1, C.brassLo);
  return g;
}

/**
 * The glass and the cabinet's depth, painted once and laid over the whole play: shadow falling in
 * from the rails and the dome, and a soft diagonal sheen of the glass. It stays above the art and
 * below the effects, so lit things still shine through it.
 */
function paintGlass(scale) {
  const cv = makeCanvas(Math.round(TABLE_W * scale), Math.round(TABLE_H * scale));
  const ctx = cv.getContext('2d');
  ctx.scale(scale, scale);
  const l = ctx.createLinearGradient(0, 0, 36, 0);
  l.addColorStop(0, 'rgba(2,2,8,0.42)');
  l.addColorStop(1, 'rgba(2,2,8,0)');
  ctx.fillStyle = l;
  ctx.fillRect(0, 0, 36, TABLE_H);
  const r = ctx.createLinearGradient(TABLE_W, 0, TABLE_W - 36, 0);
  r.addColorStop(0, 'rgba(2,2,8,0.42)');
  r.addColorStop(1, 'rgba(2,2,8,0)');
  ctx.fillStyle = r;
  ctx.fillRect(TABLE_W - 36, 0, 36, TABLE_H);
  const t = ctx.createLinearGradient(0, 0, 0, 60);
  t.addColorStop(0, 'rgba(2,2,8,0.5)');
  t.addColorStop(1, 'rgba(2,2,8,0)');
  ctx.fillStyle = t;
  ctx.fillRect(0, 0, TABLE_W, 60);
  const b = ctx.createLinearGradient(0, TABLE_H, 0, TABLE_H - 40);
  b.addColorStop(0, 'rgba(2,2,8,0.55)');
  b.addColorStop(1, 'rgba(2,2,8,0)');
  ctx.fillStyle = b;
  ctx.fillRect(0, TABLE_H - 40, TABLE_W, 40);
  // Glass sheen: two soft diagonal bands.
  ctx.save();
  ctx.translate(TABLE_W / 2, TABLE_H / 2);
  ctx.rotate(-0.62);
  for (const [off, wd, a] of [[-190, 70, 0.05], [-90, 26, 0.035]]) {
    const sg = ctx.createLinearGradient(off - wd, 0, off + wd, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, `rgba(255,255,255,${a})`);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(off - wd, -TABLE_H, wd * 2, TABLE_H * 2);
  }
  ctx.restore();
  return cv;
}

/** The flat view's backdrop: night sky and two walnut rails. */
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
