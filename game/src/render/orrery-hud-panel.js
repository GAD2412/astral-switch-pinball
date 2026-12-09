// The Orrery dial: the right instrument. Score and ball, the Astral Switch's route on a big
// brass dial, the next shot in words, and the running multipliers and timers.

import { BALLS_PER_GAME, fmt } from '../rules/game-session.js';
import { MULTIPLIER_CAP } from '../rules/scoring.js';
import { SWITCH } from '../table/table-layout.js';
import { C, ROUTE_COLOR, brassGradient, font, glow, spacedText, withAlpha } from './palette.js';
import { panelFrame } from './star-atlas-panel.js';

export const HUD = { x: 962, y: 18, w: 300, h: 764 };

export function drawOrreryHud(ctx, session, time, records) {
  const { x, y, w, h } = HUD;
  const cx = x + w / 2;
  ctx.save();
  panelFrame(ctx, x, y, w, h);

  // Score.
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(11, '700');
  spacedText(ctx, session.practice ? 'PRACTICE · NOT RECORDED' : session.demo ? 'DEMO PLAY · NOT RECORDED' : 'SCORE', cx, y + 34, 3);
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(fitScore(session.score), '700');
  ctx.shadowColor = withAlpha(C.solar, 0.7);
  ctx.shadowBlur = 14;
  spacedText(ctx, fmt(session.score), cx, y + 74, 1);
  ctx.shadowBlur = 0;
  ctx.fillStyle = withAlpha(C.brassHi, 0.85);
  ctx.font = font(12, '700');
  const balls = `BALL ${Math.min(session.ballNumber, BALLS_PER_GAME)} / ${BALLS_PER_GAME}`;
  spacedText(ctx, `${balls}   ·   BONUS ×${session.bonusX}`, cx, y + 98, 1.5);
  if (records?.best) {
    ctx.fillStyle = withAlpha(C.parchment, 0.45);
    ctx.font = font(10, '400');
    spacedText(ctx, `BEST ${fmt(records.best)}`, cx, y + 116, 1.5);
  }

  drawSwitchDial(ctx, session, cx, y + 238, 92, time);

  // Next shot.
  const goal = session.nextGoal();
  const gy = y + 362;
  ctx.fillStyle = 'rgba(6,8,22,0.85)';
  ctx.strokeStyle = withAlpha(C.brass, 0.6);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 16, gy, w - 32, 84, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = withAlpha(C.parchment, 0.55);
  ctx.font = font(10, '700');
  spacedText(ctx, 'NEXT SHOT', cx, gy + 20, 3);
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(17, '700');
  spacedText(ctx, goal.title, cx, gy + 46, 1.5);
  ctx.fillStyle = withAlpha(C.brassHi, 0.85);
  ctx.font = font(12, '400');
  wrapText(ctx, goal.detail, cx, gy + 68, w - 48, 14);

  // Multipliers.
  const my = gy + 112;
  const syz = Math.max(1, session.syzygy.routes.length + (session.syzygy.left > 0 ? 1 : 0));
  const rad = session.radiant > 0 ? 2 : 1;
  const total = Math.min(MULTIPLIER_CAP, syz * rad);
  ctx.fillStyle = withAlpha(C.parchment, 0.55);
  ctx.font = font(10, '700');
  spacedText(ctx, 'ROUTE MULTIPLIER', cx, my, 3);
  ctx.fillStyle = total > 1 ? C.solar : withAlpha(C.parchment, 0.4);
  ctx.font = font(34, '700');
  spacedText(ctx, `×${total}`, cx, my + 38, 1);
  ctx.fillStyle = withAlpha(C.parchment, 0.5);
  ctx.font = font(10, '400');
  spacedText(ctx, `syzygy ×${syz}  ·  radiant ×${rad}  ·  cap ×${MULTIPLIER_CAP}`, cx, my + 56, 0.5);

  // Event timers.
  let ty = my + 82;
  const bar = (label, left, max, color) => {
    ctx.fillStyle = color;
    ctx.font = font(10, '700');
    spacedText(ctx, label, x + 24, ty, 2, 'left');
    spacedText(ctx, `${Math.ceil(left)}s`, x + w - 24, ty, 1, 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 24, ty + 6, w - 48, 5);
    ctx.fillStyle = color;
    ctx.fillRect(x + 24, ty + 6, (w - 48) * Math.max(0, left / max), 5);
    ty += 30;
  };
  if (session.radiant > 0) bar('RADIANT ×2', session.radiant, 20, C.solar);
  if (session.eclipse > 0) bar('ECLIPSE', session.eclipse, 25, C.rose);
  if (session.ballSave > 0 && session.ballSaveArmed && session.interactive()) bar('BALL SAVE', session.ballSave, 10, C.lunar);
  if (session.multiball) {
    ctx.fillStyle = C.lunar;
    ctx.font = font(13, '700');
    spacedText(ctx, session.finale ? 'THE LAST OBSERVATORY' : 'TWIN MOON MULTIBALL', cx, ty + 4, 2);
    ty += 26;
  }
  const locks = session.machine.cradle.length;
  if (!session.multiball && locks > 0) {
    ctx.fillStyle = C.lunar;
    ctx.font = font(12, '700');
    spacedText(ctx, `${locks} MOON${locks > 1 ? 'S' : ''} LOCKED`, cx, ty + 4, 2);
  }

  // Controls.
  ctx.fillStyle = withAlpha(C.parchment, 0.42);
  ctx.font = font(10, '400');
  const lines = ['Z / ⇧ left flipper   ·   M / ⇧ right flipper', 'SPACE hold to pull the plunger', 'X / . nudge   ·   P pause   ·   S sound'];
  lines.forEach((l, i) => spacedText(ctx, l, cx, y + h - 46 + i * 14, 0.4));
  ctx.restore();
}

function fitScore(score) {
  const digits = fmt(score).length;
  return digits > 11 ? 28 : digits > 9 ? 32 : 36;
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
  spacedText(ctx, 'THE ASTRAL SWITCH', cx, cy - r - 18, 3);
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
    ctx.font = font(on ? 13 : 11, '700');
    ctx.textBaseline = 'middle';
    spacedText(ctx, route.toUpperCase(), cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46), 1.5);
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
