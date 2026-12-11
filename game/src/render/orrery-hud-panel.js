// The Orrery dial: the right instrument. Score and ball, the Astral Switch's route on a big
// brass dial, the next shot in words, and the running multipliers and timers.

import { majorShotValue } from './shot-values.js';
import { CHOICE_TIME, LATCHES, SURGE_TIME } from '../rules/meridian.js';
import { BALLS_PER_GAME, fmt } from '../rules/game-session.js';
import { MULTIPLIER_CAP, SCORE, nextHouseRecord } from '../rules/scoring.js';
import { SWITCH } from '../table/table-layout.js';
import { C, ROUTE_COLOR, brassGradient, font, glow, spacedText, withAlpha } from './palette.js';
import { backglass } from './backglass-art.js';
import { panelFrame } from './star-atlas-panel.js';

export const HUD = { x: 962, y: 18, w: 300, h: 764 };

export function drawOrreryHud(ctx, session, time, records, guide) {
  const { x, y, w, h } = HUD;
  const cx = x + w / 2;
  ctx.save();
  panelFrame(ctx, x, y, w, h);
  drawMarquee(ctx, session, x + 12, y + 12, w - 24, 236, time, records);
  drawSwitchDial(ctx, session, cx, y + 324, 54, time);

  drawShotCard(ctx, session, guide, x + 16, y + 390, w - 32, 186, time);

  // Multiplier and the running state, one line each.
  const my = y + 598;
  const syz = Math.max(1, session.syzygy.routes.length + (session.syzygy.left > 0 ? 1 : 0));
  const rad = session.radiant > 0 ? 2 : 1;
  const total = Math.min(MULTIPLIER_CAP, syz * rad);
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(10, '700');
  spacedText(ctx, 'ROUTE MULTIPLIER', x + 26, my, 2.5, 'left');
  ctx.fillStyle = total > 1 ? C.solar : withAlpha(C.parchment, 0.45);
  ctx.font = font(30, '700');
  spacedText(ctx, `×${total}`, x + w - 26, my + 8, 1, 'right');

  let ty = my + 30;
  const bar = (label, left, max, color) => {
    ctx.fillStyle = color;
    ctx.font = font(11, '700');
    spacedText(ctx, label, x + 26, ty, 2, 'left');
    spacedText(ctx, `${Math.ceil(left)}s`, x + w - 26, ty, 1, 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 26, ty + 6, w - 52, 5);
    ctx.fillStyle = color;
    ctx.fillRect(x + 26, ty + 6, (w - 52) * Math.max(0, left / max), 5);
    ty += 26;
  };
  const flag = (label, color) => {
    ctx.fillStyle = color;
    ctx.font = font(12, '700');
    spacedText(ctx, label, cx, ty + 2, 2);
    ty += 20;
  };
  if (guide.combo && guide.combo.count > 0) bar(`COMBO ×${guide.combo.count + 1}`, guide.combo.left, 4.5, '#fff3d6');
  if (session.syzygy.left > 0 && session.syzygy.routes.length > 0) bar('SYZYGY', session.syzygy.left, 15, C.brassHi);
  if (session.radiant > 0) bar('RADIANT ×2', session.radiant, 20, C.solar);
  if (session.eclipse > 0) bar('ECLIPSE', session.eclipse, 25, C.rose);
  if (session.meridian.choosing()) bar('CHOOSE ◀ ▶', session.meridian.choice, CHOICE_TIME, '#fff3d6');
  if (session.meridian.surge > 0) bar('MERIDIAN SURGE', session.meridian.surge, SURGE_TIME, C.solar);
  if (session.ballSave > 0 && session.ballSaveArmed && session.interactive()) bar('BALL SAVE', session.ballSave, 12, C.lunar);
  if (session.multiball) flag(session.finale ? 'THE LAST OBSERVATORY' : 'TWIN MOON MULTIBALL', C.lunar);
  const locks = session.machine.cradle.length;
  if (!session.multiball && locks > 0) flag(`${locks} MOON${locks > 1 ? 'S' : ''} LOCKED`, C.lunar);
  if (session.kickback) flag('KICKBACK LIT', C.solar);

  ctx.fillStyle = withAlpha(C.parchment, 0.45);
  ctx.font = font(10, '400');
  spacedText(ctx, 'Z · M flippers   SPACE plunger   X · . nudge   P pause', cx, y + h - 22, 0.4);
  ctx.restore();
}

/** The marquee: the backglass of the cabinet. Score, balls, and the latest event in large type. */
function drawMarquee(ctx, session, x, y, w, h, time, records) {
  const cx = x + w / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  ctx.drawImage(backglass(w, h), x, y);
  ctx.restore();
  ctx.strokeStyle = brassGradient(ctx, x, y, x + w, y + h);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = withAlpha(C.parchment, 0.62);
  ctx.font = font(10, '700');
  spacedText(ctx, session.practice ? 'PRACTICE · NOT RECORDED' : session.demo ? 'DEMO PLAY · NOT RECORDED' : 'SCORE', cx, y + 22, 3);
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(fitScore(session.score), '700');
  ctx.shadowColor = withAlpha(C.solar, 0.8);
  ctx.shadowBlur = 16;
  spacedText(ctx, fmt(session.score), cx, y + 62, 1);
  ctx.shadowBlur = 0;
  // Ball pips and bonus.
  for (let i = 0; i < BALLS_PER_GAME; i++) {
    const px = cx - 58 + i * 18;
    const on = i + 1 === Math.min(session.ballNumber, BALLS_PER_GAME);
    const used = i + 1 < session.ballNumber;
    ctx.fillStyle = on ? '#f2f5fb' : used ? 'rgba(120,120,140,0.35)' : 'rgba(200,210,230,0.7)';
    ctx.beginPath();
    ctx.arc(px, y + 82, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (on) glow(ctx, px, y + 82, 14, '#dfe8ff', 0.6);
  }
  ctx.fillStyle = withAlpha(C.brassHi, 0.9);
  ctx.font = font(12, '700');
  spacedText(ctx, `BALL ${Math.min(session.ballNumber, BALLS_PER_GAME)}   ×${session.bonusX}`, cx + 34, y + 86, 1.2);
  drawTarget(ctx, session, cx, y + 108, w - 28);
  // The latest event, large; otherwise the best score.
  const c = session.callouts[session.callouts.length - 1];
  if (c) {
    const life = c.big ? 3.2 : 2.4;
    const a = Math.max(0, Math.min(1, c.t / 0.1, (life - c.t) / 0.4));
    ctx.globalAlpha = a;
    const pop = 1 + Math.max(0, 0.18 - c.t) * 1.6;
    ctx.fillStyle = c.color;
    ctx.shadowColor = c.color;
    ctx.shadowBlur = 18;
    let size = (c.big ? 26 : 21) * pop;
    ctx.font = font(size, '700');
    const width = ctx.measureText(c.text).width + c.text.length * 2;
    if (width > w - 24) size *= (w - 24) / width;
    ctx.font = font(Math.floor(size), '700');
    spacedText(ctx, c.text, cx, y + 196, 2);
    ctx.shadowBlur = 0;
    if (c.sub) {
      ctx.fillStyle = withAlpha(C.parchment, 0.92);
      ctx.font = font(12, '400');
      wrapText(ctx, c.sub, cx, y + 218, w - 28, 14);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = withAlpha(C.brassHi, 0.5);
    ctx.font = font(15, '700');
    spacedText(ctx, 'THE LAST OBSERVATORY', cx, y + 200, 3);
    if (records?.best) {
      ctx.fillStyle = withAlpha(C.parchment, 0.5);
      ctx.font = font(11, '400');
      spacedText(ctx, `BEST ${fmt(records.best)}`, cx, y + 222, 1.5);
    }
  }
}

/** The score to beat: the next house record above this game's score. */
function drawTarget(ctx, session, cx, y, w) {
  const next = nextHouseRecord(session.score);
  ctx.fillStyle = 'rgba(8,6,20,0.78)';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y - 14, w, 21, 5);
  ctx.fill();
  ctx.fillStyle = next ? C.solar : '#fff3c9';
  ctx.font = font(11, '700');
  spacedText(ctx, next ? `TO BEAT  ${next.name}  ${fmt(next.score)}` : 'EVERY HOUSE RECORD BEATEN', cx, y + 1, 0.4);
}

/** What each shot pays if made now; the shots the current goal wants are lit. */
function shotRows(session, guide) {
  const { shots } = guide;
  const lit = (id) => ['mission', 'lock', 'jackpot', 'super'].includes(shots[id].state);
  // The same sums the playfield tags show (see shot-values.js).
  const pays = (id) => (['jackpot', 'super'].includes(shots[id].state) ? shots[id].reward : majorShotValue(session, id));
  const md = session.meridian;
  const shut = !!(session.multiball || session.finale);
  const gate = shut ? ['MERIDIAN GATE', 'SHUT']
    : md.surge > 0 && md.charged ? ['GATE JACKPOT', fmt(shots.center.reward || md.pot)]
    : md.latches.size >= LATCHES ? ['MERIDIAN OPEN', fmt(SCORE.meridianEntry)]
      : ['MERIDIAN GATE', `${LATCHES - md.latches.size} SHOTS`];
  const route = guide.route.pending;
  return [
    [shots.orrery.state === 'lock' ? 'MOON LOCK' : 'ORRERY RAMP', fmt(pays('orrery')), lit('orrery')],
    ['TELESCOPE RAMP', fmt(pays('telescope')), lit('telescope')],
    ['EITHER ORBIT', fmt(pays('leftOrbit')), lit('leftOrbit') || lit('rightOrbit')],
    [...gate, !shut && (lit('center') || md.latches.size >= LATCHES)],
    [`${route.toUpperCase()} ROUTE`, fmt(SCORE.route[route]), false],
    ['COMET BANK', fmt(SCORE.dropBank), lit('comet')],
  ];
}

function drawShotCard(ctx, session, guide, x, y, w, h, time) {
  const cx = x + w / 2;
  const { goal } = guide;
  ctx.fillStyle = 'rgba(6,8,22,0.9)';
  ctx.strokeStyle = withAlpha(C.brass, 0.7);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(goal.title.length > 16 ? 16 : 19, '700');
  spacedText(ctx, goal.title, cx, y + 22, 1.2);
  ctx.fillStyle = withAlpha(C.brassHi, 0.92);
  ctx.font = font(12, '400');
  wrapText(ctx, goal.detail, cx, y + 39, w - 14, 13);
  ctx.fillStyle = withAlpha(C.parchment, 0.55);
  ctx.font = font(9, '700');
  spacedText(ctx, 'SHOT VALUES', cx, y + 68, 3);
  shotRows(session, guide).forEach(([label, value, lit], i) => {
    const ry = y + 85 + i * 19;
    if (lit) {
      ctx.fillStyle = withAlpha(C.solar, 0.16 + 0.07 * Math.sin(time * 5));
      ctx.fillRect(x + 5, ry - 13, w - 10, 18);
    }
    ctx.fillStyle = lit ? '#fff3c9' : withAlpha(C.parchment, 0.78);
    ctx.font = font(12.5, '700');
    spacedText(ctx, label, x + 11, ry, 0.2, 'left');
    ctx.fillStyle = lit ? C.solar : '#fff3d6';
    ctx.font = font(14, '700');
    spacedText(ctx, value, x + w - 11, ry, 0.2, 'right');
  });
}

function fitScore(score) {
  const digits = fmt(score).length;
  return digits > 11 ? 32 : digits > 9 ? 36 : 40;
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      spacedText(ctx, line, cx, yy, 0.3);
      line = w;
      yy += lineH;
    } else line = test;
  }
  if (line) spacedText(ctx, line, cx, yy, 0.3);
}

function drawSwitchDial(ctx, session, cx, cy, r, time) {
  const sw = session.machine.switch;
  const pending = sw.pendingRoute();
  ctx.save();
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(11, '700');
  spacedText(ctx, 'THE ASTRAL SWITCH', cx, cy - r - 14, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 6, r, 0, Math.PI * 2);
  ctx.fill();
  const face = ctx.createRadialGradient(cx - 20, cy - 26, 6, cx, cy, r);
  face.addColorStop(0, '#2c2250');
  face.addColorStop(1, '#0a0618');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = brassGradient(ctx, cx - r, cy - r, cx + r, cy + r);
  ctx.lineWidth = 8;
  ctx.stroke();
  // Three sectors, one per route, placed where the table's exits are.
  for (const route of SWITCH.order) {
    const a = (SWITCH.exits[route] * Math.PI) / 180;
    const on = route === sw.route;
    const col = ROUTE_COLOR[route];
    ctx.strokeStyle = on ? col : withAlpha(col, 0.28);
    ctx.lineWidth = on ? 12 : 8;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 16, a - 0.42, a + 0.42);
    ctx.stroke();
    if (on) glow(ctx, cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16), 34, col, 0.6 + 0.2 * Math.sin(time * 5));
    ctx.fillStyle = on ? col : withAlpha(col, 0.55);
    ctx.font = font(on ? 12 : 10, '700');
    ctx.textBaseline = 'middle';
    spacedText(ctx, route.toUpperCase(), cx + Math.cos(a) * (r + 2) * 0.62, cy + Math.sin(a) * (r + 2) * 0.62 + (route === 'deep' ? 6 : 0), 1.2);
    ctx.textBaseline = 'alphabetic';
  }
  if (pending !== sw.route) {
    const a = (SWITCH.exits[pending] * Math.PI) / 180;
    ctx.strokeStyle = withAlpha(ROUTE_COLOR[pending], 0.5 + 0.5 * Math.sin(time * 12));
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, a - 0.42, a + 0.42);
    ctx.stroke();
  }
  // Pointer.
  const aim = (sw.aim * Math.PI) / 180;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(aim);
  ctx.fillStyle = brassGradient(ctx, -10, -10, r, 10);
  ctx.beginPath();
  ctx.moveTo(r - 26, 0);
  ctx.lineTo(-14, -9);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = C.brassHi;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
