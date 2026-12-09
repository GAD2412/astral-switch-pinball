// The Orrery dial: the right instrument. Score and ball, the Astral Switch's route on a big
// brass dial, the next shot in words, and the running multipliers and timers.

import { BALLS_PER_GAME, fmt } from '../rules/game-session.js';
import { MULTIPLIER_CAP } from '../rules/scoring.js';
import { SWITCH } from '../table/table-layout.js';
import { C, ROUTE_COLOR, brassGradient, font, glow, spacedText, withAlpha } from './palette.js';
import { panelFrame } from './star-atlas-panel.js';

export const HUD = { x: 962, y: 18, w: 300, h: 764 };

export function drawOrreryHud(ctx, session, time, records, guide) {
  const { x, y, w, h } = HUD;
  const cx = x + w / 2;
  ctx.save();
  panelFrame(ctx, x, y, w, h);
  drawMarquee(ctx, session, x + 12, y + 12, w - 24, 196, time, records);
  drawSwitchDial(ctx, session, cx, y + 316, 74, time);

  // Next shot.
  const goal = guide.goal;
  const reward = guide.primary ? guide.shots[guide.primary].reward : 0;
  const gy = y + 414;
  ctx.fillStyle = 'rgba(6,8,22,0.88)';
  ctx.strokeStyle = withAlpha(C.brass, 0.7);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x + 16, gy, w - 32, 92, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(10, '700');
  spacedText(ctx, 'NEXT SHOT', cx, gy + 19, 3);
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(goal.title.length > 16 ? 18 : 21, '700');
  spacedText(ctx, goal.title, cx, gy + 47, 1.5);
  ctx.fillStyle = withAlpha(C.brassHi, 0.9);
  ctx.font = font(13, '400');
  wrapText(ctx, reward ? `${goal.detail} · ${fmt(reward)}` : goal.detail, cx, gy + 72, w - 48, 15);

  // Multiplier and the running state, one line each.
  const my = gy + 128;
  const syz = Math.max(1, session.syzygy.routes.length + (session.syzygy.left > 0 ? 1 : 0));
  const rad = session.radiant > 0 ? 2 : 1;
  const total = Math.min(MULTIPLIER_CAP, syz * rad);
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(10, '700');
  spacedText(ctx, 'ROUTE MULTIPLIER', x + 26, my, 2.5, 'left');
  ctx.fillStyle = total > 1 ? C.solar : withAlpha(C.parchment, 0.45);
  ctx.font = font(30, '700');
  spacedText(ctx, `×${total}`, x + w - 26, my + 8, 1, 'right');

  let ty = my + 34;
  const bar = (label, left, max, color) => {
    ctx.fillStyle = color;
    ctx.font = font(11, '700');
    spacedText(ctx, label, x + 26, ty, 2, 'left');
    spacedText(ctx, `${Math.ceil(left)}s`, x + w - 26, ty, 1, 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 26, ty + 6, w - 52, 5);
    ctx.fillStyle = color;
    ctx.fillRect(x + 26, ty + 6, (w - 52) * Math.max(0, left / max), 5);
    ty += 30;
  };
  const flag = (label, color) => {
    ctx.fillStyle = color;
    ctx.font = font(12, '700');
    spacedText(ctx, label, cx, ty + 2, 2);
    ty += 24;
  };
  if (guide.combo && guide.combo.count > 0) bar(`COMBO ×${guide.combo.count + 1}`, guide.combo.left, 4.5, '#fff3d6');
  if (session.syzygy.left > 0 && session.syzygy.routes.length > 0) bar('SYZYGY', session.syzygy.left, 15, C.brassHi);
  if (session.radiant > 0) bar('RADIANT ×2', session.radiant, 20, C.solar);
  if (session.eclipse > 0) bar('ECLIPSE', session.eclipse, 25, C.rose);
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
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#1d1230');
  g.addColorStop(1, '#0a0716');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = brassGradient(ctx, x, y, x + w, y + h);
  ctx.lineWidth = 3;
  ctx.stroke();
  // Deco fan behind the score.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    ctx.fillStyle = i % 2 ? 'rgba(201,164,92,0.07)' : 'rgba(255,200,120,0.03)';
    ctx.beginPath();
    ctx.moveTo(cx, y + 110);
    ctx.arc(cx, y + 110, 170, a, a + Math.PI / 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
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
  // The latest event, large; otherwise the best score.
  ctx.strokeStyle = withAlpha(C.brass, 0.4);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 102);
  ctx.lineTo(x + w - 18, y + 102);
  ctx.stroke();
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
    spacedText(ctx, c.text, cx, y + 142, 2);
    ctx.shadowBlur = 0;
    if (c.sub) {
      ctx.fillStyle = withAlpha(C.parchment, 0.92);
      ctx.font = font(12, '400');
      wrapText(ctx, c.sub, cx, y + 168, w - 28, 14);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = withAlpha(C.brassHi, 0.5);
    ctx.font = font(15, '700');
    spacedText(ctx, 'THE LAST OBSERVATORY', cx, y + 142, 3);
    if (records?.best) {
      ctx.fillStyle = withAlpha(C.parchment, 0.5);
      ctx.font = font(11, '400');
      spacedText(ctx, `BEST ${fmt(records.best)}`, cx, y + 166, 1.5);
    }
  }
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
