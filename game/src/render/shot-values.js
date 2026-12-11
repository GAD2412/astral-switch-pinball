// What a named shot is worth if made right now, and the tags that say so at its entrance. Read
// from the session and never written back; the side panel and the playfield share these numbers,
// so they cannot disagree. A ramp or orbit pays its base (×2 while radiant, half if repeated too
// soon) plus the combo bonus it would add — the same sum as GameSession.onMajorShot.

import { COMBO_WINDOW } from '../rules/syzygy-combos.js';
import { LATCHES } from '../rules/meridian.js';
import { REPEAT_WINDOW, SCORE, cappedMultiplier } from '../rules/scoring.js';
import { MERIDIAN } from '../table/table-layout.js';
import { C, font, glow, spacedText, withAlpha } from './palette.js';

const BASE = { leftOrbit: SCORE.orbit, rightOrbit: SCORE.orbit, orrery: SCORE.orreryRamp, telescope: SCORE.telescopeRamp };

export function majorShotValue(s, id) {
  const last = s.lastShot.get(id);
  const repeat = last !== undefined && s.time - last < REPEAT_WINDOW ? 0.5 : 1;
  const level = s.combo.left > 0 && s.combo.left <= COMBO_WINDOW && s.combo.last !== id ? s.combo.count + 1 : 0;
  return Math.round(BASE[id] * cappedMultiplier(s.radiantFactor(), repeat)) + SCORE.combo * level;
}

/** 750000 → "750K", 1500000 → "1.5M", 12500 → "12.5K". */
export function shortScore(n) {
  if (n >= 1e6) return `${+(n / 1e6).toFixed(2)}M`;
  return `${+(n / 1000).toFixed(1)}K`;
}

/** The gate's state in words: shut, drawing latches, open, surging, or holding its jackpot. */
export function gateTag(s, guide) {
  const md = s.meridian;
  if (s.multiball || s.finale) return { text: 'SHUT', state: 'off' };
  if (md.surge > 0) {
    return md.charged
      ? { text: `JACKPOT ${shortScore(guide.shots.center.reward || md.pot)}`, state: 'jackpot' }
      : { text: 'CHARGE ON A RAMP', state: 'off' };
  }
  if (md.latches.size >= LATCHES || s.machine.meridian.ball) return { text: 'GATE OPEN', state: 'lit' };
  return { text: `${md.latches.size}/${LATCHES} TO OPEN`, state: 'idle' };
}

/** One tag a named shot: { id, x, y, text, state: 'idle' | 'lit' | 'jackpot' | 'off' }. */
export function shotTags(s, guide) {
  const tags = [
    ['leftOrbit', 64, 398],
    ['orrery', 206, 382],
    ['telescope', 333, 382],
    ['rightOrbit', 464, 398],
  ].map(([id, x, y]) => {
    const g = guide.shots[id];
    if (g.state === 'jackpot') return { id, x, y, text: `JACKPOT ${shortScore(g.reward)}`, state: 'jackpot' };
    if (g.state === 'super') return { id, x, y, text: `SUPER ${shortScore(g.reward)}`, state: 'jackpot' };
    if (g.state === 'lock') return { id, x, y, text: 'MOON LOCK', state: 'lit' };
    const lit = g.state === 'mission' || g.state === 'combo';
    return { id, x, y, text: shortScore(majorShotValue(s, id)), state: lit ? 'lit' : 'idle' };
  });
  return [...tags, { id: 'center', x: MERIDIAN.cradle[0], y: 270, ...gateTag(s, guide) }];
}

const LOOK = {
  idle: { fill: 'rgba(8,8,22,0.82)', edge: withAlpha('#c9a24a', 0.8), ink: '#fff3d6', size: 13 },
  lit: { fill: 'rgba(52,32,4,0.94)', edge: C.solar, ink: '#ffe9a8', size: 15 },
  jackpot: { fill: '#ffd65a', edge: '#ffffff', ink: '#231300', size: 16 },
  off: { fill: 'rgba(8,8,22,0.7)', edge: 'rgba(150,150,170,0.5)', ink: 'rgba(220,214,200,0.7)', size: 10 },
};

/**
 * Draw the tags. A tag gives way to a ball that comes near it, and flashes for a moment after its
 * shot is made (`made` maps shot id to the seconds since).
 */
export function drawShotTags(ctx, tags, balls, made, time, still) {
  ctx.save();
  ctx.textBaseline = 'middle';
  for (const t of tags) {
    const look = LOOK[t.state];
    const since = made?.get(t.id);
    const flash = since !== undefined && since < 0.8 ? 1 - since / 0.8 : 0;
    ctx.font = font(look.size, '700');
    const w = ctx.measureText(t.text).width + 16;
    const h = look.size + 8;
    const near = balls.some((b) => Math.abs(b.x - t.x) < w / 2 + b.r && Math.abs(b.y - t.y) < h / 2 + b.r);
    ctx.globalAlpha = near ? 0.2 : 1;
    if (t.state === 'jackpot' || flash) glow(ctx, t.x, t.y, w * 0.7, flash ? '#ffffff' : '#ffd65a', flash || (still ? 0.6 : 0.45 + 0.2 * Math.sin(time * 6)));
    ctx.fillStyle = flash > 0.5 ? '#ffffff' : look.fill;
    ctx.beginPath();
    ctx.roundRect(t.x - w / 2, t.y - h / 2, w, h, 5);
    ctx.fill();
    ctx.strokeStyle = look.edge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = flash > 0.5 ? '#1a1000' : look.ink;
    spacedText(ctx, t.text, t.x, t.y + 0.5, 0.3);
  }
  ctx.restore();
}
