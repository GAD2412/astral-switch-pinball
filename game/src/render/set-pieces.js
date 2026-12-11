// Set pieces: the large moments. Each event has a show of its own in shows/, told apart by how it
// moves and not by its colour. This file decides which show an event gets and plays its layers:
// floor (under the hardware), air (over it, on the table) and room (screen space, for whatever flies).
// Nothing here scores, times or moves anything, and all motion is a function of age and index.

import { CONSTELLATIONS } from '../rules/constellations.js';
import { MERIDIAN, ORRERY_INSERT, RAMPS, SWITCH, TABLE_H, TABLE_W } from '../table/table-layout.js';
import { C, font, spacedText } from './palette.js';
import { constellationFlight } from './shows/constellation-flight.js';
import { eclipsePass } from './shows/eclipse-pass.js';
import { lampWave } from './shows/lamp-wave.js';
import { phoenixFlight } from './shows/phoenix-flight.js';
import { ascension, crystals, meteors } from './shows/rewards.js';
import { clamp01, easeOut } from './shows/stage-props.js';
import { sunrise } from './shows/sunrise.js';
import { syzygyLine } from './shows/syzygy-line.js';
import { twinMoons } from './shows/twin-moons.js';
import { wizardDome } from './shows/wizard-dome.js';

export const SHOWS = {
  jackpot: crystals,
  constellation: constellationFlight,
  phoenix: phoenixFlight,
  multiball: twinMoons,
  radiant: sunrise,
  resonance: lampWave,
  syzygy: syzygyLine,
  eclipse: eclipsePass,
  super: meteors,
  finale: wizardDome,
  finaleWon: ascension,
};

/** A higher rank takes the stage; dur is in seconds. */
const RANK = { jackpot: 2, constellation: 3, phoenix: 4, multiball: 5, radiant: 5, resonance: 5, syzygy: 6, eclipse: 6, super: 7, finale: 8, finaleWon: 9 };
export const PIECES = Object.fromEntries(Object.entries(RANK).map(([kind, rank]) => [kind, { rank, dur: SHOWS[kind].dur }]));

/** Where on the table each jackpot is paid. */
export const JACKPOT_SPOT = { orrery: [SWITCH.x, SWITCH.y], telescope: RAMPS.telescope.apex, cradle: RAMPS.lunar.cradle, deep: RAMPS.deep.exit, meridian: MERIDIAN.cradle };

const GOLD = '#ffd65a';
const IVORY = '#fff3c9';

/** The set piece a cue deserves, or null. `title` only where no award plate names the event. */
export function pieceFor(c) {
  if (c.type === 'constellation') {
    const def = CONSTELLATIONS.find((x) => x.id === c.id);
    return def ? { kind: 'constellation', def, title: def.name, sub: 'CONSTELLATION RESTORED', colors: [def.color, IVORY] } : null;
  }
  if (c.type === 'jackpot') {
    if (c.tier === 'super') return { kind: 'super' };
    if (c.tier === 'phoenix') return { kind: 'phoenix' };
    return { kind: 'jackpot', at: JACKPOT_SPOT[c.where] ?? [ORRERY_INSERT.x, ORRERY_INSERT.y] };
  }
  if (c.type !== 'event') return null;
  switch (c.name) {
    case 'multiball': return { kind: 'multiball', title: 'MULTIBALL', sub: 'THE TWIN MOONS RISE', colors: ['#6fe3ff', C.lunar] };
    case 'radiant': return { kind: 'radiant', title: 'SOLAR PHOENIX', sub: 'RADIANT  ·  EVERY SCORE ×2', colors: [GOLD, C.ember] };
    case 'eclipse': return { kind: 'eclipse', title: 'ECLIPSE', sub: 'LOOP THE DEEP ROUTE', colors: ['#ff8fb1', C.deep] };
    case 'finale': return { kind: 'finale', title: 'WIZARD MODE', sub: 'THE LAST OBSERVATORY', colors: [GOLD, IVORY] };
    case 'syzygy': return { kind: 'syzygy' };
    case 'finaleWon': return { kind: 'finaleWon' };
    default: return null;
  }
}

/** 0..1: in over 0.12 s, out over the last fifth. */
export const pieceStrength = (p) => (p ? clamp01(Math.min(p.age / 0.12, (p.dur - p.age) / (p.dur * 0.2))) : 0);

/** What a show is told each frame. Reduced motion holds its most telling pose and only fades it. */
const frame = (p, still) => ({ p, still, a: pieceStrength(p), age: still ? SHOWS[p.kind].pose : p.age });

/** How the piece on stage changes the room and the backbox: { open, night, warm, moons, chase }. */
export function pieceMood(p, still) {
  const k = p ? frame(p, still) : null;
  const mood = k && k.a ? (SHOWS[p.kind].mood?.(k) ?? {}) : {};
  return Object.fromEntries(Object.entries(mood).map(([key, v]) => [key, key === 'chase' ? v : v * k.a]));
}

function play(layer, ctx, p, still, ...args) {
  const k = frame(p, still);
  if (!k.a || !SHOWS[p.kind][layer]) return;
  ctx.save();
  SHOWS[p.kind][layer](ctx, k, ...args);
  ctx.restore();
}

/** Keep the next drawing off the balls: [x, y, r] each. */
export function cutOut(ctx, holes, w, h) {
  for (const [x, y, r] of holes) {
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip('evenodd');
  }
}

/** Playfield layer, under lamps, targets and bumpers. */
export function drawPieceFloor(ctx, p, still) {
  play('floor', ctx, p, still);
}

/** Big engraved name across the floor, punched in. */
function title(ctx, p, a, still) {
  const pop = still ? 1 : 1 + 0.5 * (1 - easeOut(p.age / 0.28));
  ctx.save();
  ctx.translate(ORRERY_INSERT.x, 570);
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
  line(p.title, 0, 36, p.colors[0], 3);
  line(p.sub, 25, 13, IVORY, 3);
  ctx.restore();
}

/** Over the ramps and planets, on the table; a disc round every floor ball is cut out first. */
export function drawPieceSky(ctx, p, still, balls) {
  const a = pieceStrength(p);
  if (!a || !(p.title || SHOWS[p.kind].air)) return;
  ctx.save();
  cutOut(ctx, balls.map((b) => [b.x, b.y, b.r * 1.7]), TABLE_W, TABLE_H);
  play('air', ctx, p, still);
  if (p.title) title(ctx, p, a, still);
  ctx.restore();
}

/**
 * Screen space, over the whole scene, for what leaves the table or flies above it. `view` places
 * table points on the screen: at(u, v, z), the playfield's outline `table`, the atlas `plate(i)`.
 */
export function drawPieceRoom(ctx, p, still, w, h, view, balls) {
  if (!pieceStrength(p) || !SHOWS[p.kind].room) return;
  ctx.save();
  cutOut(ctx, balls.map((b) => {
    const [x, y, px] = view.at(b.x, b.y);
    return [x, y, b.r * px * 2.4];
  }), w, h);
  play('room', ctx, p, still, view, w, h);
  ctx.restore();
}
