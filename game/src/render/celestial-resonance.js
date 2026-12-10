// Celestial Resonance: the observatory's answer to a real achievement. Every celebration comes
// from a cue the rules already raised; nothing here scores, times or moves anything.
//
// Everything is drawn on the playfield floor or along the ramp wires, so balls, flippers, planets
// and ramp mouths are painted over it and are never hidden. All motion is a function of age and
// index (no randomness), so a replay's frames repeat.

import { CONSTELLATIONS } from '../rules/constellations.js';
import { ORRERY_INSERT, PLUNGER, RAMPS, RAMP_HALF_WIDTH, SHOT_INSERTS, SWITCH, TABLE_H, TABLE_W, channelRails, MERIDIAN } from '../table/table-layout.js';
import { FLOOR_FIGURES } from './celestial-engravings.js';
import { C, font, glow, spacedText, star, withAlpha } from './palette.js';
import { PIECES, drawPieceFloor, drawPieceFrame, drawPieceSky, pieceFor, pieceStrength } from './set-pieces.js';

/** Combo milestones, as levels: ×4 earns a light surge, ×7 the observatory's full reaction. */
export const SURGE_LEVEL = 3;
export const FULL_LEVEL = 6;
/** A combo milestone this soon after a full celebration gets the surge instead: no wall of light. */
export const FULL_COOLDOWN = 5;
/** Seconds the next shot stays ringed after a full celebration clears. */
const HANDOFF = 0.9;
export const MAX_MOTES = 72;
export const MAX_RAILS = 4;

/** rank decides who keeps the banner when cues land together; dur is in seconds. */
export const TIERS = {
  combo: { rank: 2, dur: 0.75, motes: 0 },
  surge: { rank: 2.5, dur: 1, motes: 0 },
  skill: { rank: 3, dur: 1.1, motes: 0 },
  jackpot: { rank: 4, dur: 1.2, motes: 24 },
  resonance: { rank: 5, dur: 1.8, motes: 48 },
  super: { rank: 6, dur: 2, motes: 64 },
  finale: { rank: 7, dur: 2.2, motes: MAX_MOTES },
};
export const MAJOR = new Set(['resonance', 'super', 'finale']);

const GOLD = '#ffd65a';
const ROSE = '#ff8fb1';
const IVORY = '#fff3c9';
const O = ORRERY_INSERT;
const ROUTE_ENDS = [[RAMPS.solar.exit, C.solar], [RAMPS.lunar.cradle, C.lunar], [RAMPS.deep.exit, C.deep]];
const JACKPOT_SPOT = { orrery: [SWITCH.x, SWITCH.y], telescope: RAMPS.telescope.apex, cradle: RAMPS.lunar.cradle, deep: RAMPS.deep.exit, meridian: MERIDIAN.cradle };
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (k) => 1 - (1 - clamp01(k)) ** 3;

/** Each ramp's two wires with their running length, so light can travel along the real rails. */
const RAIL_PATHS = Object.fromEntries(Object.entries(RAMPS).map(([id, r]) => [id, Object.values(channelRails(r.line, RAMP_HALF_WIDTH)).map((pts) => {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, length: at[at.length - 1] };
})]));

function pointAt({ pts, at }, d) {
  let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const k = clamp01((d - at[i - 1]) / (at[i] - at[i - 1] || 1));
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
}

export class Resonance {
  constructor({ reducedMotion = false } = {}) {
    this.reduced = reducedMotion;
    this.reset();
  }

  reset() {
    this.main = null;
    this.rails = [];
    this.piece = null;
    this.waiting = null;
    this.clock = 0;
    this.lastFull = -Infinity;
    this.handoff = 0;
  }

  /**
   * Take one cue. Returns the new celebration when it wins the plate; `{ listed: true }` when the
   * award was added to the plate already up; else null, and the caller shows it in its own way.
   */
  react(c) {
    this.stage(pieceFor(c));
    switch (c.type) {
      case 'shot': {
        const level = c.level ?? 0;
        const ramp = c.kind === 'orbit' ? null : c.insert;
        if (ramp) this.pulse(ramp, level ? IVORY : ramp === 'telescope' ? C.teal : C.brassHi);
        if (!level) return null;
        const ins = SHOT_INSERTS[c.insert] ?? O;
        const name = `COMBO ×${level + 1}`;
        let tier = level === FULL_LEVEL ? 'resonance' : level === SURGE_LEVEL || level > FULL_LEVEL ? 'surge' : 'combo';
        if (tier === 'resonance' && this.clock - this.lastFull < FULL_COOLDOWN) tier = 'surge';
        const full = tier === 'resonance';
        if (full) this.stage({ kind: 'resonance', colors: [GOLD, IVORY] });
        return this.show(tier, { title: full ? 'CELESTIAL RESONANCE' : name, sub: full ? name : '', v: c.v, x: ins.x, y: ins.y, level, color: IVORY });
      }
      case 'jackpot': {
        const [x, y] = JACKPOT_SPOT[c.where] ?? [O.x, O.y];
        if (c.tier === 'super') return this.show('super', { title: 'SUPER JACKPOT', sub: 'ECLIPSE BROKEN', v: c.v, x, y, color: ROSE });
        this.pulse(c.where === 'cradle' ? 'lunar' : c.where, GOLD);
        return this.show('jackpot', { title: c.where === 'meridian' ? 'MERIDIAN JACKPOT' : c.tier === 'phoenix' ? 'PHOENIX JACKPOT' : 'JACKPOT', sub: '', v: c.v, x, y, color: c.tier === 'phoenix' ? C.solar : GOLD });
      }
      case 'event': {
        if (c.name === 'skill') {
          this.pulse('orrery', C.brassHi);
          return this.show('skill', { title: 'SKILL SHOT', sub: '', v: c.v, x: SHOT_INSERTS.orrery.x, y: SHOT_INSERTS.orrery.y, color: C.brassHi });
        }
        if (c.name === 'syzygy') return this.show('resonance', { title: 'SYZYGY', sub: 'CELESTIAL RESONANCE', v: c.v, x: O.x, y: O.y, color: IVORY });
        if (c.name === 'finaleWon') return this.show('finale', { title: 'THE SKY IS RESTORED', sub: 'THE LAST OBSERVATORY', v: c.v, x: O.x, y: O.y, color: IVORY });
        return null;
      }
      default:
        return null;
    }
  }

  show(tier, data) {
    const t = TIERS[tier];
    const m = this.main;
    const item = (x) => `${x.level ? `COMBO ×${x.level + 1}` : x.title} +${fmt(x.v ?? 0)}`;
    // A jackpot paid by the very shot that opened a combo resonance names the plate; the light stays.
    if (m && tier === 'jackpot' && m.tier === 'resonance' && m.level && m.age < 0.05) {
      const combo = item(m);
      Object.assign(m, { title: data.title, v: data.v, level: 0, also: [combo] });
      return m;
    }
    if (m) {
      const same = m.tier === tier && m.title === data.title;
      // The same award in the same instant is one award.
      if (same && m.v === data.v && m.age < 0.05) return { listed: true };
      // A lesser award, or a smaller one of the same kind arriving early, is listed on the plate.
      if (m.rank > t.rank || (m.tier === tier && (data.v ?? 0) <= (m.v ?? 0) && m.age < m.dur / 2)) {
        if (m.also.length >= 2) return null;
        m.also.push(item(data));
        return { listed: true };
      }
    }
    // The plate being replaced keeps its award on the new one, unless it has already been read.
    const also = m && m.age < m.dur / 2 && !(m.tier === tier && m.title === data.title) ? [item(m), ...m.also].slice(0, 2) : [];
    this.main = { tier, rank: t.rank, dur: t.dur, motes: this.reduced ? 0 : t.motes, age: 0, also, ...data };
    if (MAJOR.has(tier)) this.lastFull = this.clock;
    return this.main;
  }

  /** Put a set piece on stage. One more may wait its turn; a repeat jackpot never does. */
  stage(found) {
    if (!found) return;
    const next = { ...found, ...PIECES[found.kind], age: 0 };
    const now = this.piece;
    if (now && now.age < now.dur * 0.6) {
      const [first, second] = next.rank >= now.rank ? [next, now] : [now, next];
      this.piece = first;
      if (second.kind !== first.kind && second.rank > PIECES.jackpot.rank && second.rank > (this.waiting?.rank ?? 0)) this.waiting = { ...second, age: 0 };
    } else this.piece = next;
  }

  pulse(ramp, color) {
    if (!RAIL_PATHS[ramp]) return;
    this.rails = this.rails.filter((r) => r.ramp !== ramp);
    if (this.rails.length >= MAX_RAILS) this.rails.shift();
    this.rails.push({ ramp, color, age: 0, dur: 0.6 });
  }

  update(dt) {
    this.clock += dt;
    this.handoff = Math.max(0, this.handoff - dt);
    if (this.main && (this.main.age += dt) >= this.main.dur) {
      if (MAJOR.has(this.main.tier)) this.handoff = HANDOFF;
      this.main = null;
    }
    if (this.piece && (this.piece.age += dt) >= this.piece.dur) {
      this.piece = this.waiting;
      this.waiting = null;
    }
    for (const r of this.rails) r.age += dt;
    this.rails = this.rails.filter((r) => r.age < r.dur);
  }

  /** Extra turn speed for the orrery's mechanism while a major celebration runs. */
  spin() {
    const m = this.main;
    return !this.reduced && m && MAJOR.has(m.tier) ? 5 * Math.sin(Math.PI * clamp01(m.age / m.dur)) : 0;
  }

  /** 0..1 fade: in over 0.1 s, out over the last third. */
  strength() {
    const m = this.main;
    return m ? Math.min(1, m.age / 0.1, (m.dur - m.age) / (m.dur * 0.33)) : 0;
  }

  /** Light on the playfield floor, under the planets, flippers and balls. */
  drawFloor(ctx, progress) {
    const m = this.main;
    if (!m) return;
    const a = this.strength();
    const k = m.age / m.dur;
    const still = this.reduced;
    const major = MAJOR.has(m.tier);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, m.x, m.y, major ? 190 : 90, m.color, 0.38 * a);
    if (m.tier === 'combo' || m.tier === 'surge') drawComboArcs(ctx, m, a, still);
    if (m.tier === 'surge') drawSurge(ctx, m, a, still);
    if (m.tier === 'skill') drawLance(ctx, m, a, still);
    if (m.tier === 'jackpot') drawOctagons(ctx, m, a, still);
    if (m.tier === 'super' || m.tier === 'finale') drawCorona(ctx, m, a, still);
    if (major) {
      if (progress) drawConstellations(ctx, progress, m, a, still);
      for (const [[x, y], color] of ROUTE_ENDS) beam(ctx, O.x, O.y, x, y, color, a * 0.5, still ? 1 : easeOut((m.age - 0.15) / 0.45));
      if (m.tier !== 'super') drawShockwaves(ctx, m, a, still);
      drawOrbits(ctx, m, a, still);
    }
    drawMotes(ctx, m, a, k);
    ctx.restore();
    drawBanner(ctx, m, still);
  }

  /** Energy travelling along the actual ramp wires. Drawn over the ramps, under ramp balls. */
  drawRails(ctx) {
    const m = this.main;
    const runs = this.rails.map((r) => ({ ...r }));
    // A major celebration sends two waves down every ramp, one after another.
    if (m && MAJOR.has(m.tier)) {
      Object.keys(RAIL_PATHS).forEach((ramp, i) => {
        for (const wave of [0.1, 0.8]) {
          const age = m.age - wave - i * 0.08;
          if (age >= 0 && age < 0.6) runs.push({ ramp, color: m.tier === 'super' ? ROSE : IVORY, age, dur: 0.6 });
        }
      });
    }
    if (!runs.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const r of runs) {
      const fade = 1 - r.age / r.dur;
      for (const path of RAIL_PATHS[r.ramp]) {
        // Reduced motion: the whole wire glows and fades; nothing travels.
        const head = this.reduced ? path.length : (r.age / r.dur) * (path.length + 110);
        const tail = this.reduced ? 0 : Math.max(0, head - 110);
        const end = Math.min(path.length, head);
        if (end <= tail) continue;
        for (const [width, alpha] of [[9, 0.22], [3, 0.85]]) {
          ctx.strokeStyle = withAlpha(r.color, alpha * (this.reduced ? fade * 0.6 : Math.min(1, fade * 2)));
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(...pointAt(path, tail));
          for (let i = 1; i < path.pts.length; i++) if (path.at[i] > tail && path.at[i] < end) ctx.lineTo(...path.pts[i]);
          ctx.lineTo(...pointAt(path, end));
          ctx.stroke();
        }
        if (!this.reduced && head <= path.length) glow(ctx, ...pointAt(path, end), 12, r.color, 0.8);
      }
    }
    ctx.restore();
  }

  /** Once a full celebration has had its moment, the next meaningful shot answers and keeps ringing. */
  drawNext(ctx, ins) {
    const m = this.main;
    const live = m && MAJOR.has(m.tier) && m.age >= m.dur * 0.45;
    if (!ins || (!live && !this.handoff)) return;
    const a = live ? Math.min(1, (m.age - m.dur * 0.45) / 0.15) : Math.min(1, this.handoff / 0.3);
    const t = this.clock;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, ins.x, ins.y, 46, IVORY, 0.75 * a);
    for (let i = 0; i < 2; i++) {
      const p = this.reduced ? i / 2 : (t * 1.8 + i / 2) % 1;
      ctx.strokeStyle = withAlpha(IVORY, a * p);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ins.x, ins.y, 54 - 34 * p, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A soft dark seat under a ball, so chrome never washes out against celebration light. */
  drawBacking(ctx, b) {
    const a = Math.max(this.strength(), pieceStrength(this.piece));
    if (!a) return;
    const g = ctx.createRadialGradient(b.x, b.y, b.r, b.x, b.y, b.r * 2.8);
    g.addColorStop(0, `rgba(6,4,16,${0.7 * a})`);
    g.addColorStop(1, 'rgba(6,4,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  /** The set piece's floor art. Lamps, targets and bumpers are painted after it, over it. */
  drawStage(ctx) {
    if (this.piece) drawPieceFloor(ctx, this.piece, this.reduced);
  }

  /** The set piece's name and figure, above the hardware and cut away round `balls`. */
  drawSky(ctx, balls) {
    if (this.piece) drawPieceSky(ctx, this.piece, this.reduced, balls);
  }

  /** The burst around the table, in screen space; `hole` (the playfield) is left untouched. */
  drawFrame(ctx, w, h, hole) {
    if (this.piece) drawPieceFrame(ctx, this.piece, this.reduced, w, h, hole);
  }

  /** Two lights climbing the table's own side rails, outside the playfield. */
  drawCabinet(ctx) {
    const m = this.main;
    if (!m || !MAJOR.has(m.tier)) return;
    const a = this.strength();
    const y = this.reduced ? TABLE_H / 2 : TABLE_H * (1.1 - 1.3 * ((m.age * 0.9) % 1));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const x of [0, TABLE_W]) {
      for (let i = 0; i < 5; i++) glow(ctx, x, y + i * (this.reduced ? 90 : 34), 22 - i * 3, m.color, a * (0.8 - i * 0.14));
    }
    ctx.restore();
  }
}

function beam(ctx, ax, ay, bx, by, color, alpha, grow) {
  if (grow <= 0 || alpha <= 0) return;
  const dx = (bx - ax) * grow;
  const dy = (by - ay) * grow;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  // A tapered shaft of light: wide at the orrery, a point at the far end.
  const g = ctx.createLinearGradient(ax, ay, ax + dx, ay + dy);
  g.addColorStop(0, withAlpha(color, alpha));
  g.addColorStop(1, withAlpha(color, alpha * 0.35));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(ax + nx * 9, ay + ny * 9);
  ctx.lineTo(ax + dx, ay + dy);
  ctx.lineTo(ax - nx * 9, ay - ny * 9);
  ctx.closePath();
  ctx.fill();
}

function drawShockwaves(ctx, m, a, still) {
  // V3.2's scale again: three waves reaching across the table. It is all under the balls.
  for (let i = 0; i < 3; i++) {
    const p = still ? (i + 1) / 4 : clamp01((m.age - i * 0.2) / 0.9);
    if (p <= 0 || p >= 1) continue;
    const r = 40 + 330 * (still ? p : easeOut(p));
    ctx.strokeStyle = withAlpha(IVORY, a * (1 - p) * 0.85);
    ctx.lineWidth = 7 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(O.x, O.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(C.brass, a * (1 - p) * 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(O.x, O.y, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Orbital rings that wind up faster and faster, then lock into line. */
function drawOrbits(ctx, m, a, still) {
  const t = still ? 0 : m.age;
  const turn = 1.5 * t + 3.4 * t * t;
  const lock = still ? 1 : easeOut((m.age - m.dur * 0.62) / 0.3);
  [84, 112, 142].forEach((r, i) => {
    const dir = i % 2 ? -1 : 1;
    const base = (dir * turn * (1 - i * 0.18)) * (1 - lock) - (Math.PI / 2) * lock;
    ctx.strokeStyle = withAlpha(C.brassHi, a * 0.55);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(O.x, O.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(m.color, a * 0.9);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(O.x, O.y, r, base - 0.7 * (1 - lock) - 0.12, base);
    ctx.stroke();
    const x = O.x + Math.cos(base) * r;
    const y = O.y + Math.sin(base) * r;
    glow(ctx, x, y, 12 + i * 2, m.color, a);
    ctx.fillStyle = withAlpha('#fffdf2', a);
    ctx.beginPath();
    ctx.arc(x, y, 3.2 + i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** The five floor figures light one after another: only the stars and lines the player has lit. */
function drawConstellations(ctx, progress, m, a, still) {
  CONSTELLATIONS.forEach((c, i) => {
    const t = still ? 1 : clamp01((m.age - 0.2 - i * 0.18) / 0.3);
    if (t <= 0) return;
    const [bx, by, bw, bh] = FLOOR_FIGURES[c.id];
    const pos = c.stars.map(([sx, sy]) => [bx + sx * bw, by + sy * bh]);
    const lit = progress.lit.get(c.id);
    const full = progress.restored(c.id);
    for (const [p, q] of c.lines) {
      if (!full && !(lit.has(c.nodes[p]) && lit.has(c.nodes[q]))) continue;
      ctx.strokeStyle = withAlpha(c.color, a * 0.95);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(...pos[p]);
      ctx.lineTo(pos[p][0] + (pos[q][0] - pos[p][0]) * t, pos[p][1] + (pos[q][1] - pos[p][1]) * t);
      ctx.stroke();
    }
    c.nodes.forEach((n, j) => {
      if (!full && !lit.has(n)) return;
      glow(ctx, pos[j][0], pos[j][1], 18, c.color, a * t);
      ctx.fillStyle = withAlpha('#fffbe9', a * t);
      star(ctx, pos[j][0], pos[j][1], 6.5, 4, 0.3);
      ctx.fill();
    });
  });
}

/** Super jackpot and finale: an eclipse corona, long rose-and-gold rays turning slowly. */
function drawCorona(ctx, m, a, still) {
  const reach = still ? 260 : 120 + 300 * easeOut(m.age / 0.7);
  const turn = still ? 0 : m.age * 0.5;
  for (let i = 0; i < 16; i++) {
    const ang = turn + (i * Math.PI) / 8;
    const len = i % 2 ? reach * 0.68 : reach;
    const w = i % 2 ? 0.07 : 0.13;
    ctx.fillStyle = withAlpha(i % 2 ? GOLD : ROSE, a * 0.48);
    ctx.beginPath();
    ctx.moveTo(O.x + Math.cos(ang - w) * 60, O.y + Math.sin(ang - w) * 60);
    ctx.lineTo(O.x + Math.cos(ang) * len, O.y + Math.sin(ang) * len);
    ctx.lineTo(O.x + Math.cos(ang + w) * 60, O.y + Math.sin(ang + w) * 60);
    ctx.closePath();
    ctx.fill();
  }
  // The eclipse itself: a dark disc ringed in rose, standing on the orrery.
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = `rgba(10,4,18,${0.72 * a})`;
  ctx.beginPath();
  ctx.arc(O.x, O.y, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha(ROSE, a);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
}

/** Jackpot: hard-edged gold octagons struck outward from the shot that paid. */
function drawOctagons(ctx, m, a, still) {
  for (let i = 0; i < 3; i++) {
    const p = still ? (i + 1) / 4 : clamp01((m.age - i * 0.13) / 0.6);
    if (p <= 0 || p >= 1) continue;
    const r = 20 + 130 * (still ? p : easeOut(p));
    ctx.strokeStyle = withAlpha(m.color, a * (1 - p));
    ctx.lineWidth = 6 * (1 - p) + 1.5;
    ctx.beginPath();
    for (let s = 0; s <= 8; s++) {
      const ang = Math.PI / 8 + (s * Math.PI) / 4;
      ctx.lineTo(m.x + Math.cos(ang) * r, m.y + Math.sin(ang) * r);
    }
    ctx.stroke();
  }
}

/** Combo ×4: one gold ring thrown from the shot that made it. */
function drawSurge(ctx, m, a, still) {
  const p = still ? 0.5 : clamp01(m.age / 0.55);
  if (p >= 1) return;
  ctx.strokeStyle = withAlpha(GOLD, a * (1 - p));
  ctx.lineWidth = 6 * (1 - p) + 1.5;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 30 + 110 * (still ? p : easeOut(p)), 0, Math.PI * 2);
  ctx.stroke();
}

/** Combo: one spinning arc around the shot's insert for every link in the run. */
function drawComboArcs(ctx, m, a, still) {
  const links = m.level + 1;
  const t = still ? 0 : m.age;
  for (let i = 0; i < links; i++) {
    const r = 24 + i * 11 + (still ? 0 : 14 * easeOut(t / 0.3));
    const base = t * (9 - i) + (i * Math.PI * 2) / links;
    ctx.strokeStyle = withAlpha(i % 2 ? C.brassHi : IVORY, a * 0.9);
    ctx.lineWidth = 3.5;
    for (const half of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, base + half, base + half + 1.5);
      ctx.stroke();
    }
  }
}

/** Skill shot: a lance of chevrons driven from the plunger lane into the ramp it found. */
function drawLance(ctx, m, a, still) {
  const [x0, y0] = [PLUNGER.x, PLUNGER.restY];
  const grow = still ? 1 : easeOut(m.age / 0.35);
  beam(ctx, x0, y0, m.x, m.y, C.brassHi, a * 0.55, grow);
  const ang = Math.atan2(m.y - y0, m.x - x0);
  for (let i = 0; i < 6; i++) {
    const p = still ? (i + 0.5) / 6 : (i / 6 + m.age * 1.2) % 1;
    if (p > grow) continue;
    const x = x0 + (m.x - x0) * p;
    const y = y0 + (m.y - y0) * p;
    ctx.strokeStyle = withAlpha('#fffbe9', a * 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(ang - 0.7) * 13, y - Math.sin(ang - 0.7) * 13);
    ctx.lineTo(x, y);
    ctx.lineTo(x - Math.cos(ang + 0.7) * 13, y - Math.sin(ang + 0.7) * 13);
    ctx.stroke();
  }
}

/** Brass shards and starlight spiralling out: a fixed number, placed by index. */
function drawMotes(ctx, m, a, k) {
  for (let i = 0; i < m.motes; i++) {
    const seed = (i * 0.618034) % 1;
    const p = clamp01(k * 1.25 - seed * 0.25);
    if (p <= 0 || p >= 1) continue;
    const ang = i * 2.399963 + m.age * (0.6 + seed);
    const r = 30 + (m.tier === 'jackpot' ? 150 : 300) * easeOut(p) * (0.45 + seed * 0.55);
    const x = m.x + Math.cos(ang) * r;
    const y = m.y + Math.sin(ang) * r;
    ctx.fillStyle = withAlpha(i % 3 ? m.color : C.brassHi, a * (1 - p));
    if (i % 3) {
      star(ctx, x, y, 2.2 + seed * 2.4, 4, 0.3);
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y - 4.5);
      ctx.lineTo(x + 2.2, y);
      ctx.lineTo(x, y + 4.5);
      ctx.lineTo(x - 2.2, y);
      ctx.closePath();
    }
    ctx.fill();
  }
}

/** The engraved plate that names the achievement and counts up its real award. */
function drawBanner(ctx, m, still) {
  const major = MAJOR.has(m.tier);
  const a = Math.min(1, (m.dur - m.age) / (m.dur * 0.25));
  const pop = still ? 1 : 1 + 0.3 * (1 - easeOut(m.age / 0.2));
  const value = fmt((m.v ?? 0) * (still ? 1 : 0.3 + 0.7 * easeOut(m.age / 0.4)));
  const x = O.x;
  // Low and narrow: between the slingshots and above the flipper pivots, clear of the orrery.
  const small = m.tier === 'combo';
  const extra = m.also.length ? 18 : 0;
  // With a listed line the plate sits a little higher, so the flippers' pivots never cover it.
  const y = (major ? 643 : 652) - (extra ? 3 : 0);
  const w = extra ? 304 : major ? 268 : small ? 204 : 240;
  const h = (major ? 72 : small ? 48 : 54) + extra;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  const plate = (inset, notch) => {
    const l = -w / 2 + inset;
    const t = -h / 2 + inset;
    ctx.beginPath();
    ctx.moveTo(l + notch, t);
    ctx.lineTo(-l - notch, t);
    ctx.lineTo(-l + notch * 0.6, 0);
    ctx.lineTo(-l - notch, -t);
    ctx.lineTo(l + notch, -t);
    ctx.lineTo(l - notch * 0.6, 0);
    ctx.closePath();
  };
  plate(0, 12);
  ctx.fillStyle = 'rgba(8,6,22,0.86)';
  ctx.fill();
  ctx.strokeStyle = C.brassHi;
  ctx.lineWidth = 2;
  ctx.stroke();
  plate(4, 10);
  ctx.strokeStyle = withAlpha(m.color, 0.7);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  const gold = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  gold.addColorStop(0, '#ffffff');
  gold.addColorStop(0.55, m.color);
  gold.addColorStop(1, C.brass);
  const line = (text, dy, size, fill, spacing) => {
    // Long titles shrink to stay inside the plate.
    for (ctx.font = font(size, '700'); size > 8 && ctx.measureText?.(text)?.width + spacing * text.length > w - 44; ) ctx.font = font(--size, '700');
    ctx.fillStyle = fill;
    spacedText(ctx, text, 0, dy, spacing);
  };
  const top = -extra / 2;
  if (major) {
    line(m.title, top - 21, 16, gold, 2);
    line(`+${value}`, top + 3, 27, gold, 1);
    line(m.sub, top + 25, 10, C.parchment, 3);
  } else {
    line(m.title, top - (h - extra) / 4, small ? 15 : 14, m.color, 2);
    line(`+${value}`, top + (h - extra) / 4 - 1, small ? 19 : 21, gold, 1);
  }
  if (extra) line(m.also.join('  ·  '), h / 2 - 12, 13, '#ffffff', 0);
  ctx.restore();
}
