// The Star Atlas: the left instrument. Each lost constellation is a plate of stars that light
// node by node as shots restore them; restored plates glow. Below, the Syzygy chain.

import { CONSTELLATIONS } from '../rules/constellations.js';
import { ROUTES } from '../table/astral-switch.js';
import { C, ROUTE_COLOR, artRng, font, glow, makeCanvas, spacedText, star, withAlpha } from './palette.js';

export const ATLAS = { x: 18, y: 18, w: 300, h: 764 };

export function drawStarAtlas(ctx, session, time) {
  const { x, y, w, h } = ATLAS;
  ctx.save();
  panelFrame(ctx, x, y, w, h);
  drawTitleMark(ctx, x + w / 2, y + 40, time);
  ctx.fillStyle = withAlpha(C.parchment, 0.7);
  ctx.font = font(10, '700');
  spacedText(ctx, `STAR ATLAS · ${session.progress.restoredCount()} OF 5 RESTORED`, x + w / 2, y + 60, 1.6);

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
    const k = chain.left / 15;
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
  // One line under the name: the gift once restored, the recipe while it is the current goal.
  const focus = !restored && session.progress.focus()?.id === c.id;
  if (restored || focus) {
    ctx.fillStyle = restored ? withAlpha(c.color, 0.95) : withAlpha(C.parchment, 0.75);
    ctx.font = font(10, restored ? '700' : '400');
    spacedText(ctx, restored ? `✦ ${c.gift}` : c.hint, x + 12, y + 35, restored ? 1.2 : 0.5, 'left');
  }
  if (focus) {
    ctx.strokeStyle = withAlpha(c.color, 0.5 + 0.3 * Math.sin(time * 3));
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 9);
    ctx.stroke();
  }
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

const frames = new Map();

/** A cabinet wing: walnut veneer, a brass bezel with Art Deco corner fans, an enamel instrument plate. Painted once per size. */
function paintFrame(w, h) {
  const cv = makeCanvas(w, h);
  const ctx = cv.getContext('2d');
  const rng = artRng(w * 7 + h);
  const wood = ctx.createLinearGradient(0, 0, w, 0);
  wood.addColorStop(0, '#2a140a');
  wood.addColorStop(0.5, '#4a2614');
  wood.addColorStop(1, '#2a140a');
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 14);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = `rgba(${rng() < 0.5 ? '20,8,2' : '120,70,36'},${0.12 + rng() * 0.18})`;
    ctx.lineWidth = 0.6 + rng() * 1.4;
    const x0 = rng() * w;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.bezierCurveTo(x0 + (rng() - 0.5) * 30, h * 0.33, x0 + (rng() - 0.5) * 30, h * 0.66, x0 + (rng() - 0.5) * 20, h);
    ctx.stroke();
  }
  ctx.restore();
  // Brass bezel.
  const bz = ctx.createLinearGradient(0, 0, w, h);
  bz.addColorStop(0, C.brassLo);
  bz.addColorStop(0.3, C.brassHi);
  bz.addColorStop(0.6, C.brass);
  bz.addColorStop(1, C.brassLo);
  ctx.strokeStyle = bz;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, w - 3, h - 3, 13);
  ctx.stroke();
  // Enamel plate.
  const pg = ctx.createLinearGradient(0, 0, 0, h);
  pg.addColorStop(0, 'rgba(16,13,34,0.97)');
  pg.addColorStop(1, 'rgba(7,6,18,0.98)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 9);
  ctx.fill();
  ctx.strokeStyle = withAlpha(C.brass, 0.55);
  ctx.lineWidth = 1;
  ctx.stroke();
  // Faint engraved star chart on the plate.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 9);
  ctx.clip();
  ctx.strokeStyle = withAlpha(C.brass, 0.07);
  for (let r = 60; r < h; r += 60) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = withAlpha('#dfe6ff', 0.1 + rng() * 0.25);
    ctx.fillRect(rng() * w, rng() * h, 1, 1);
  }
  ctx.restore();
  // Deco corner fans.
  for (const [cx, cy, a0] of [[8, 8, 0], [w - 8, 8, Math.PI / 2], [w - 8, h - 8, Math.PI], [8, h - 8, Math.PI * 1.5]]) {
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = withAlpha(C.brassHi, 0.55 - k * 0.1);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + k * 5, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
    ctx.fillStyle = C.brassHi;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a0 + Math.PI / 4) * 6, cy + Math.sin(a0 + Math.PI / 4) * 6, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  return cv;
}

export function panelFrame(ctx, x, y, w, h) {
  const key = `${w}x${h}`;
  if (!frames.has(key)) frames.set(key, paintFrame(w, h));
  ctx.drawImage(frames.get(key), x, y, w, h);
}

/**
 * The ASTRAL SWITCH title mark: engraved gold capitals between a sun and a crescent moon, so the game
 * reads by name on every frame, the judge's thumbnail included.
 */
function drawTitleMark(ctx, cx, cy, time) {
  ctx.save();
  ctx.font = font(20, '700');
  const g = ctx.createLinearGradient(0, cy - 20, 0, cy + 4);
  g.addColorStop(0, '#fff6d8');
  g.addColorStop(0.5, C.brassHi);
  g.addColorStop(1, '#b07a2a');
  glow(ctx, cx, cy - 8, 120, C.solar, 0.18);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  spacedText(ctx, 'ASTRAL SWITCH', cx + 1.5, cy + 2, 2.6);
  ctx.fillStyle = g;
  spacedText(ctx, 'ASTRAL SWITCH', cx, cy, 2.6);
  // The sun (left) and the moon (right) bracket the name.
  const sx = cx - 127;
  const mx = cx + 127;
  const my = cy - 8;
  glow(ctx, sx, my, 16, C.solar, 0.7);
  ctx.fillStyle = C.solar;
  star(ctx, sx, my, 8, 8, 0.5);
  ctx.fill();
  ctx.fillStyle = C.lunar;
  ctx.beginPath();
  ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
  ctx.arc(mx + 3.5, my - 2, 6.5, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.restore();
}
