// The Observatory Codex: the in-game handbook, opened with H from the title or the pause screen.
// Three plates: the table (the live table itself, with every shot numbered), the sky (the five
// constellations and the modes they lead to) and the ledger (points and controls). Every number,
// name and reward is read from the rules' own constants.

import { BALLS_PER_GAME, BALL_SAVE, ECLIPSE_TIME, RADIANT_TIME, SKILL_SHOT_TIME, fmt } from '../rules/game-session.js';
import { CONSTELLATIONS, FINALE } from '../rules/constellations.js';
import { CHOICE_TIME, LATCHES, STABILIZE_SAVE, SURGE_TIME } from '../rules/meridian.js';
import { MULTIPLIER_CAP, REPEAT_WINDOW, SCORE } from '../rules/scoring.js';
import { MERIDIAN, RAMPS, SWITCH, TABLE_H, TABLE_W } from '../table/table-layout.js';
import { C, ROUTE_COLOR, font, glow, makeCanvas, spacedText, withAlpha } from './palette.js';

export const CODEX_PAGES = ['THE TABLE', 'THE SKY', 'THE LEDGER'];

const GOLD = '#ffd65a';

/** Numbered places on the table map, in table coordinates. */
const PLACES = [
  { at: [48, 262], name: 'ORBITS', color: C.brassHi, text: `Either side lane. ${fmt(SCORE.orbit)} · spinner on the left.` },
  { at: [RAMPS.orrery.mouth.x, 404], name: 'ORRERY RAMP', color: C.solar, text: `${fmt(SCORE.orreryRamp)} + the route the switch is set to.` },
  { at: [RAMPS.telescope.mouth.x, 404], name: 'TELESCOPE RAMP', color: C.teal, text: `${fmt(SCORE.telescopeRamp)} · cashes Phoenix and multiball jackpots.` },
  { at: [MERIDIAN.cradle[0], MERIDIAN.cradle[1]], name: 'MERIDIAN GATE', color: GOLD, text: `${LATCHES} different major shots open it. Then choose a course.` },
  { at: [SWITCH.x, SWITCH.y], name: 'ASTRAL SWITCH', color: C.deep, text: 'The turret that sends a ramp ball SOLAR, LUNAR or DEEP.' },
  { at: [269, 421], name: 'ALIGN TARGETS', color: C.parchment, text: 'Turn the switch one step back or forward.' },
  { at: [376, 117], name: 'MOON CRADLE', color: C.lunar, text: `A LUNAR shot locks a moon (${fmt(SCORE.lock)}). Two start multiball.` },
  { at: [64, 460], name: 'COMPASS', color: C.teal, text: `Four targets in the lit order. ${fmt(SCORE.compassRight)} each.` },
  { at: [464, 460], name: 'COMET BANK', color: C.ember, text: `All three: ${fmt(SCORE.dropBank)} and the left Kickback.` },
  { at: [272, 80], name: 'PLANET LANES', color: '#c7a6ff', text: 'Light all three to raise the end-of-ball bonus, up to ×5.' },
];

function heading(ctx, text, x, y, size = 20, color = C.brassHi) {
  ctx.fillStyle = color;
  ctx.font = font(size, '700');
  spacedText(ctx, text, x, y, 2, 'left');
}

function line(ctx, text, x, y, size = 14, color = C.parchment) {
  ctx.fillStyle = color;
  ctx.font = font(size, '400');
  spacedText(ctx, text, x, y, 0.2, 'left');
}

function panel(ctx, x, y, w, h, color = C.brass) {
  ctx.fillStyle = 'rgba(10,12,32,0.96)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = withAlpha(color, 0.9);
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function badge(ctx, n, x, y, color, r = 13) {
  glow(ctx, x, y, r * 1.9, color, 0.6);
  ctx.fillStyle = '#0a0c1e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(r + 2, '700');
  spacedText(ctx, String(n), x, y + r * 0.42, 0);
}

function arrow(ctx, ax, ay, bx, by, color) {
  const a = Math.atan2(by - ay, bx - ax);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + Math.cos(a) * 6, by + Math.sin(a) * 6);
  ctx.lineTo(bx - Math.cos(a - 0.5) * 9, by - Math.sin(a - 0.5) * 9);
  ctx.lineTo(bx - Math.cos(a + 0.5) * 9, by - Math.sin(a + 0.5) * 9);
  ctx.closePath();
  ctx.fill();
}

/** Plate 1: the table as it stands right now, numbered. */
function tablePlate(ctx, renderer, session, effects, time) {
  const k = 0.9;
  const x = 56;
  const y = 82;
  const flat = (tablePlate.flat ??= makeCanvas(TABLE_W, TABLE_H));
  const f = flat.getContext('2d');
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, TABLE_W, TABLE_H);
  // A map, not a live view: the course choice plates would sit on top of the numbered places.
  renderer.drawTable(f, session, effects, time, undefined, false);
  ctx.drawImage(flat, x, y, TABLE_W * k, TABLE_H * k);
  ctx.strokeStyle = C.brass;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, TABLE_W * k, TABLE_H * k);
  PLACES.forEach((p, i) => badge(ctx, i + 1, x + p.at[0] * k, y + p.at[1] * k, p.color));
  const lx = 610;
  PLACES.forEach((p, i) => {
    const ly = 108 + i * 68;
    badge(ctx, i + 1, lx, ly, p.color, 16);
    heading(ctx, p.name, lx + 32, ly - 3, 19, p.color);
    line(ctx, p.text, lx + 32, ly + 21, 15);
  });
}

function figure(ctx, c, x, y, w, h) {
  const pts = c.stars.map(([u, v]) => [x + u * w, y + v * h]);
  ctx.strokeStyle = withAlpha(c.color, 0.8);
  ctx.lineWidth = 2;
  for (const [a, b] of c.lines) {
    ctx.beginPath();
    ctx.moveTo(...pts[a]);
    ctx.lineTo(...pts[b]);
    ctx.stroke();
  }
  for (const [px, py] of pts) {
    glow(ctx, px, py, 10, c.color, 0.9);
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The Meridian Gate in three steps: latches, gate, course. */
function gateDiagram(ctx, x, y) {
  panel(ctx, x, y, 600, 248, GOLD);
  heading(ctx, 'THE MERIDIAN GATE', x + 18, y + 30, 20, GOLD);
  for (let i = 0; i < LATCHES; i++) badge(ctx, i + 1, x + 40 + i * 36, y + 80, GOLD, 13);
  line(ctx, `${LATCHES} different shots:`, x + 18, y + 116, 13);
  line(ctx, 'orbits or ramps', x + 18, y + 134, 13);
  arrow(ctx, x + 138, y + 80, x + 178, y + 80, GOLD);
  glow(ctx, x + 222, y + 80, 40, GOLD, 0.7);
  ctx.strokeStyle = '#f0c869';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 196, y + 96);
  ctx.lineTo(x + 206, y + 70);
  ctx.moveTo(x + 248, y + 96);
  ctx.lineTo(x + 238, y + 70);
  ctx.stroke();
  line(ctx, 'shoot the centre', x + 168, y + 116, 13);
  line(ctx, `entry ${fmt(SCORE.meridianEntry)}`, x + 168, y + 134, 13);
  arrow(ctx, x + 262, y + 66, x + 308, y + 54, '#9fd3ff');
  arrow(ctx, x + 262, y + 94, x + 308, y + 152, '#ffb547');
  heading(ctx, '◀ STABILIZE', x + 320, y + 58, 17, '#9fd3ff');
  [`down the left inlane, ${STABILIZE_SAVE} s ball save,`, 'Kickback lit, switch turned', 'to what the next goal needs'].forEach((t, i) => line(ctx, t, x + 320, y + 80 + i * 18, 13));
  heading(ctx, 'SURGE ▶', x + 320, y + 156, 17, '#ffb547');
  [`back to the top. Within ${SURGE_TIME} s make one`, 'ramp or orbit to charge the gate,', `then shoot it again: ${fmt(SCORE.meridianJackpot)}`, `+${fmt(SCORE.meridianPotStep)} per extra shot, max ${fmt(SCORE.meridianPotMax)}`].forEach((t, i) => line(ctx, t, x + 320, y + 178 + i * 18, 13));
  line(ctx, `${CHOICE_TIME} s to choose; no press`, x + 18, y + 206, 13, C.brassHi);
  line(ctx, 'means STABILIZE.', x + 18, y + 224, 13, C.brassHi);
}

function routeDiagram(ctx, x, y) {
  panel(ctx, x, y, 600, 190, C.deep);
  heading(ctx, 'THREE ROUTES, ONE SWITCH', x + 18, y + 30, 20, '#d8c2ff');
  const rows = [
    ['solar', 'SOLAR', `${fmt(SCORE.route.solar)} · back to your flipper`],
    ['lunar', 'LUNAR', `${fmt(SCORE.route.lunar)} · locks a moon`],
    ['deep', 'DEEP', `${fmt(SCORE.route.deep)} · loops the dome`],
  ];
  badge(ctx, '⇆', x + 50, y + 92, C.brassHi, 17);
  rows.forEach(([id, name, text], i) => {
    const ry = y + 62 + i * 32;
    arrow(ctx, x + 72, y + 92, x + 112, ry, ROUTE_COLOR[id]);
    heading(ctx, name, x + 128, ry + 6, 16, ROUTE_COLOR[id]);
    line(ctx, text, x + 216, ry + 5, 14);
  });
  line(ctx, `SYZYGY: three different routes in a row score ×1, ×2, ×3, then pay ${fmt(SCORE.syzygy[3])}.`, x + 18, y + 170, 14, '#fff3c9');
}

/** Plate 2: constellations and modes. */
function skyPlate(ctx) {
  CONSTELLATIONS.forEach((c, i) => {
    const y = 82 + i * 126;
    panel(ctx, 40, y, 580, 116, c.color);
    figure(ctx, c, 52, y + 14, 120, 88);
    heading(ctx, c.name, 192, y + 30, 19, c.color);
    line(ctx, `${c.nodes.length} stars: ${c.hint}`, 192, y + 56, 14);
    line(ctx, `Reward: ${c.gift}`, 192, y + 78, 14, '#fff3d6');
    line(ctx, `${fmt(SCORE.constellation)} when restored`, 192, y + 100, 12, withAlpha(C.parchment, 0.7));
  });
  gateDiagram(ctx, 640, 82);
  routeDiagram(ctx, 640, 340);
  panel(ctx, 640, 540, 600, 172, '#ff8fb1');
  heading(ctx, 'EVENTS', 658, 570, 20, '#ff8fb1');
  line(ctx, `TWIN MOON MULTIBALL · jackpots ${fmt(SCORE.jackpot)} on both ramps and the cradle`, 658, 596, 14, C.lunar);
  line(ctx, `RADIANT · ${RADIANT_TIME} s of ×2, Telescope pays the Phoenix ${fmt(SCORE.phoenixJackpot)} ×2`, 658, 620, 14, C.solar);
  line(ctx, `ECLIPSE · ${ECLIPSE_TIME} s to loop DEEP for ${fmt(SCORE.eclipseSuper)}`, 658, 644, 14, '#ff8fb1');
  line(ctx, `SKILL SHOT · Orrery Ramp within ${SKILL_SHOT_TIME} s of the plunge: ${fmt(SCORE.skillShot)}`, 658, 668, 14);
  line(ctx, `${FINALE.name} · restore all ${CONSTELLATIONS.length}, open the dome: ${fmt(SCORE.finale)}`, 658, 692, 14, '#fff3c9');
}

/** Plate 3: points and controls. */
function ledgerPlate(ctx) {
  const rows = [
    ['Bumper', SCORE.bumper], ['Slingshot', SCORE.sling], ['Comet target', SCORE.drop], ['Comet bank', SCORE.dropBank], ['Planet lanes complete', SCORE.topLanesComplete],
    ['Orbit', SCORE.orbit], ['Orrery Ramp', SCORE.orreryRamp], ['Telescope Ramp', SCORE.telescopeRamp], ['Combo, per link', SCORE.combo], ['Moon lock', SCORE.lock],
    ['Constellation', SCORE.constellation], ['Multiball jackpot', SCORE.jackpot], ['Phoenix jackpot', SCORE.phoenixJackpot], ['Eclipse super', SCORE.eclipseSuper], ['The finale', SCORE.finale],
  ];
  panel(ctx, 80, 82, 520, 640);
  heading(ctx, 'POINTS', 108, 120, 22);
  rows.forEach(([name, v], i) => {
    const y = 158 + i * 36;
    line(ctx, name, 108, y, 17);
    ctx.fillStyle = '#fff3d6';
    ctx.font = font(17, '700');
    spacedText(ctx, fmt(v), 572, y, 1, 'right');
  });
  panel(ctx, 640, 82, 560, 300);
  heading(ctx, 'CONTROLS', 668, 120, 22);
  [['Z · Left Shift · ◀', 'left flipper'], ['M · Right Shift · ▶', 'right flipper'], ['Space (hold, release)', 'plunger'], ['X · .', 'nudge (too much tilts the table)'], ['P · Esc', 'pause'], ['C', 'tilted, close-up or top-down camera'], ['S', 'sound'], ['H', 'this codex']].forEach(([k, what], i) => {
    heading(ctx, k, 668, 156 + i * 27, 15, '#fff3d6');
    line(ctx, what, 900, 156 + i * 27, 15);
  });
  panel(ctx, 640, 402, 560, 320);
  heading(ctx, 'HOUSE RULES', 668, 440, 22);
  [`${BALLS_PER_GAME} balls a game. Ball save ${BALL_SAVE} s at each launch.`, `Route and ramp multipliers stack up to ×${MULTIPLIER_CAP}.`, `The same shot twice within ${REPEAT_WINDOW} s pays half.`, 'Constellation progress carries from ball to ball.', 'End of ball pays ramps, targets and constellations', 'times the planet-lane bonus.', 'Practice starts are never written to records.'].forEach((t, i) => line(ctx, t, 668, 478 + i * 30, 16));
}

export function drawCodex(ctx, page, renderer, session, effects, time) {
  const bg = ctx.createRadialGradient(640, 300, 60, 640, 400, 780);
  bg.addColorStop(0, '#19204a');
  bg.addColorStop(1, '#05060f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.strokeStyle = withAlpha(C.brass, 0.6);
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 1260, 780);
  heading(ctx, 'OBSERVATORY CODEX', 40, 52, 30, '#fff3d6');
  CODEX_PAGES.forEach((name, i) => {
    const x = 560 + i * 200;
    panel(ctx, x, 24, 186, 40, i === page ? GOLD : C.brassLo);
    ctx.fillStyle = i === page ? GOLD : withAlpha(C.parchment, 0.65);
    ctx.font = font(15, '700');
    spacedText(ctx, `${i + 1} · ${name}`, x + 93, 50, 2);
  });
  if (page === 0) tablePlate(ctx, renderer, session, effects, time);
  else if (page === 1) skyPlate(ctx);
  else ledgerPlate(ctx);
  ctx.fillStyle = withAlpha(C.parchment, 0.7);
  ctx.font = font(13, '700');
  spacedText(ctx, '1 · 2 · 3 or ◀ ▶ turn the plate   ·   H or ESC close', 1240, 778, 1, 'right');
}
