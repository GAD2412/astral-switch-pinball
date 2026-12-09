// Title, pause and game-over curtains, drawn over the live table.

import { fmt } from '../rules/game-session.js';
import { C, font, glow, spacedText, star, withAlpha } from './palette.js';

const CX = 640;

function veil(ctx, a) {
  ctx.fillStyle = `rgba(4,5,14,${a})`;
  ctx.fillRect(0, 0, 1280, 800);
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,8,24,0.92)';
  ctx.strokeStyle = C.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = withAlpha(C.brass, 0.3);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 10);
  ctx.stroke();
}

export function drawTitle(ctx, time, records, choice) {
  veil(ctx, 0.55);
  const y0 = 150;
  card(ctx, CX - 300, y0, 600, 500);
  glow(ctx, CX, y0 + 70, 180, C.solar, 0.25);
  ctx.fillStyle = withAlpha(C.parchment, 0.7);
  ctx.font = font(13, '700');
  spacedText(ctx, 'A STRATEGIC ADVENTURE PINBALL', CX, y0 + 44, 5);
  ctx.fillStyle = '#fff3d6';
  ctx.shadowColor = withAlpha(C.solar, 0.8);
  ctx.shadowBlur = 24;
  ctx.font = font(58, '700');
  spacedText(ctx, 'ASTRAL SWITCH', CX, y0 + 108, 6);
  ctx.shadowBlur = 0;
  ctx.fillStyle = C.brassHi;
  ctx.font = font(18, '600');
  spacedText(ctx, 'THE LAST OBSERVATORY', CX, y0 + 140, 8);
  ctx.fillStyle = withAlpha(C.parchment, 0.85);
  ctx.font = font(14, '400');
  const lines = [
    'The observatory has lost five constellations.',
    'Shoot the Orrery Ramp: the Astral Switch sends the ball down',
    'one of three routes. SOLAR feeds your flipper, LUNAR locks a moon,',
    'DEEP loops the dome for the big value. Turn it with the ALIGN targets.',
    'Chain three different routes for a SYZYGY. Restore all five',
    'constellations to open the dome for the finale.',
  ];
  lines.forEach((l, i) => spacedText(ctx, l, CX, y0 + 184 + i * 21, 0.3));
  const blink = 0.55 + 0.45 * Math.sin(time * 4);
  ctx.fillStyle = withAlpha('#fff3d6', blink);
  ctx.font = font(20, '700');
  spacedText(ctx, 'PRESS ENTER OR SPACE TO PLAY', CX, y0 + 340, 4);
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(12, '400');
  spacedText(ctx, 'PRACTICE STARTS (not recorded):', CX, y0 + 378, 2);
  const options = [['1', 'TWIN MOONS'], ['2', 'ECLIPSE'], ['3', 'FINALE']];
  options.forEach(([k, label], i) => {
    const x = CX - 170 + i * 170;
    ctx.fillStyle = choice === i + 1 ? C.solar : withAlpha(C.brassHi, 0.85);
    ctx.font = font(13, '700');
    spacedText(ctx, `${k} · ${label}`, x, y0 + 402, 1.5);
  });
  ctx.fillStyle = withAlpha(C.parchment, 0.55);
  ctx.font = font(12, '400');
  spacedText(ctx, 'Z / LEFT SHIFT and M / RIGHT SHIFT flip  ·  SPACE plunges  ·  X / . nudge', CX, y0 + 440, 0.6);
  if (records.list.length) {
    ctx.fillStyle = withAlpha(C.brassHi, 0.75);
    ctx.font = font(12, '700');
    spacedText(ctx, `HIGH SCORE  ${fmt(records.list[0].score)}`, CX, y0 + 470, 2);
  }
}

export function drawPause(ctx) {
  veil(ctx, 0.5);
  card(ctx, CX - 180, 330, 360, 120);
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(30, '700');
  spacedText(ctx, 'PAUSED', CX, 388, 8);
  ctx.fillStyle = withAlpha(C.parchment, 0.7);
  ctx.font = font(13, '400');
  spacedText(ctx, 'P to resume  ·  ESC to quit to the title', CX, 420, 1);
}

export function drawGameOver(ctx, session, records, time, isRecord) {
  veil(ctx, 0.6);
  card(ctx, CX - 260, 170, 520, 460);
  ctx.fillStyle = withAlpha(C.parchment, 0.65);
  ctx.font = font(13, '700');
  spacedText(ctx, 'THE DOME CLOSES', CX, 216, 6);
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(48, '700');
  ctx.shadowColor = withAlpha(C.solar, 0.8);
  ctx.shadowBlur = 18;
  spacedText(ctx, fmt(session.score), CX, 278, 2);
  ctx.shadowBlur = 0;
  if (session.practice) {
    ctx.fillStyle = C.lunar;
    ctx.font = font(13, '700');
    spacedText(ctx, 'PRACTICE GAME · NOT RECORDED', CX, 308, 2);
  } else if (isRecord) {
    ctx.fillStyle = withAlpha(C.solar, 0.6 + 0.4 * Math.sin(time * 6));
    ctx.font = font(15, '700');
    spacedText(ctx, 'A NEW RECORD FOR THE ATLAS', CX, 308, 3);
  }
  const restored = session.progress.restoredCount();
  ctx.fillStyle = C.brassHi;
  ctx.font = font(14, '600');
  spacedText(ctx, `${restored} of 5 constellations restored`, CX, 342, 1);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < restored ? '#fff3d6' : 'rgba(150,160,210,0.3)';
    star(ctx, CX - 80 + i * 40, 370, 9, 5, 0.45);
    ctx.fill();
  }
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(12, '700');
  spacedText(ctx, 'OBSERVATORY RECORDS', CX, 418, 3);
  records.list.slice(0, 5).forEach((r, i) => {
    const mine = r.score === session.score && isRecord;
    ctx.fillStyle = mine ? C.solar : withAlpha(C.parchment, 0.85);
    ctx.font = font(14, mine ? '700' : '400');
    spacedText(ctx, `${i + 1}.`, CX - 150, 446 + i * 24, 0, 'left');
    spacedText(ctx, fmt(r.score), CX + 30, 446 + i * 24, 1, 'right');
    spacedText(ctx, `${r.stars}★  ${r.date}`, CX + 60, 446 + i * 24, 0.5, 'left');
  });
  ctx.fillStyle = withAlpha('#fff3d6', 0.55 + 0.45 * Math.sin(time * 4));
  ctx.font = font(15, '700');
  spacedText(ctx, 'ENTER to play again  ·  ESC for the title', CX, 600, 2);
}
