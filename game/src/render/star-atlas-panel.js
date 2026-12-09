// The Star Atlas: the left instrument. Each lost constellation is a plate of stars that light
// node by node as shots restore them; restored plates glow. Below, the Syzygy chain.

import { CONSTELLATIONS } from '../rules/constellations.js';
import { ROUTES } from '../table/astral-switch.js';
import { C, ROUTE_COLOR, font, glow, spacedText, star, withAlpha } from './palette.js';

export const ATLAS = { x: 18, y: 18, w: 300, h: 764 };

export function drawStarAtlas(ctx, session, time) {
  const { x, y, w, h } = ATLAS;
  ctx.save();
  panelFrame(ctx, x, y, w, h);
  ctx.fillStyle = C.brassHi;
  ctx.font = font(20, '700');
  spacedText(ctx, 'STAR ATLAS', x + w / 2, y + 38, 5);
  ctx.fillStyle = withAlpha(C.parchment, 0.6);
  ctx.font = font(11, '400');
  spacedText(ctx, `${session.progress.restoredCount()} OF 5 CONSTELLATIONS RESTORED`, x + w / 2, y + 56, 1.5);

  const plateH = 112;
  CONSTELLATIONS.forEach((c, i) => {
    const py = y + 70 + i * (plateH + 8);
    drawPlate(ctx, session, c, x + 14, py, w - 28, plateH, time);
  });

  // Syzygy chain.
  const sy = y + h - 74;
  ctx.fillStyle = withAlpha(C.parchment, 0.75);
  ctx.font = font(11, '700');
  spacedText(ctx, 'SYZYGY', x + w / 2, sy, 4);
  const chain = session.syzygy;
  ROUTES.forEach((route, i) => {
    const cx = x + w / 2 + (i - 1) * 74;
    const cy = sy + 30;
    const on = chain.routes.includes(route);
    if (on) glow(ctx, cx, cy, 30, ROUTE_COLOR[route], 0.8);
    ctx.strokeStyle = ROUTE_COLOR[route];
    ctx.lineWidth = 2;
    ctx.fillStyle = on ? ROUTE_COLOR[route] : 'rgba(10,12,28,0.9)';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = on ? '#120a22' : withAlpha(ROUTE_COLOR[route], 0.85);
    ctx.font = font(9, '700');
    ctx.textBaseline = 'middle';
    spacedText(ctx, route.toUpperCase(), cx, cy + 24, 1);
    ctx.textBaseline = 'alphabetic';
  });
  if (chain.left > 0) {
    const k = chain.left / 12;
    ctx.fillStyle = withAlpha(C.brassHi, 0.8);
    ctx.fillRect(x + 40, sy + 60, (w - 80) * k, 3);
  }
  ctx.restore();
}

function drawPlate(ctx, session, c, x, y, w, h, time) {
  const p = session.progress;
  const restored = p.restored(c.id);
  const lit = p.lit.get(c.id);
  const since = p.restoredAt.has(c.id) ? session.time - p.restoredAt.get(c.id) : 99;
  ctx.save();
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, restored ? withAlpha(c.color, 0.22) : 'rgba(14,18,44,0.85)');
  bg.addColorStop(1, 'rgba(6,8,22,0.9)');
  ctx.fillStyle = bg;
  ctx.strokeStyle = restored ? c.color : withAlpha(C.brass, 0.45);
  ctx.lineWidth = restored ? 2 : 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  if (since < 2.5) glow(ctx, x + w / 2, y + h / 2, w * 0.7, c.color, (1 - since / 2.5) * 0.7);
  // Name and progress.
  ctx.fillStyle = restored ? c.color : C.parchment;
  ctx.font = font(12, '700');
  spacedText(ctx, c.name, x + 12, y + 20, 1.5, 'left');
  ctx.fillStyle = withAlpha(C.parchment, 0.55);
  ctx.font = font(10, '400');
  spacedText(ctx, c.hint, x + 12, y + 35, 0.5, 'left');
  ctx.fillStyle = restored ? c.color : withAlpha(C.brassHi, 0.8);
  ctx.font = font(11, '700');
  spacedText(ctx, restored ? 'RESTORED' : `${lit.size}/${c.nodes.length}`, x + w - 12, y + 20, 1, 'right');
  // The star figure.
  const fx = x + 20;
  const fy = y + 44;
  const fw = w - 40;
  const fh = h - 54;
  const pos = c.stars.map(([sx, sy]) => [fx + sx * fw, fy + sy * fh]);
  for (const [a, b] of c.lines) {
    const on = lit.has(c.nodes[a]) && lit.has(c.nodes[b]);
    ctx.strokeStyle = on ? withAlpha(c.color, 0.95) : 'rgba(160,170,220,0.18)';
    ctx.lineWidth = on ? 2 : 1;
    ctx.setLineDash(on ? [] : [3, 4]);
    ctx.beginPath();
    ctx.moveTo(pos[a][0], pos[a][1]);
    ctx.lineTo(pos[b][0], pos[b][1]);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  c.nodes.forEach((n, i) => {
    const [sx, sy] = pos[i];
    const on = lit.has(n);
    if (on) glow(ctx, sx, sy, 16, c.color, 0.7 + 0.2 * Math.sin(time * 3 + i));
    ctx.fillStyle = on ? '#fffbe9' : 'rgba(150,160,210,0.35)';
    star(ctx, sx, sy, on ? 6 : 4, 4, 0.35);
    ctx.fill();
    if (c.labels[i]) {
      ctx.fillStyle = on ? withAlpha(c.color, 0.95) : 'rgba(170,180,220,0.4)';
      ctx.font = font(8, '700');
      spacedText(ctx, c.labels[i], sx, sy + 15, 0.8);
    }
  });
  ctx.restore();
}

export function panelFrame(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(18,14,34,0.94)');
  g.addColorStop(1, 'rgba(8,7,18,0.96)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = withAlpha(C.brass, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = withAlpha(C.brass, 0.3);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 10);
  ctx.stroke();
  // Corner rivets.
  ctx.fillStyle = C.brass;
  for (const [cx, cy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
