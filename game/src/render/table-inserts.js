// The lit inserts: the shot arrows that say what a shot is worth now, and the planet lanes.

import { C, font, glow, star, withAlpha } from './palette.js';

/**
 * An Astral Flow insert: a moulded arrow lens in front of a shot, always visible as dark plastic, lit
 * by its guide state. Shape and motion carry the meaning as well as colour: a steady star for done,
 * chasing chevrons for combo and mission, a crescent for a lock, a starburst for a jackpot and a
 * double counter-turning burst for a super jackpot. `primary` adds the halo and the reward plate.
 */
/** The arrow insets in the playfield: a lens of enamel in a brass bezel, not a drawing on top of the glass. */
const INSERT_SCALE = 1.12;
const PRIMARY_SCALE = 1.3;

/** Engraved chevron line (a groove: dark cut with a light lower lip), used on the unlit lens. */
function engravedChevron(ctx, y, w) {
  for (const [dy, c] of [[1, 'rgba(255,236,190,0.22)'], [0, 'rgba(0,0,0,0.7)']]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-w, y + dy + w * 0.55);
    ctx.lineTo(0, y + dy - w * 0.35);
    ctx.lineTo(w, y + dy + w * 0.55);
    ctx.stroke();
  }
}

function brassBezel(ctx, hotRim) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 8;
  ctx.stroke();
  const g = ctx.createLinearGradient(-14, -34, 14, 30);
  g.addColorStop(0, C.brassHi);
  g.addColorStop(0.5, C.brassLo);
  g.addColorStop(1, C.brass);
  ctx.strokeStyle = g;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = hotRim ? 'rgba(255,248,226,0.95)' : 'rgba(255,236,190,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** A round brass medallion at the arrow's tail for the symbol (star, crescent, burst). */
function medallion(ctx, y, r, lit, col) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(1.5, y + 2, r + 3, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(-r, y - r, r, y + r);
  g.addColorStop(0, C.brassHi);
  g.addColorStop(0.5, C.brassLo);
  g.addColorStop(1, C.brass);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, y, r + 3, 0, Math.PI * 2);
  ctx.fill();
  const e = ctx.createRadialGradient(0, y - r * 0.3, 1, 0, y, r);
  e.addColorStop(0, lit ? withAlpha(col, 0.95) : '#2a2c52');
  e.addColorStop(1, lit ? withAlpha(col, 0.55) : '#0d0f26');
  ctx.fillStyle = e;
  ctx.beginPath();
  ctx.arc(0, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGuideInsert(ctx, ins, color, g, primary, time, still = false) {
  const st = g.state;
  if (st === 'off') return;
  const hot = st === 'mission' || st === 'lock' || st === 'jackpot' || st === 'super';
  const lit = hot || st === 'combo' || st === 'done';
  const col = st === 'jackpot' || st === 'super' ? '#ffd65a' : st === 'lock' ? C.lunar : st === 'combo' ? '#fff0cf' : color;
  const pulse = still ? 1 : 0.8 + 0.2 * Math.sin(time * 7);
  const sc = primary ? PRIMARY_SCALE : INSERT_SCALE;
  ctx.save();
  ctx.translate(ins.x, ins.y);
  ctx.rotate(ins.angle + Math.PI / 2);
  ctx.scale(sc, sc);

  // Light bleeding into the playfield around a lit insert; the primary shot is the brightest thing here.
  if (hot || primary) {
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, -2, primary ? 54 : 30, col, (primary ? 0.85 : 0.4) * pulse);
    ctx.globalCompositeOperation = 'source-over';
  }
  // Seat shadow, bezel, then the lens.
  arrowPath(ctx, 1);
  ctx.save();
  ctx.translate(1.5, 2.5);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  ctx.restore();
  arrowPath(ctx, 1);
  ctx.fillStyle = '#0b0d24';
  ctx.fill();
  brassBezel(ctx, primary);
  arrowPath(ctx, 1);
  ctx.save();
  ctx.clip();
  if (lit) {
    const k = st === 'done' ? 0.38 : st === 'combo' ? 0.7 : 1;
    const lens = ctx.createLinearGradient(0, -34, 0, 26);
    lens.addColorStop(0, withAlpha('#ffffff', 0.95 * k * pulse));
    lens.addColorStop(0.25, withAlpha(col, 0.95 * k));
    lens.addColorStop(1, withAlpha(col, 0.45 * k));
    ctx.fillStyle = lens;
    ctx.fillRect(-16, -36, 32, 64);
  } else {
    // Available: enamel in the shot's own colour, dark until the shot matters.
    const lens = ctx.createLinearGradient(0, -34, 0, 26);
    lens.addColorStop(0, withAlpha(color, 0.5));
    lens.addColorStop(1, withAlpha(color, 0.16));
    ctx.fillStyle = lens;
    ctx.fillRect(-16, -36, 32, 64);
  }
  // Chevrons: engraved grooves; when lit they fill with light and sweep toward the mouth.
  for (let k = 0; k < 3; k++) {
    const y = 6 - k * 14;
    if (!(st === 'combo' || hot)) {
      engravedChevron(ctx, y, 8);
      continue;
    }
    const phase = still ? 1 : (((time * (hot ? 3.2 : 4.5) - k / 3) % 1) + 1) % 1;
    const a = still ? (k === 0 ? 1 : 0.8) : 0.3 + 0.7 * (1 - phase);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-8, y + 5);
    ctx.lineTo(0, y - 3);
    ctx.lineTo(8, y + 5);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(hot ? '#fffdf2' : '#ffffff', a);
    ctx.lineWidth = 3.4;
    ctx.stroke();
  }
  ctx.restore();

  // The symbol medallion at the tail: done = star, lock = crescent, jackpot/super = burst.
  if (st === 'done' || st === 'lock' || st === 'jackpot' || st === 'super' || (st === 'mission' && !g.reward)) {
    const y = 20;
    medallion(ctx, y, 8.5, true, st === 'lock' ? '#5a8fc9' : st === 'done' ? '#c98a1a' : st === 'mission' ? col : '#e0900f');
    ctx.save();
    ctx.translate(0, y);
    if (st === 'lock') {
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.arc(2.6, -1.8, 5.2, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
    } else if (st === 'jackpot' || st === 'super') {
      ctx.rotate(still ? 0 : time * 1.6);
      ctx.fillStyle = '#fffbe2';
      star(ctx, 0, 0, st === 'super' ? 9 : 8, 8, 0.4);
      ctx.fill();
      if (st === 'super') {
        ctx.rotate(still ? 0.4 : -2 * time * 1.6 + 0.4);
        ctx.fillStyle = '#ff7aa6';
        star(ctx, 0, 0, 5.5, 8, 0.5);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#fff6d2';
      star(ctx, 0, 0, 6.5, 5, 0.45);
      ctx.fill();
    }
    ctx.restore();
  }
  if (primary && !still) {
    const r = 22 + ((time * 26) % 22);
    ctx.strokeStyle = withAlpha(col, 0.65 * (1 - (r - 22) / 22));
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  if (primary && g.reward) drawRewardPlate(ctx, ins, col, g.reward);
}

function arrowPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, -34 * s);
  ctx.lineTo(13 * s, -14 * s);
  ctx.lineTo(8 * s, -14 * s);
  ctx.lineTo(8 * s, 26 * s);
  ctx.lineTo(-8 * s, 26 * s);
  ctx.lineTo(-8 * s, -14 * s);
  ctx.lineTo(-13 * s, -14 * s);
  ctx.closePath();
}

function chevron(ctx, x, y, w) {
  ctx.beginPath();
  ctx.moveTo(x, y - w * 0.9);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w * 0.55, y + w * 0.25);
  ctx.lineTo(x, y - w * 0.35);
  ctx.lineTo(x - w * 0.55, y + w * 0.25);
  ctx.lineTo(x - w, y);
  ctx.closePath();
  ctx.fill();
}

/** The live award of the primary shot, on a small brass plate beside its insert. */
function drawRewardPlate(ctx, ins, color, reward) {
  const text = reward >= 1e6 ? `${(reward / 1e6).toFixed(reward % 1e6 ? 1 : 0)}M` : `${Math.round(reward / 1000)}K`;
  ctx.save();
  ctx.font = font(11, '700');
  const w = ctx.measureText(text).width + 12;
  const x = Math.min(548 - w / 2, Math.max(12 + w / 2, ins.x));
  const y = ins.y + 36;
  ctx.fillStyle = 'rgba(12,8,4,0.88)';
  ctx.strokeStyle = withAlpha(color, 0.9);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 8, w, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

export function drawTopLane(ctx, lane, lit, time) {
  ctx.save();
  ctx.font = font(15, '700');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lit) glow(ctx, lane.x, lane.y + 6, 20, C.solar, 0.8);
  ctx.fillStyle = lit ? '#fff3d6' : withAlpha(C.brass, 0.6 + 0.1 * Math.sin(time * 2));
  ctx.fillText(lane.glyph, lane.x, lane.y + 6);
  ctx.restore();
}
