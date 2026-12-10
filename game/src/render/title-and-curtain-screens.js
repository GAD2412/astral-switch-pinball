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
  spacedText(ctx, 'PRESS ENTER OR SPACE TO PLAY', CX, y0 + 332, 4);
  ctx.fillStyle = '#ffd65a';
  ctx.font = font(14, '700');
  spacedText(ctx, 'H · OBSERVATORY CODEX (the table, the missions, the points)', CX, y0 + 356, 1);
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
  spacedText(ctx, 'P resume  ·  H codex  ·  ESC quit to title', CX, 420, 1);
}

const FINALE_STAGE = ['not reached', 'begun', 'aligned', 'sky restored', 'dome opened', 'WON'];

/** Seeded stars for the results sky: the same sky every time, so the screen never flickers. */
const SKY = (() => {
  let a = 77;
  const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: 150 }, () => ({ x: r() * 1280, y: r() * 800, s: 0.5 + r() * 1.5, p: r() * 6.28 }));
})();

function resultsSky(ctx, time, won) {
  const bg = ctx.createRadialGradient(640, 330, 40, 640, 330, 760);
  bg.addColorStop(0, won ? '#241a46' : '#141a3e');
  bg.addColorStop(0.55, '#0b0f28');
  bg.addColorStop(1, '#04050e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  for (const t of SKY) {
    ctx.fillStyle = `rgba(255,244,214,${0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.3 + t.p))})`;
    ctx.fillRect(t.x, t.y, t.s, t.s);
  }
  // The dome: a brass arch and fanned Art Deco rays from the apex.
  ctx.save();
  ctx.translate(640, 60);
  for (let i = -9; i <= 9; i++) {
    const a = Math.PI / 2 + i * 0.11;
    ctx.strokeStyle = withAlpha(C.brassHi, won ? 0.1 : 0.05);
    ctx.lineWidth = i % 3 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 120, Math.sin(a) * 120);
    ctx.lineTo(Math.cos(a) * 760, Math.sin(a) * 760);
    ctx.stroke();
  }
  ctx.restore();
  for (const [r, a] of [[610, 0.55], [622, 0.25]]) {
    ctx.strokeStyle = withAlpha(C.brass, a);
    ctx.lineWidth = r === 610 ? 3 : 1;
    ctx.beginPath();
    ctx.ellipse(640, 700, r, 640, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = withAlpha(C.brass, 0.5);
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 1252, 772);
  ctx.strokeStyle = withAlpha(C.brass, 0.2);
  ctx.strokeRect(22, 22, 1236, 756);
}

/** One constellation of the results: lit with its own stars and lines when this game restored it. */
function resultsPlate(ctx, c, on, laps, cx, y, time, i) {
  const w = 218;
  const h = 196;
  const x = cx - w / 2;
  ctx.fillStyle = on ? 'rgba(18,14,44,0.92)' : 'rgba(10,10,28,0.88)';
  ctx.strokeStyle = on ? c.color : withAlpha(C.brass, 0.4);
  ctx.lineWidth = on ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  if (on) {
    glow(ctx, cx, y + 70, 120, c.color, 0.28 + 0.08 * Math.sin(time * 2 + i));
    ctx.strokeStyle = withAlpha(c.color, 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 9);
    ctx.stroke();
  }
  const pos = c.stars.map(([sx, sy]) => [x + 26 + sx * (w - 52), y + 24 + sy * 92]);
  for (const [a, b] of c.lines) {
    ctx.strokeStyle = on ? withAlpha(c.color, 0.95) : 'rgba(160,170,220,0.2)';
    ctx.lineWidth = on ? 2.5 : 1;
    ctx.setLineDash(on ? [] : [3, 5]);
    ctx.beginPath();
    ctx.moveTo(pos[a][0], pos[a][1]);
    ctx.lineTo(pos[b][0], pos[b][1]);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  pos.forEach(([sx, sy], k) => {
    if (on) glow(ctx, sx, sy, 20, c.color, 0.75 + 0.2 * Math.sin(time * 3 + k + i));
    ctx.fillStyle = on ? '#fffbe9' : 'rgba(150,160,210,0.4)';
    star(ctx, sx, sy, on ? 7 : 4, 4, 0.35);
    ctx.fill();
  });
  ctx.fillStyle = on ? '#fff3d6' : withAlpha(C.parchment, 0.55);
  ctx.font = font(14, '700');
  spacedText(ctx, c.name, cx, y + 146, 1.2);
  ctx.fillStyle = on ? c.color : withAlpha(C.parchment, 0.5);
  ctx.font = font(12, '700');
  spacedText(ctx, on ? `✦ ${c.gift}${laps > 1 ? `  ·  RESTORED ×${laps}` : ''}` : 'NOT RESTORED THIS GAME', cx, y + 172, 0.6);
}

function resultsPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,8,26,0.9)';
  ctx.strokeStyle = withAlpha(C.brass, 0.7);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

/**
 * The results: a celebration of this game, built only from the session's own tally, so it can never
 * disagree with what was played. It covers the table completely (the live Star Atlas keeps
 * counting the NEXT sky after a finale, so showing it behind this card would contradict the card).
 * Lifetime records and the Atlas appear only for real games; demo and practice games say so.
 */
export function drawGameOver(ctx, session, records, time, isRecord) {
  const t = session.tally;
  const won = t.finale >= 5;
  const demo = session.demo || session.practice;
  resultsSky(ctx, time, won);

  ctx.fillStyle = withAlpha(C.brassHi, 0.85);
  ctx.font = font(14, '700');
  spacedText(ctx, 'ASTRAL SWITCH  ·  THE LAST OBSERVATORY', CX, 64, 7);
  ctx.fillStyle = won ? '#fff3c9' : '#e9dcc0';
  ctx.font = font(48, '700');
  ctx.shadowColor = withAlpha(won ? C.solar : C.lunar, 0.9);
  ctx.shadowBlur = 22;
  spacedText(ctx, won ? 'THE SKY IS RESTORED' : 'THE DOME CLOSES', CX, 124, 7);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3d6';
  ctx.font = font(54, '700');
  spacedText(ctx, fmt(session.score), CX, 192, 2);
  ctx.font = font(14, '700');
  if (demo) {
    ctx.fillStyle = C.lunar;
    spacedText(ctx, session.demo ? 'DEMO PLAY  ·  NOT RECORDED' : 'PRACTICE GAME  ·  NOT RECORDED', CX, 220, 3);
  } else if (isRecord && records.best === session.score) {
    ctx.fillStyle = withAlpha(C.solar, 0.7 + 0.3 * Math.sin(time * 6));
    spacedText(ctx, 'NEW PERSONAL BEST', CX, 220, 4);
  } else {
    ctx.fillStyle = withAlpha(C.parchment, 0.85);
    spacedText(ctx, `PERSONAL BEST ${fmt(records.best)}${isRecord ? '  ·  INTO THE TOP FIVE' : ''}`, CX, 220, 2);
  }

  CONSTELLATIONS.forEach((c, i) => resultsPlate(ctx, c, t.restored.has(c.id), won && t.restored.has(c.id) ? t.skies : 0, CX + (i - 2) * 238, 250, time, i));

  // This game, in a plate on the left; the lifetime Atlas and records, or an honest note, on the right.
  const py = 464;
  const ph = 206;
  resultsPanel(ctx, 100, py, 520, ph);
  ctx.fillStyle = C.brassHi;
  ctx.font = font(13, '700');
  spacedText(ctx, 'THIS GAME', 360, py + 28, 5);
  const lap = t.skies > 0 ? session.progress.restoredCount() : 0;
  const rows = [
    ['BEST COMBO', `×${t.bestCombo}`], ['MAJOR SHOTS', t.shots], ['MULTIBALLS', t.multiballs], ['SYZYGIES', t.syzygies],
    ['JACKPOTS', t.meridian ? `${t.jackpots}  (${t.meridian} MERIDIAN)` : t.jackpots], ['SUPER JACKPOTS', t.supers], ['FINALE', FINALE_STAGE[t.finale]],
    [t.skies > 0 ? 'SKIES RESTORED' : 'CONSTELLATIONS', t.skies > 0 ? `${t.skies}${lap ? `  (+${lap} of 5 in the next sky)` : ''}` : `${t.restored.size} of 5`],
  ];
  rows.forEach(([k, v], i) => {
    const col = i % 2;
    const rx = 124 + col * 250;
    const ry = py + 66 + Math.floor(i / 2) * 40;
    ctx.fillStyle = withAlpha(C.parchment, 0.7);
    ctx.font = font(11, '700');
    spacedText(ctx, k, rx, ry - 14, 1.5, 'left');
    ctx.fillStyle = '#fff3d6';
    ctx.font = font(String(v).length > 12 ? 13 : 18, '700');
    spacedText(ctx, String(v), rx, ry + 6, 0.4, 'left');
  });

  resultsPanel(ctx, 660, py, 520, ph);
  ctx.fillStyle = C.brassHi;
  ctx.font = font(13, '700');
  if (demo) {
    spacedText(ctx, session.demo ? 'A DEMO PLAYER PLAYED THIS GAME' : 'PRACTICE STARTS COUNT FOR NOTHING', 920, py + 28, 3);
    ctx.fillStyle = withAlpha(C.parchment, 0.9);
    ctx.font = font(14, '400');
    ['Every number here is this game\'s own tally.', 'Demo and practice games are never written to your', 'records or your Atlas. Your own games begin them.'].forEach((l, i) => spacedText(ctx, l, 920, py + 72 + i * 26, 0.3));
  } else {
    const a = records.atlas;
    spacedText(ctx, 'THE OBSERVATORY ATLAS', 920, py + 28, 5);
    ctx.fillStyle = withAlpha(C.parchment, 0.9);
    ctx.font = font(13, '400');
    spacedText(ctx, `${a.games} games · best combo ×${a.bestCombo} · ${a.jackpots} jackpots · ${a.finales} finales won`, 920, py + 52, 0.3);
    CONSTELLATIONS.forEach((c, i) => {
      const bx = 700 + i * 92;
      ctx.fillStyle = a.restored[c.id] ? c.color : 'rgba(140,150,200,0.3)';
      star(ctx, bx + 10, py + 80, 8, 5, 0.45);
      ctx.fill();
      ctx.fillStyle = withAlpha(C.parchment, 0.9);
      ctx.font = font(13, '700');
      spacedText(ctx, `×${a.restored[c.id] ?? 0}`, bx + 24, py + 85, 0, 'left');
    });
    ctx.fillStyle = withAlpha(C.brassHi, 0.8);
    ctx.font = font(12, '700');
    spacedText(ctx, 'HIGH SCORES', 920, py + 118, 4);
    const list = records.list.slice(0, 3);
    if (!list.length) {
      ctx.fillStyle = withAlpha(C.parchment, 0.75);
      ctx.font = font(13, '400');
      spacedText(ctx, 'No records yet: this game starts the list.', 920, py + 150, 0.3);
    }
    list.forEach((r, i) => {
      const mine = r.score === session.score && isRecord;
      ctx.fillStyle = mine ? C.solar : withAlpha(C.parchment, 0.9);
      ctx.font = font(14, mine ? '700' : '400');
      spacedText(ctx, `${i + 1}.  ${fmt(r.score)}   ${r.stars}★  ${r.date}`, 920, py + 142 + i * 22, 0.5);
    });
  }

  // The reason to go again, and the controls on a plate that reads at a glance.
  const next = CONSTELLATIONS.find((c) => !t.restored.has(c.id));
  ctx.fillStyle = withAlpha(next ? next.color : '#fff3c9', 0.98);
  ctx.font = font(15, '700');
  spacedText(ctx, next ? `NEXT SKY: restore ${next.name}  —  ${next.hint}` : 'Every constellation restored. Open the dome again and chase a bigger score.', CX, 704, 0.8);
  const glowK = 0.75 + 0.25 * Math.sin(time * 4);
  ctx.fillStyle = 'rgba(8,6,20,0.95)';
  ctx.strokeStyle = withAlpha('#fff3d6', glowK);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(CX - 250, 724, 500, 40, 20);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.font = font(18, '700');
  ctx.textBaseline = 'middle';
  spacedText(ctx, 'ENTER  PLAY AGAIN   ·   ESC  TITLE', CX, 745, 3);
  ctx.textBaseline = 'alphabetic';
}
