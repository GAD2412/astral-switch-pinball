// The Meridian Gate's artwork, drawn from the mechanism's own state: the enamel meridian dial
// above the lane, three latch lamps that fill as shots draw them, two brass door leaves that slide
// back as the colliders do, the cradle's armillary ring, the two return rails, and the course plate
// while a ball waits for a choice.

import { LATCHES, CHOICE_TIME, STABILIZE_SAVE } from '../rules/meridian.js';
import { SCORE, formatScore as fmt } from '../rules/scoring.js';
import { MERIDIAN } from '../table/table-layout.js';
import { C, font, glow, spacedText, withAlpha } from './palette.js';

const [CX, CY] = MERIDIAN.cradle;
const ENAMEL = '#0f5f6e';
const GOLD = '#ffd65a';

function path(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

/** One brass wire pair along a return rail: faint when idle, lit while the ball rides it. */
function rail(ctx, line, color, lit, time) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path(ctx, line);
  ctx.strokeStyle = withAlpha(color, lit ? 0.5 : 0.16);
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = withAlpha('#0a0814', lit ? 0.7 : 0.45);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.setLineDash([2, 11]);
  ctx.lineDashOffset = lit ? -time * 90 : 0;
  ctx.strokeStyle = withAlpha(color, lit ? 1 : 0.55);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/** The dial the lane passes through: enamel, an engraved meridian line with degree ticks, a plate. */
function dial(ctx, awake) {
  ctx.save();
  const g = ctx.createRadialGradient(CX, CY, 6, CX, CY, 50);
  g.addColorStop(0, awake ? '#1f93a6' : ENAMEL);
  g.addColorStop(1, '#07222c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(CX - 31, CY + 38);
  ctx.lineTo(CX - 34, CY - 6);
  ctx.arc(CX, CY - 6, 34, Math.PI, 0);
  ctx.lineTo(CX + 31, CY + 38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = C.brass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = withAlpha(C.brassHi, 0.8);
  ctx.lineWidth = 1;
  for (let a = 180; a <= 360; a += 15) {
    const r = (a * Math.PI) / 180;
    const inner = a % 45 === 0 ? 24 : 28;
    ctx.beginPath();
    ctx.moveTo(CX + Math.cos(r) * inner, CY - 6 + Math.sin(r) * inner);
    ctx.lineTo(CX + Math.cos(r) * 32, CY - 6 + Math.sin(r) * 32);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(CX, CY - 38);
  ctx.lineTo(CX, MERIDIAN.peak[1]);
  ctx.stroke();
  ctx.fillStyle = 'rgba(6,8,18,0.92)';
  ctx.beginPath();
  ctx.roundRect(CX - 33, CY - 62, 66, 15, 3);
  ctx.fill();
  ctx.strokeStyle = C.brass;
  ctx.stroke();
  ctx.fillStyle = awake ? GOLD : C.parchment;
  ctx.font = font(10, '700');
  spacedText(ctx, 'MERIDIAN', CX, CY - 51, 1.5);
  ctx.restore();
}

/** The armillary cradle: three crossed hoops that turn while the gate works. */
function cradle(ctx, turn, glowing) {
  ctx.save();
  ctx.translate(CX, CY);
  if (glowing) glow(ctx, 0, 0, 30, GOLD, 0.8);
  ctx.strokeStyle = C.brassHi;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 6, turn + (i * Math.PI) / 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Three latch lamps across the foot of the dial. */
function latches(ctx, drawn, time, still) {
  for (let i = 0; i < LATCHES; i++) {
    const x = CX + (i - 1) * 17;
    const y = CY + 27;
    const on = i < drawn;
    if (on) glow(ctx, x, y, 13, GOLD, still ? 0.8 : 0.65 + 0.2 * Math.sin(time * 6 + i));
    ctx.fillStyle = on ? GOLD : '#101623';
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** Each leaf slides back into its hinge as the gate swings open. */
function doors(ctx, swing) {
  const [px, py] = MERIDIAN.peak;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [side, [hx, hy]] of [[-1, MERIDIAN.hingeL], [1, MERIDIAN.hingeR]]) {
    const x = hx + side * MERIDIAN.spread * swing;
    const k = 1 - 0.86 * swing;
    const ex = x + (px - hx) * k;
    const ey = hy + (py - hy) * k;
    ctx.strokeStyle = '#3a2408';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, hy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = '#f0c869';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(x, hy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Floor layer: dial, latches, cradle, rails and doors. */
export function drawMeridian(ctx, session, time, still) {
  const md = session.meridian;
  const gate = session.machine.meridian;
  const open = gate.swing;
  const riding = gate.ride?.route;
  rail(ctx, MERIDIAN.rails.stabilize.line, '#9fd3ff', riding === 'stabilize', time);
  rail(ctx, MERIDIAN.rails.surge.line, '#ffb547', riding === 'surge', time);
  dial(ctx, open > 0 || !!gate.ball);
  latches(ctx, md.surge > 0 ? (md.charged ? LATCHES : 0) : open > 0 || gate.ball ? LATCHES : md.latches.size, time, still);
  cradle(ctx, still ? 0.4 : open * 3 + (gate.ball ? time * 6 : 0), !!gate.held);
  if (open > 0) {
    // The open threshold: a lit lane and chevrons running up into the cradle.
    glow(ctx, CX, MERIDIAN.peak[1], 34, md.surge > 0 ? '#ffb547' : GOLD, 0.7 * open);
    ctx.save();
    ctx.strokeStyle = withAlpha(GOLD, open);
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const phase = still ? i / 3 : (time * 1.4 + i / 3) % 1;
      const y = 408 - phase * 36;
      ctx.beginPath();
      ctx.moveTo(CX - 9, y + 6);
      ctx.lineTo(CX, y - 2);
      ctx.lineTo(CX + 9, y + 6);
      ctx.stroke();
    }
    ctx.restore();
  }
  doors(ctx, open);
}

/** Above the table art: the course plate and its countdown while a ball waits in the cradle. */
export function drawMeridianChoice(ctx, session) {
  const md = session.meridian;
  if (!md.choosing()) return;
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.beginPath();
  ctx.arc(CX, CY, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (md.choice / CHOICE_TIME));
  ctx.stroke();
  // What each course gives, so the choice is a real one: safety against a bigger prize.
  const courses = [
    [CX - 90, '◀ STABILIZE', ['safe return down the left', `${STABILIZE_SAVE} s ball save · kickback`], '#9fd3ff'],
    [CX + 90, 'SURGE ▶', [`jackpot ${fmt(SCORE.meridianJackpot)} up to ${fmt(SCORE.meridianPotMax)}`, 'no save · win it back'], '#ffb547'],
  ];
  for (const [x, title, lines, color] of courses) {
    ctx.fillStyle = 'rgba(6,8,18,0.95)';
    ctx.beginPath();
    ctx.roundRect(x - 84, 424, 168, 58, 7);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = font(15, '700');
    spacedText(ctx, title, x, 441, 1);
    ctx.fillStyle = C.parchment;
    ctx.font = font(10, '700');
    lines.forEach((l, i) => spacedText(ctx, l, x, 457 + i * 14, 0.2));
  }
  ctx.restore();
}
