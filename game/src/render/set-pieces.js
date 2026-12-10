// Set pieces: the large moments, one shape per event so each is known at a glance, even small.
// Floor art is painted under the balls; frame art is clipped to outside the playfield. Neither
// scores, times or moves anything, and all motion is a function of age and index, so frames repeat.

import { CONSTELLATIONS } from '../rules/constellations.js';
import { ORRERY_INSERT, TABLE_H, TABLE_W } from '../table/table-layout.js';
import { C, font, glow, spacedText, star, withAlpha } from './palette.js';
import { drawPhoenix, drawPhoenixLight } from './phoenix-art.js';

/** A higher rank takes the stage; dur is in seconds. */
export const PIECES = {
  jackpot: { rank: 2, dur: 1.1 },
  constellation: { rank: 3, dur: 2.6 },
  phoenix: { rank: 4, dur: 3.2 },
  multiball: { rank: 5, dur: 2.4 },
  radiant: { rank: 5, dur: 2.4 },
  resonance: { rank: 5, dur: 1.8 },
  syzygy: { rank: 6, dur: 2 },
  eclipse: { rank: 6, dur: 3 },
  super: { rank: 7, dur: 2.4 },
  finale: { rank: 8, dur: 3.2 },
  finaleWon: { rank: 9, dur: 3.5 },
};

const GOLD = '#ffd65a';
const IVORY = '#fff3c9';
const ROSE = '#ff8fb1';
const CYAN = '#6fe3ff';
const SUN = { x: 128, y: 334 };
const MID = { x: TABLE_W / 2, y: 430 };
const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (k) => 1 - (1 - clamp01(k)) ** 3;

/** The set piece a cue deserves, or null. `title` only where no award plate names the event. */
export function pieceFor(c) {
  if (c.type === 'constellation') {
    const def = CONSTELLATIONS.find((x) => x.id === c.id);
    return def ? { kind: 'constellation', def, title: def.name, sub: 'CONSTELLATION RESTORED', colors: [def.color, IVORY] } : null;
  }
  if (c.type === 'jackpot') {
    if (c.tier === 'super') return { kind: 'super', colors: [ROSE, GOLD] };
    if (c.tier === 'phoenix') return { kind: 'phoenix', colors: [C.ember, GOLD] };
    return { kind: 'jackpot', colors: [GOLD, IVORY] };
  }
  if (c.type !== 'event') return null;
  switch (c.name) {
    case 'multiball': return { kind: 'multiball', title: 'MULTIBALL', sub: 'THE TWIN MOONS RISE', colors: [CYAN, C.lunar] };
    case 'radiant': return { kind: 'radiant', title: 'SOLAR PHOENIX', sub: 'RADIANT  ·  EVERY SCORE ×2', colors: [GOLD, C.ember] };
    case 'eclipse': return { kind: 'eclipse', title: 'ECLIPSE', sub: 'LOOP THE DEEP ROUTE', colors: [ROSE, C.deep] };
    case 'finale': return { kind: 'finale', title: 'WIZARD MODE', sub: 'THE LAST OBSERVATORY', colors: [GOLD, IVORY] };
    case 'syzygy': return { kind: 'syzygy', colors: [C.solar, C.lunar, C.deep] };
    case 'finaleWon': return { kind: 'finaleWon', colors: [GOLD, ROSE, CYAN, IVORY] };
    default: return null;
  }
}

/** 0..1: in over 0.12 s, out over the last third. */
export const pieceStrength = (p) => (p ? clamp01(Math.min(p.age / 0.12, (p.dur - p.age) / (p.dur * 0.33))) : 0);

/** A soft wave of light, not a drawn circle: it fades on both of its edges. */
function ring(ctx, x, y, r, color, alpha, width) {
  if (r <= 0 || alpha <= 0) return;
  const g = ctx.createRadialGradient(x, y, Math.max(0, r - width * 2.5), x, y, r + width);
  g.addColorStop(0, withAlpha(color, 0));
  g.addColorStop(0.7, withAlpha(color, alpha));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r + width, 0, TAU);
  ctx.arc(x, y, Math.max(0, r - width * 2.5), 0, TAU, true);
  ctx.fill();
}

/** Shafts of light that die away along their length, each with a brighter core. `half` is a wedge's half angle. */
function rays(ctx, x, y, n, r0, r1, half, colors, alpha, turn) {
  if (r1 <= r0 || alpha <= 0) return;
  const fades = colors.map((c) => {
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    g.addColorStop(0, withAlpha(c, Math.min(1, alpha * 1.5)));
    g.addColorStop(0.55, withAlpha(c, alpha * 0.6));
    g.addColorStop(1, withAlpha(c, 0));
    return g;
  });
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU + 0.35 * half * Math.sin(i * 7.1);
    const len = r1 * (0.7 + 0.3 * Math.abs(Math.sin(i * 12.9)));
    ctx.fillStyle = fades[i % colors.length];
    for (const w of [half, half * 0.4]) {
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a - w) * len, y + Math.sin(a - w) * len);
      ctx.lineTo(x + Math.cos(a + w) * len, y + Math.sin(a + w) * len);
      ctx.fill();
    }
  }
}

/** Sparks that drift upward and burn out, each on its own cycle. */
function embers(ctx, x, y, n, spread, rise, color, alpha, age) {
  for (let i = 0; i < n; i++) {
    const seed = Math.abs(Math.sin(i * 91.7));
    const k = (age * (0.45 + seed * 0.5) + i * 0.618) % 1;
    const px = x + Math.sin(i * 12.9) * spread + Math.sin(age * 2 + i) * 14 * k;
    const py = y + Math.cos(i * 4.7) * spread * 0.35 - rise * k * (0.5 + seed);
    glow(ctx, px, py, (3 + 6 * seed) * (1 - k * 0.6), color, alpha * Math.sin(Math.PI * Math.min(1, k * 1.15)));
  }
}

/** The eclipse: the Moon slides over a burning Sun, and the corona opens as the light goes out. */
function eclipse(ctx, p, a, age) {
  const { x, y } = MID;
  const R = 88;
  const cover = easeOut(age / 1.1);
  const mx = x - R * 1.9 * (1 - cover);
  const my = y - R * 0.5 * (1 - cover);
  // Night gathers from the edges. The lamps and targets are drawn after this, so they stay lit.
  ctx.globalCompositeOperation = 'source-over';
  const night = ctx.createRadialGradient(x, y, R, x, y, 560);
  night.addColorStop(0, `rgba(10,3,26,${0.4 * a})`);
  night.addColorStop(1, `rgba(3,1,10,${0.72 * a})`);
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y, R * 3.4, C.deep, 0.65 * a);
  // The corona: broad petals, then fine filaments, turning slowly against each other.
  rays(ctx, x, y, 14, R * 0.9, R * 3.1, 0.15, [ROSE, C.deep], 0.3 * a * cover, age * 0.07);
  const fine = ctx.createRadialGradient(x, y, R, x, y, R * 2.7);
  fine.addColorStop(0, `rgba(255,243,214,${0.85 * a * cover})`);
  fine.addColorStop(0.35, `rgba(255,143,177,${0.4 * a * cover})`);
  fine.addColorStop(1, 'rgba(180,140,255,0)');
  ctx.strokeStyle = fine;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const ang = (i / 110) * TAU - age * 0.05;
    const len = R * (1.25 + 1.4 * Math.abs(Math.sin(i * 12.9)) ** 2 + 0.12 * Math.sin(age * 2.2 + i * 3));
    const bend = ang + 0.16 * Math.sin(i * 5.3);
    ctx.moveTo(x + Math.cos(ang) * R, y + Math.sin(ang) * R);
    ctx.quadraticCurveTo(x + Math.cos(ang) * len * 0.7, y + Math.sin(ang) * len * 0.7, x + Math.cos(bend) * len, y + Math.sin(bend) * len);
  }
  ctx.stroke();
  // The Sun behind: granular warmth that shows until the Moon has covered it.
  const sun = ctx.createRadialGradient(x, y, 0, x, y, R);
  sun.addColorStop(0, `rgba(255,250,220,${a})`);
  sun.addColorStop(0.72, `rgba(255,190,70,${a})`);
  sun.addColorStop(1, `rgba(255,110,60,${a})`);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, TAU);
  ctx.fill();
  // The Moon is a ball, not a hole: earthshine on one side, a lit limb on the other.
  const moon = ctx.createRadialGradient(mx - R * 0.35, my - R * 0.4, R * 0.1, mx, my, R * 1.02);
  moon.addColorStop(0, `rgba(52,38,82,${a})`);
  moon.addColorStop(0.55, `rgba(18,10,34,${a})`);
  moon.addColorStop(1, `rgba(2,0,8,${a})`);
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(mx, my, R, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  ring(ctx, x, y, R + 2, IVORY, 0.9 * a * cover, 5);
  for (const [ang, h] of [[0.5, 15], [2.4, 22], [3.9, 12], [5.3, 18]]) {
    ctx.strokeStyle = withAlpha('#ff5a7a', 0.85 * a * cover);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + Math.cos(ang) * R, y + Math.sin(ang) * R, h * (0.85 + 0.15 * Math.sin(age * 3 + ang)), ang - 1.7, ang + 1.7);
    ctx.stroke();
  }
  // The diamond ring: one flare as the last sunlight slips past the limb.
  const d = clamp01((age - 0.75) / 0.9);
  if (d > 0 && d < 1) {
    const flare = Math.sin(Math.PI * d);
    const fx = x + R * 0.72;
    const fy = y + R * 0.69;
    glow(ctx, fx, fy, 30 + 90 * flare, '#ffffff', a * flare);
    rays(ctx, fx, fy, 4, 4, 60 + 120 * flare, 0.035, ['#ffffff'], a * flare * 0.8, 0.4);
  }
}

const RINGS = [
  { r: 214, tilt: 1.22, spin: 0.55, roll: 0.35, color: GOLD },
  { r: 182, tilt: 1.05, spin: -0.8, roll: -0.7, color: IVORY },
  { r: 150, tilt: 1.38, spin: 1.1, roll: 1.45, color: GOLD },
];

/** One half of the armillary: `front` is the half toward the player, drawn above the table's hardware. */
function armillary(ctx, a, grow, age, front) {
  RINGS.forEach((ring3, n) => {
    const tilt = ring3.tilt + 0.18 * Math.sin(age * 0.9 + n * 2);
    const roll = ring3.roll + age * ring3.spin;
    const point = (i, k = 1) => {
      const t = (i / 72) * TAU;
      const px = Math.cos(t) * ring3.r * grow * k;
      const flat = Math.sin(t) * ring3.r * grow * k;
      const py = flat * Math.cos(tilt);
      return [MID.x + px * Math.cos(roll) - py * Math.sin(roll), MID.y + px * Math.sin(roll) + py * Math.cos(roll), flat * Math.sin(tilt)];
    };
    const arc = new Array(73).fill(0).map((_, i) => point(i));
    const path = () => {
      ctx.beginPath();
      for (let i = 0; i < 72; i++) {
        if ((arc[i][2] + arc[i + 1][2] >= 0) !== front) continue;
        ctx.moveTo(arc[i][0], arc[i][1]);
        ctx.lineTo(arc[i + 1][0], arc[i + 1][1]);
      }
    };
    // A brass band: its shadow, its metal, its glint. The far half is smaller in light.
    const dim = front ? 1 : 0.45;
    for (const [width, color, alpha, mode] of [[11, '#1c0f06', 0.75, 'source-over'], [6.5, '#b9822f', 1, 'source-over'], [2.2, ring3.color, 1, 'lighter'], [14, ring3.color, 0.16, 'lighter']]) {
      ctx.globalCompositeOperation = mode;
      ctx.strokeStyle = withAlpha(color, alpha * dim * a);
      ctx.lineWidth = width * (front ? 1 : 0.65);
      ctx.lineCap = 'round';
      path();
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = withAlpha(IVORY, 0.8 * dim * a);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 72; i += 3) {
      if ((arc[i][2] >= 0) !== front) continue;
      const [ix, iy] = point(i, 0.955);
      ctx.moveTo(ix, iy);
      ctx.lineTo(arc[i][0], arc[i][1]);
    }
    ctx.stroke();
  });
  ctx.globalCompositeOperation = 'lighter';
}

/** A crescent moon, horns turned by `rot`. */
function crescent(ctx, x, y, r, rot, color, alpha) {
  ctx.fillStyle = withAlpha(color, alpha);
  ctx.beginPath();
  ctx.arc(x, y, r, rot - 2.2, rot + 2.2);
  ctx.quadraticCurveTo(x + Math.cos(rot) * r * 1.45, y + Math.sin(rot) * r * 1.45, x + Math.cos(rot - 2.2) * r, y + Math.sin(rot - 2.2) * r);
  ctx.fill();
}

/** One constellation drawn into a box: each line traces itself, then its star bursts. */
function figure(ctx, def, x, y, w, h, color, alpha, age, big) {
  const at = ([u, v]) => [x + u * w, y + v * h];
  ctx.lineCap = 'round';
  def.lines.forEach(([i, j], n) => {
    const k = easeOut((age - 0.1 - n * 0.2) / 0.3);
    if (k <= 0) return;
    const [ax, ay] = at(def.stars[i]);
    const [bx, by] = at(def.stars[j]);
    for (const [width, col, al] of [[big ? 13 : 5, color, 0.45], [big ? 4 : 1.5, '#ffffff', 0.95]]) {
      ctx.strokeStyle = withAlpha(col, alpha * al);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k);
      ctx.stroke();
    }
  });
  def.stars.forEach((s, n) => {
    const k = clamp01((age - n * 0.16) / 0.3);
    if (k <= 0) return;
    const [sx, sy] = at(s);
    const r = (big ? 17 : 5) * (1 + 1.2 * Math.sin(Math.PI * k) * 0.8);
    glow(ctx, sx, sy, r * 3, color, 0.8 * alpha);
    star(ctx, sx, sy, r, 4, 0.32);
    ctx.fillStyle = withAlpha('#ffffff', alpha);
    ctx.fill();
    if (big) ring(ctx, sx, sy, 20 + 60 * easeOut(k), color, alpha * (1 - k), 4);
  });
}

const FLOOR = {
  jackpot(ctx, p, a, grow, age) {
    rays(ctx, MID.x, MID.y, 20, 34, 70 + 200 * grow, 0.07, p.colors, 0.5 * a, age * 0.7);
    ring(ctx, MID.x, MID.y, 40 + 200 * grow, GOLD, a * (1 - grow * 0.7), 8);
  },
  multiball(ctx, p, a, grow, age) {
    for (let i = 0; i < 3; i++) {
      const k = clamp01((age - i * 0.25) / 1.1);
      ring(ctx, MID.x, MID.y, 30 + 300 * easeOut(k), p.colors[i % 2], a * (1 - k), 14 * (1 - k) + 2);
    }
    // The twin moons leave the centre on opposite spiral arms.
    for (const side of [0, Math.PI]) {
      for (let j = 14; j >= 0; j--) {
        const g = easeOut((age - j * 0.035) / 1.3);
        const ang = side - 1.2 + g * 3.9;
        const r = 30 + 160 * g;
        const x = MID.x + Math.cos(ang) * r;
        const y = MID.y + Math.sin(ang) * r * 0.9;
        if (j) glow(ctx, x, y, 26 - j, CYAN, a * 0.3 * (1 - j / 15));
        else {
          glow(ctx, x, y, 90, CYAN, 0.55 * a);
          ctx.globalCompositeOperation = 'source-over';
          crescent(ctx, x, y, 52, ang + Math.PI, '#eaf6ff', a);
          ctx.globalCompositeOperation = 'lighter';
        }
      }
    }
  },
  constellation(ctx, p, a, grow, age) {
    rays(ctx, MID.x, 380, 14, 60, 330, 0.05, p.colors, 0.2 * a, age * 0.15);
  },
  phoenix(ctx, p, a, grow, age) {
    drawPhoenixLight(ctx, a, age);
  },
  radiant(ctx, p, a, grow, age) {
    rays(ctx, SUN.x, SUN.y, 22, 52, 760 * grow, 0.065, p.colors, 0.27 * a, age * 0.35);
    glow(ctx, SUN.x, SUN.y, 80 + 150 * grow, GOLD, 0.85 * a);
    for (let i = 0; i < 3; i++) {
      const k = clamp01((age - i * 0.3) / 1);
      ring(ctx, SUN.x, SUN.y, 50 + 420 * easeOut(k), p.colors[i % 2], a * (1 - k), 16 * (1 - k) + 2);
    }
  },
  eclipse(ctx, p, a, grow, age) {
    eclipse(ctx, p, a, age);
  },
  finale(ctx, p, a, grow, age) {
    // The dome opens: a column of light, the armillary's far half, and all five figures round it.
    glow(ctx, MID.x, MID.y, 330 * grow, GOLD, 0.4 * a);
    rays(ctx, MID.x, MID.y, 22, 60, 560 * grow, 0.05, p.colors, 0.22 * a, age * 0.16);
    const column = ctx.createLinearGradient(MID.x - 90, 0, MID.x + 90, 0);
    column.addColorStop(0, 'rgba(255,214,90,0)');
    column.addColorStop(0.5, `rgba(255,243,201,${0.42 * a * grow})`);
    column.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = column;
    ctx.fillRect(MID.x - 90, 0, 180, MID.y);
    armillary(ctx, a, grow, age, false);
    CONSTELLATIONS.forEach((def, i) => {
      const ang = -Math.PI / 2 + (i / CONSTELLATIONS.length) * TAU + age * 0.22;
      const r = 196 * grow;
      figure(ctx, def, MID.x + Math.cos(ang) * r - 42, MID.y + Math.sin(ang) * r - 30, 84, 60, def.color, a, age - i * 0.18, false);
    });
    // The heart of the instrument: a small sun with a lit side.
    const core = ctx.createRadialGradient(MID.x - 10, MID.y - 12, 2, MID.x, MID.y, 36 * grow);
    core.addColorStop(0, `rgba(255,255,245,${a})`);
    core.addColorStop(0.5, `rgba(255,206,86,${a})`);
    core.addColorStop(1, `rgba(150,80,20,${a * 0.9})`);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(MID.x, MID.y, 36 * grow, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    embers(ctx, MID.x, MID.y + 60, 50, 220, 240, '#ffe9a0', a, age);
  },
};

/** Big engraved name across the floor, punched in. Under the balls like the rest of the floor. */
function title(ctx, p, a, still) {
  const pop = still ? 1 : 1 + 0.5 * (1 - easeOut(p.age / 0.28));
  ctx.save();
  ctx.translate(ORRERY_INSERT.x, 562);
  ctx.scale(pop, pop);
  ctx.globalAlpha = a;
  ctx.textBaseline = 'middle';
  const line = (text, y, size, fill, spacing) => {
    for (ctx.font = font(size, '700'); size > 10 && ctx.measureText?.(text)?.width + spacing * text.length > 330; ) ctx.font = font(--size, '700');
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.22;
    ctx.strokeStyle = 'rgba(8,4,20,0.92)';
    ctx.strokeText?.(text, spacing / 2, y);
    ctx.fillStyle = fill;
    spacedText(ctx, text, 0, y, spacing);
  };
  line(p.title, 0, 52, p.colors[0], 3);
  line(p.sub, 36, 16, IVORY, 3);
  ctx.restore();
}

/** Colour and height of the light an event throws over the hardware. */
const SPILL = { eclipse: ['#9a5cff', 430], finale: ['#ffd65a', 430] };

/** Playfield layer. Reduced motion holds each figure at its full shape and only fades it. */
export function drawPieceFloor(ctx, p, still) {
  const a = pieceStrength(p);
  if (!a) return;
  const age = still ? 1.2 : p.age;
  const grow = easeOut(age / 0.7);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  FLOOR[p.kind]?.(ctx, p, a, grow, age);
  ctx.restore();
}

/**
 * Over the ramps and planets, where it can be read: the restored figure and the event's name.
 * A disc round every floor ball is cut out first, so this layer never touches one.
 */
export function drawPieceSky(ctx, p, still, balls) {
  const a = pieceStrength(p);
  if (!a || !(p.title || p.def || SPILL[p.kind] || p.kind === 'phoenix')) return;
  ctx.save();
  for (const b of balls) {
    ctx.beginPath();
    ctx.rect(0, 0, TABLE_W, TABLE_H);
    ctx.arc(b.x, b.y, b.r * 2.6, 0, TAU);
    ctx.clip('evenodd');
  }
  // Reduced motion holds the bird at full spread and only fades it.
  if (p.kind === 'phoenix') drawPhoenix(ctx, a, still ? 1.5 : p.age);
  const lit = SPILL[p.kind];
  if (lit) {
    // The event's light falls on ramps and planets too, so it belongs to the table.
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, MID.x, lit[1], 380, lit[0], (still ? 0.18 : 0.2 + 0.16 * (1 - clamp01(p.age / 0.8))) * a);
    if (p.kind === 'finale') armillary(ctx, a, easeOut((still ? 1.2 : p.age) / 0.7), still ? 1.2 : p.age, true);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (p.def) figure(ctx, p.def, 82, 240, 364, 270, p.colors[0], a, still ? 1.2 : p.age, true);
  if (p.title) title(ctx, p, a, still);
  ctx.restore();
}

const FRAME = {
  jackpot(ctx, p, a, age, w, h) {
    for (let i = 0; i < 44; i++) {
      const x = ((i * 397) % 997) / 997 * w;
      const y = (((i * 211) % 401) / 401) * h * 0.55 + age * (260 + (i % 5) * 60) - 80;
      star(ctx, x, y, 11 + (i % 3) * 4, 4, 0.36);
      ctx.fillStyle = withAlpha(i % 3 ? GOLD : IVORY, a);
      ctx.fill();
    }
  },
  constellation(ctx, p, a, age, w, h) {
    for (let i = 0; i < 26; i++) {
      const k = clamp01((age - (i % 9) * 0.08) / 0.3);
      const x = (i % 2 ? 0.2 + ((i * 13) % 8) / 100 : 0.73 + ((i * 7) % 8) / 100) * w;
      const y = (((i * 241) % 307) / 307) * h;
      const r = (6 + (i % 4) * 4) * k * (1 + 0.25 * Math.sin(age * 9 + i));
      if (r <= 0) continue;
      glow(ctx, x, y, r * 3, p.colors[0], 0.7 * a);
      star(ctx, x, y, r, 4, 0.25);
      ctx.fillStyle = withAlpha('#ffffff', a);
      ctx.fill();
    }
  },
  phoenix(ctx, p, a, age, w, h) {
    embers(ctx, w * 0.2, h, 40, w * 0.1, h * 0.95, GOLD, a, age);
    embers(ctx, w * 0.8, h, 40, w * 0.1, h * 0.95, GOLD, a, age);
    for (let i = 0; i < 30; i++) {
      const x = (i % 2 ? 0.16 + ((i * 37) % 11) / 100 : 0.73 + ((i * 53) % 11) / 100) * w;
      const r = (4 + (i % 4) * 3) * Math.max(0, Math.sin(age * 4 + i * 1.7));
      if (r <= 0.5) continue;
      star(ctx, x, (((i * 241) % 307) / 307) * h, r, 4, 0.22);
      ctx.fillStyle = withAlpha(IVORY, a);
      ctx.fill();
    }
  },
  radiant: flames,
  finaleWon(ctx, p, a, age, w, h) {
    // Seven fireworks, one after another, on both sides of the table.
    const spots = [[0.24, 0.3], [0.76, 0.22], [0.17, 0.68], [0.83, 0.6], [0.27, 0.12], [0.73, 0.82], [0.2, 0.46]];
    spots.forEach(([u, v], i) => {
      const k = clamp01((age - i * 0.32) / 1);
      if (k <= 0 || k >= 1) return;
      const col = p.colors[i % p.colors.length];
      const r = 20 + 170 * easeOut(k);
      glow(ctx, u * w, v * h, 60 + r * 0.5, col, (1 - k) * a);
      for (let j = 0; j < 22; j++) {
        const ang = (j / 22) * TAU + i;
        ctx.strokeStyle = withAlpha(col, (1 - k * k) * a);
        ctx.lineWidth = 3.5 * (1 - k) + 1;
        ctx.beginPath();
        ctx.moveTo(u * w + Math.cos(ang) * r * 0.62, v * h + Math.sin(ang) * r * 0.62 + 40 * k * k);
        ctx.lineTo(u * w + Math.cos(ang) * r, v * h + Math.sin(ang) * r + 60 * k * k);
        ctx.stroke();
      }
    });
  },
};

/** Tongues of fire climbing both sides of the table: hot at the foot, gone at the tip. */
function flames(ctx, p, a, age, w, h) {
  const up = easeOut(age / 0.6);
  const fade = ctx.createLinearGradient(0, h, 0, h * 0.3);
  fade.addColorStop(0, withAlpha(GOLD, 0.2 * a));
  fade.addColorStop(0.45, withAlpha(p.colors[0], 0.22 * a));
  fade.addColorStop(1, withAlpha(p.colors[1], 0));
  ctx.fillStyle = fade;
  for (let i = 0; i < 22; i++) {
    const x = (i < 11 ? 0.13 + (i % 11) * 0.0165 : 0.705 + (i % 11) * 0.0165) * w;
    const len = h * (0.3 + ((i * 7) % 11) / 22) * up * (1 + 0.16 * Math.sin(age * 11 + i * 2));
    const lean = 18 * Math.sin(age * 7 + i);
    for (const [wide, tall] of [[30, 1], [13, 0.68]]) {
      ctx.beginPath();
      ctx.moveTo(x - wide, h);
      ctx.bezierCurveTo(x - wide, h - len * tall * 0.4, x - lean, h - len * tall * 0.6, x + lean, h - len * tall);
      ctx.bezierCurveTo(x + lean * 0.3, h - len * tall * 0.55, x + wide, h - len * tall * 0.35, x + wide, h);
      ctx.fill();
    }
  }
  embers(ctx, w * 0.21, h, 26, w * 0.09, h * 0.8, p.colors[1], a, age);
  embers(ctx, w * 0.79, h, 26, w * 0.09, h * 0.8, p.colors[1], a, age);
}

/** Screen layer around the table: one burst in the event's colours. `hole` is the playfield. */
export function drawPieceFrame(ctx, p, still, w, h, hole) {
  const a = pieceStrength(p);
  if (!a) return;
  const age = still ? 1 : p.age;
  const cx = w / 2;
  const cy = h * 0.52;
  // One bright hit, then a steady glow: no strobing.
  const hit = still ? 0 : 1 - clamp01(p.age / 0.8);
  const small = p.kind === 'jackpot';
  const level = a * (still ? 0.6 : 1) * (small ? 0.6 : 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  hole.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip('evenodd');
  if (p.kind === 'eclipse') {
    ctx.fillStyle = `rgba(4,0,12,${0.3 * a})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(cx, cy, 240, cx, cy, 780);
  g.addColorStop(0, withAlpha(p.colors[0], (0.3 + 0.35 * hit) * level));
  g.addColorStop(0.55, withAlpha(p.colors[1], (0.1 + 0.18 * hit) * level));
  g.addColorStop(1, withAlpha(p.colors[1], 0.06 * level));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  rays(ctx, cx, cy, p.kind === 'eclipse' ? 44 : 28, 250, 950, 0.045, p.colors, (0.1 + 0.22 * hit) * level, age * 0.22);
  if (!still) {
    for (let i = 0; i < (small ? 1 : 3); i++) {
      const k = clamp01((p.age - i * 0.22) / 0.9);
      if (k > 0) ring(ctx, cx, cy, 260 + 600 * easeOut(k), p.colors[i % p.colors.length], (1 - k) * 0.7 * level, 22 * (1 - k) + 2);
    }
  }
  FRAME[p.kind]?.(ctx, p, level, age, w, h);
  ctx.restore();
}
