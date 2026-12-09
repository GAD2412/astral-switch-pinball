// Title, pause and game-over curtains, drawn over the live table.

import { CONSTELLATIONS } from '../rules/constellations.js';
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

const FINALE_STAGE = ['not reached', 'begun', 'aligned', 'sky restored', 'dome opened', 'WON'];

/**
 * The results: the observatory's log of this game. Score and personal best, the constellations this
 * game restored with the gift each one gave, what was achieved, the lifetime Atlas, and the next
 * constellation to chase. Every number is the session's own tally or the stored records.
 */
export function drawGameOver(ctx, session, records, time, isRecord) {
  const t = session.tally;
  veil(ctx, 0.62);
  const x0 = CX - 380;
  const y0 = 110;
  card(ctx, x0, y0, 760, 580);
  const won = t.finale >= 5;
  ctx.fillStyle = withAlpha(won ? '#fff3c9' : C.parchment, 0.75);
  ctx.font = font(13, '700');
  spacedText(ctx, won ? 'THE SKY IS RESTORED' : 'THE DOME CLOSES', CX, y0 + 40, 6);
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(50, '700');
  ctx.shadowColor = withAlpha(C.solar, 0.8);
  ctx.shadowBlur = 18;
  spacedText(ctx, fmt(session.score), CX, y0 + 98, 2);
  ctx.shadowBlur = 0;
  ctx.font = font(14, '700');
  if (session.practice || session.demo) {
    ctx.fillStyle = C.lunar;
    spacedText(ctx, session.demo ? 'DEMO PLAY · NOT RECORDED' : 'PRACTICE GAME · NOT RECORDED', CX, y0 + 128, 2);
  } else if (isRecord && records.best === session.score) {
    ctx.fillStyle = withAlpha(C.solar, 0.6 + 0.4 * Math.sin(time * 6));
    spacedText(ctx, 'NEW PERSONAL BEST', CX, y0 + 128, 3);
  } else {
    ctx.fillStyle = withAlpha(C.parchment, 0.7);
    spacedText(ctx, `PERSONAL BEST ${fmt(records.best)}${isRecord ? '  ·  INTO THE TOP FIVE' : ''}`, CX, y0 + 128, 1.5);
  }

  // The five constellations: restored this game in full colour with their gift, the rest dark.
  CONSTELLATIONS.forEach((c, i) => {
    const cx = x0 + 96 + i * 142;
    const cy = y0 + 182;
    const on = t.restored.has(c.id);
    if (on) glow(ctx, cx, cy, 34, c.color, 0.7);
    ctx.fillStyle = on ? c.color : 'rgba(140,150,200,0.25)';
    star(ctx, cx, cy, 15, 5, 0.45);
    ctx.fill();
    ctx.fillStyle = on ? '#fff3d6' : withAlpha(C.parchment, 0.4);
    ctx.font = font(11, '700');
    spacedText(ctx, c.name.replace(/^THE /, ''), cx, cy + 34, 1);
    ctx.fillStyle = on ? withAlpha(c.color, 0.95) : withAlpha(C.parchment, 0.3);
    ctx.font = font(9, '600');
    spacedText(ctx, on ? c.gift : 'not restored', cx, cy + 50, 0.2);
  });

  // This game's log.
  const rows = [
    ['BEST COMBO', `×${t.bestCombo}`], ['MAJOR SHOTS', t.shots], ['MULTIBALLS', t.multiballs], ['SYZYGIES', t.syzygies],
    ['JACKPOTS', t.jackpots], ['SUPER JACKPOTS', t.supers], ['FINALE', FINALE_STAGE[t.finale]], ['CONSTELLATIONS', `${t.restored.size} of 5`],
  ];
  ctx.fillStyle = withAlpha(C.brassHi, 0.85);
  ctx.font = font(11, '700');
  spacedText(ctx, 'THIS GAME', x0 + 200, y0 + 278, 3);
  rows.forEach(([k, v], i) => {
    const ry = y0 + 306 + i * 24;
    ctx.fillStyle = withAlpha(C.parchment, 0.6);
    ctx.font = font(12, '600');
    spacedText(ctx, k, x0 + 60, ry, 1.2, 'left');
    ctx.fillStyle = '#fff3d6';
    ctx.font = font(15, '700');
    spacedText(ctx, String(v), x0 + 340, ry, 0.5, 'right');
  });

  // The lifetime Atlas and the records.
  const a = records.atlas;
  const rx = x0 + 420;
  ctx.fillStyle = withAlpha(C.brassHi, 0.85);
  ctx.font = font(11, '700');
  spacedText(ctx, 'THE OBSERVATORY ATLAS', rx + 140, y0 + 278, 3);
  ctx.fillStyle = withAlpha(C.parchment, 0.75);
  ctx.font = font(12, '400');
  spacedText(ctx, session.demo ? 'kept on this machine from your own games' : `${a.games} games · best combo ×${a.bestCombo} · ${a.jackpots} jackpots · ${a.finales} finales won`, rx + 140, y0 + 302, 0.3);
  CONSTELLATIONS.forEach((c, i) => {
    const n = a.restored[c.id] ?? 0;
    const bx = rx + 20 + i * 56;
    ctx.fillStyle = n ? c.color : 'rgba(140,150,200,0.25)';
    star(ctx, bx + 10, y0 + 326, 7, 5, 0.45);
    ctx.fill();
    ctx.fillStyle = withAlpha(C.parchment, 0.8);
    ctx.font = font(11, '700');
    spacedText(ctx, `×${n}`, bx + 22, y0 + 330, 0, 'left');
  });
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(11, '700');
  spacedText(ctx, 'RECORDS', rx + 140, y0 + 370, 3);
  records.list.slice(0, 5).forEach((r, i) => {
    const mine = r.score === session.score && isRecord;
    ctx.fillStyle = mine ? C.solar : withAlpha(C.parchment, 0.85);
    ctx.font = font(13, mine ? '700' : '400');
    spacedText(ctx, `${i + 1}.`, rx + 40, y0 + 394 + i * 21, 0, 'left');
    spacedText(ctx, fmt(r.score), rx + 190, y0 + 394 + i * 21, 1, 'right');
    spacedText(ctx, `${r.stars}★  ${r.date}`, rx + 206, y0 + 394 + i * 21, 0.4, 'left');
  });

  // The reason to go again: the first constellation this game left dark.
  const next = CONSTELLATIONS.find((c) => !t.restored.has(c.id));
  ctx.fillStyle = withAlpha(next ? next.color : '#fff3c9', 0.95);
  ctx.font = font(14, '700');
  spacedText(ctx, next ? `NEXT SKY: restore ${next.name} — ${next.hint}` : 'Every constellation restored: open the dome again', CX, y0 + 520, 0.8);
  ctx.fillStyle = withAlpha('#fff3d6', 0.55 + 0.45 * Math.sin(time * 4));
  ctx.font = font(15, '700');
  spacedText(ctx, 'ENTER to play again  ·  ESC for the title', CX, y0 + 554, 2);
}
