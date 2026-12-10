// The Last Observatory table: one source of truth for every physical shape, sensor and light.
// The physics world is built from it and the artwork is drawn from it, so what you see is what
// the ball meets. Coordinates are table pixels: 560 wide, 780 tall, y toward the drain.

import { LAYER_FLOOR, LAYER_RAMP } from '../physics/physics-world.js';

export const TABLE_W = 560;
export const TABLE_H = 780;
/** Mirror an x across the flipper centre line (x = 264). */
const mx = (x) => 528 - x;

export const FLIPPER_SPECS = [
  { id: 'flipperL', pivotX: 173, pivotY: 692, length: 80, baseRadius: 11, tipRadius: 6, restAngle: 0.58, upAngle: -0.68, dir: 1 },
  { id: 'flipperR', pivotX: mx(173), pivotY: 692, length: 80, baseRadius: 11, tipRadius: 6, restAngle: 0.58, upAngle: -0.68, dir: -1 },
];

/** Slingshots: a, b, c are the triangle's corners; a–c is the rubber face. */
export const SLINGS = [
  { id: 'slingL', a: [88, 540], b: [88, 612], c: [150, 644] },
  { id: 'slingR', a: [mx(88), 540], b: [mx(88), 612], c: [mx(150), 644] },
];

/** The Comet Kickback: an arm at the foot of the left outlane, lit by clearing the Comet bank. */
export const KICKBACK = { x: 24, y: 700, sensorY: 690, aim: [0.3, -1], speed: 1500 };

/** Inlane/outlane divider posts: their height sets how wide the outlane mouth is. */
export const DIVIDER_TOP = { x: 50, y: 540 };
/** The left side block (Compass bank backing); the right one is its mirror. */
export const SIDE_BLOCK = [[8, 392], [56, 412], [56, 496], [30, 514], [8, 536]];

export const PLUNGER = { x: 536, restY: 740, laneLeft: 520, laneRight: 552, minSpeed: 900, maxSpeed: 2700 };

/** The Astral Switch chamber at the head of the Orrery Ramp. Angles in degrees, screen space. */
export const SWITCH = {
  x: 122,
  y: 124,
  r: 34,
  entryAngle: 43,
  exits: { solar: 180, lunar: -20, deep: 260 },
  order: ['solar', 'lunar', 'deep'],
};

export const BUMPERS = [
  { id: 'mars', x: 228, y: 198, r: 21, planet: 'mars' },
  { id: 'jupiter', x: 304, y: 174, r: 25, planet: 'jupiter' },
  { id: 'saturn', x: 266, y: 252, r: 21, planet: 'saturn' },
];

export const TOP_LANES = [
  { id: 'laneA', x: 224, y: 80, glyph: '☿' },
  { id: 'laneB', x: 272, y: 80, glyph: '♀' },
  { id: 'laneC', x: 320, y: 80, glyph: '♂' },
];

/** Standup targets: a short face, its centre and the direction it faces. */
export const STANDUPS = [
  { id: 'alignBack', x: 245, y: 398, face: [0.5, 0.866], len: 18, label: '◀' },
  { id: 'alignFwd', x: 293, y: 398, face: [-0.5, 0.866], len: 18, label: '▶' },
  { id: 'compassN', x: 64, y: 424, face: [1, 0], len: 18, label: 'N' },
  { id: 'compassE', x: 64, y: 448, face: [1, 0], len: 18, label: 'E' },
  { id: 'compassS', x: 64, y: 472, face: [1, 0], len: 18, label: 'S' },
  { id: 'compassW', x: 64, y: 496, face: [1, 0], len: 18, label: 'W' },
];

export const DROP_TARGETS = [
  { id: 'comet1', x: 464, y: 430, face: [-1, 0], len: 20 },
  { id: 'comet2', x: 464, y: 460, face: [-1, 0], len: 20 },
  { id: 'comet3', x: 464, y: 490, face: [-1, 0], len: 20 },
];

/**
 * The Meridian Gate: two brass doors across the lane between the ALIGN arrows. Shut, they meet in
 * a peak (a ball from above slides off, one from below bounces back). Opening, the doors retract
 * and the ALIGN targets slide `spread` apart, which widens the lane enough to shoot: a ball that climbs
 * through crosses the sensor into the cradle, then rides one of two rails: STABILIZE sets it down
 * the left inlane, SURGE carries it to the planet lanes at the top of the table.
 */
export const MERIDIAN = {
  hingeL: [252.8, 393.5],
  peak: [269, 386],
  hingeR: [285.2, 393.5],
  spread: 6,
  sensorY: 388,
  cradle: [269, 350],
  rails: {
    stabilize: { line: [[269, 350], [214, 420], [130, 500], [76, 546], [62, 580]], speed: 620, exit: [0, 220] },
    surge: { line: [[269, 350], [300, 296], [304, 200], [288, 128], [272, 64]], speed: 760, exit: [0, 120] },
  },
};

/** Ramp centre lines (ramp layer), half width of the channel, and where they start and end. */
export const RAMPS = {
  orrery: {
    mouth: { x: 208, y: 420, half: 18 },
    line: [[208, 420], [207, 352], [200, 282], [186, 222], [166, 176], [147, 147]],
  },
  solar: { line: [[88, 124], [58, 134], [36, 160], [30, 200], [30, 500], [44, 540], [62, 566], [62, 586]], exit: [62, 580] },
  lunar: { line: [[154, 112], [196, 120], [240, 126], [320, 126], [372, 120], [388, 116]], cradle: [388, 116] },
  deep: { line: [[116, 90], [122, 58], [158, 34], [250, 22], [340, 24], [418, 40], [458, 76], [470, 128], [470, 168]], exit: [470, 162] },
  telescope: {
    mouth: { x: 330, y: 420, half: 18 },
    line: [[330, 420], [340, 352], [362, 292], [394, 246], [432, 216], [468, 214], [496, 238], [502, 290], [502, 500], [490, 540], [466, 566], [466, 586]],
    exit: [466, 580],
    apex: [468, 214],
  },
};
export const RAMP_HALF_WIDTH = 15;

/** Constellation-node inserts in front of each shot, the lights the rules use to say what is lit. */
export const SHOT_INSERTS = {
  leftOrbit: { x: 60, y: 360, angle: -2.1 },
  orrery: { x: 208, y: 470, angle: -1.57 },
  center: { x: 270, y: 470, angle: -1.57 },
  telescope: { x: 330, y: 470, angle: -1.57 },
  rightOrbit: { x: 468, y: 360, angle: -1.04 },
  compass: { x: 98, y: 460, angle: 3.14 },
  comet: { x: 430, y: 460, angle: 0 },
};

/** The orrery insert under the playfield between the ramps and the flippers (art only, no collision). */
export const ORRERY_INSERT = { x: 264, y: 548, r: 70 };

function wall(list, ax, ay, bx, by, opts = {}) {
  list.push({ ax, ay, bx, by, r: opts.r ?? 4, layers: opts.layers ?? LAYER_FLOOR, e: opts.e ?? 0.4, mu: opts.mu ?? 0.06, kind: opts.kind ?? 'wall', id: opts.id ?? null, kick: opts.kick ?? 0, kickMin: opts.kickMin ?? 80, oneWay: opts.oneWay ?? null, enabled: true, art: opts.art ?? 'rail' });
}

function polyline(list, pts, opts) {
  for (let i = 0; i + 1 < pts.length; i++) wall(list, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], opts);
}

/** Points along the dome: an ellipse arc from the left wall over the top to the right wall. */
export function domePoints(n = 30) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (Math.PI * i) / n;
    pts.push([280 + 272 * Math.cos(a), 250 + 246 * Math.sin(a)]);
  }
  return pts;
}

/** Offset a centre line by ±half: the two rails of a ramp channel. */
export function channelRails(line, half) {
  const left = [];
  const right = [];
  for (let i = 0; i < line.length; i++) {
    const p = line[Math.max(0, i - 1)];
    const q = line[Math.min(line.length - 1, i + 1)];
    let dx = q[0] - p[0];
    let dy = q[1] - p[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    left.push([line[i][0] + dy * half, line[i][1] - dx * half]);
    right.push([line[i][0] - dy * half, line[i][1] + dx * half]);
  }
  return { left, right };
}

function ringArc(list, cx, cy, r, fromDeg, toDeg, opts) {
  const steps = Math.max(2, Math.ceil(Math.abs(toDeg - fromDeg) / 12));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((fromDeg + ((toDeg - fromDeg) * i) / steps) * Math.PI) / 180;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  polyline(list, pts, opts);
}

const deg = (d) => (d * Math.PI) / 180;
const onRing = (angle, r = SWITCH.r) => [SWITCH.x + Math.cos(deg(angle)) * r, SWITCH.y + Math.sin(deg(angle)) * r];

/** Build every static shape and sensor of the table. Dynamic parts (switch vane, gates, drops) are tagged for their owners. */
export function buildTableShapes() {
  const walls = [];
  const circles = [];
  const lineSensors = [];
  const zoneSensors = [];
  const layerGates = [];
  const F = LAYER_FLOOR;
  const R = LAYER_RAMP;

  // Cabinet: dome, side walls, plunger lane.
  polyline(walls, domePoints(), { r: 5, e: 0.3, art: 'dome' });
  wall(walls, 8, 250, 8, 790, { r: 5, art: 'side' });
  wall(walls, 552, 250, 552, 790, { r: 5, art: 'side' });
  wall(walls, 520, 790, 520, 262, { r: 3, art: 'laneWall' });
  wall(walls, 522, 752, 550, 752, { r: 2, e: 0.1, art: 'plungerTip' });
  // One-way gate at the top of the plunger lane: launched balls pass, orbiting balls roll into the right orbit.
  wall(walls, 552, 230, 521, 262, { r: 2, e: 0.2, oneWay: { x: -0.72, y: -0.69 }, art: 'gate', id: 'plungerGate', kind: 'gate' });

  // Orbit lanes: wide mouths high on each side, inner walls up to the dome, one-way gates that let a
  // shot in and turn a returning ball out onto the playfield instead of down the outlane.
  wall(walls, 84, 290, 84, 172, { r: 4, art: 'laneWall' });
  wall(walls, 8, 288, 84, 328, { r: 2, e: 0.2, oneWay: { x: 0.48, y: -0.88 }, art: 'gate', id: 'leftOrbitGate', kind: 'gate' });
  wall(walls, mx(84), 290, mx(84), 172, { r: 4, art: 'laneWall' });
  wall(walls, 520, 288, mx(84), 328, { r: 2, e: 0.2, oneWay: { x: -0.48, y: -0.88 }, art: 'gate', id: 'rightOrbitGate', kind: 'gate' });

  // Top lane guides.
  for (const x of [200, 248, 296, 344]) wall(walls, x, 56, x, 100, { r: 4, art: 'laneGuide' });

  // Side blocks: the Compass bank's backing on the left, the Comet bank's on the right. Below them a
  // gap above each slingshot leads to the inlane and, past the lane guide's post, the outlane.
  // Their undersides slope down toward the side wall: a ball thrown up an outlane is turned out
  // toward the inlane mouth instead of jamming under the block.
  polyline(walls, SIDE_BLOCK, { r: 4, art: 'structure' });
  polyline(walls, SIDE_BLOCK.map(([x, y]) => [x === 8 ? 520 : mx(x), y]), { r: 4, art: 'structure' });

  // Inlane / outlane guides, each topped by a rubber post, and the outlane inner walls. The post
  // height leaves the outlane mouth a little wider than the ball: a ball has to be travelling
  // outward to get in, and a nudge or a lit kickback can still save it.
  const D = DIVIDER_TOP;
  for (const x of [D.x, mx(D.x)]) circles.push({ x, y: D.y, r: 5, layers: F, e: 0.5, kind: 'post', id: null, enabled: true });
  polyline(walls, [[D.x, D.y], [40, 590], [40, 628], [177, 686]], { r: 4, art: 'laneGuide' });
  wall(walls, 40, 628, 40, 790, { r: 4, art: 'apron' });
  polyline(walls, [[mx(D.x), D.y], [mx(40), 590], [mx(40), 628], [mx(177), 686]], { r: 4, art: 'laneGuide' });
  wall(walls, mx(40), 628, mx(40), 790, { r: 4, art: 'apron' });

  // Slingshots: the middle of the hypotenuse is the kicking rubber; its two ends are dead rubber
  // around the corner posts, so a ball clipping a corner is not fired sideways into an outlane.
  for (const s of SLINGS) {
    const along = (t) => [s.a[0] + (s.c[0] - s.a[0]) * t, s.a[1] + (s.c[1] - s.a[1]) * t];
    const [p, q] = [along(0.18), along(0.85)];
    wall(walls, s.a[0], s.a[1], p[0], p[1], { r: 4, e: 0.4, art: 'slingRubber' });
    wall(walls, p[0], p[1], q[0], q[1], { r: 4, e: 0.5, kick: 450, kickMin: 150, id: s.id, kind: 'sling', art: 'slingRubber' });
    wall(walls, q[0], q[1], s.c[0], s.c[1], { r: 4, e: 0.4, art: 'slingRubber' });
    wall(walls, s.a[0], s.a[1], s.b[0], s.b[1], { r: 3, art: 'slingBody' });
    wall(walls, s.b[0], s.b[1], s.c[0], s.c[1], { r: 3, art: 'slingBody' });
  }

  // Planet bumpers.
  for (const b of BUMPERS) circles.push({ x: b.x, y: b.y, r: b.r, layers: F, e: 0.6, kick: 760, kickMin: 20, kind: 'bumper', id: b.id, enabled: true });

  // Ramp mouths: posts on both layers, short floor flanks so the ramp body reads as solid.
  for (const name of ['orrery', 'telescope']) {
    const m = RAMPS[name].mouth;
    circles.push({ x: m.x - m.half - 3, y: m.y, r: 5, layers: F | R, e: 0.5, kind: 'post', id: null, enabled: true });
    circles.push({ x: m.x + m.half + 3, y: m.y, r: 5, layers: F | R, e: 0.5, kind: 'post', id: null, enabled: true });
    // The flank facing the centre lane stops level with the ALIGN target beside it: any higher and
    // the two make a corner where a slow ball sits until the ball search digs it out.
    const inner = name === 'orrery' ? 1 : -1;
    for (const side of [-1, 1]) {
      const rise = side === inner ? 16 : 56;
      wall(walls, m.x + side * (m.half + 3), m.y, m.x + side * (m.half + 3 + rise / 14), m.y - rise, { r: 3, art: 'rampFlank' });
    }
    layerGates.push({ ax: m.x - m.half, ay: m.y - 2, bx: m.x + m.half, by: m.y - 2, nx: 0, ny: -1, from: F, to: R, id: `${name}Mouth` });
  }

  // Ramp channels on the ramp layer.
  const rampRail = (line, name, openStart = false) => {
    const { left, right } = channelRails(line, RAMP_HALF_WIDTH);
    polyline(walls, left, { r: 2.5, layers: R, e: 0.25, mu: 0.03, art: 'rampRail', id: null });
    polyline(walls, right, { r: 2.5, layers: R, e: 0.25, mu: 0.03, art: 'rampRail', id: null });
    if (!openStart) return;
    return { left, right, name };
  };
  rampRail(RAMPS.orrery.line, 'orrery');
  rampRail(RAMPS.solar.line, 'solar');
  rampRail(RAMPS.lunar.line, 'lunar');
  rampRail(RAMPS.deep.line, 'deep');
  rampRail(RAMPS.telescope.line, 'telescope');
  // End caps: the cradle's back stop and the solar/deep/telescope drop points.
  wall(walls, 400, 102, 400, 130, { r: 3, layers: R, e: 0.1, art: 'cradleStop' });

  // The Astral Switch chamber: a ring with four openings; exit gates and the vane are dynamic.
  const half = (Math.asin(RAMP_HALF_WIDTH / SWITCH.r) * 180) / Math.PI;
  const openings = [SWITCH.entryAngle, SWITCH.exits.lunar, SWITCH.exits.solar, SWITCH.exits.deep - 360].sort((a, b) => a - b);
  for (let i = 0; i < openings.length; i++) {
    const from = openings[i] + half;
    const to = (i + 1 < openings.length ? openings[i + 1] : openings[0] + 360) - half;
    if (to > from) ringArc(walls, SWITCH.x, SWITCH.y, SWITCH.r, from, to, { r: 2.5, layers: R, e: 0.2, art: 'switchRing' });
  }
  for (const route of SWITCH.order) {
    const a = SWITCH.exits[route];
    const p = onRing(a - half);
    const q = onRing(a + half);
    wall(walls, p[0], p[1], q[0], q[1], { r: 2.5, layers: R, e: 0.2, art: 'switchGate', id: null, kind: `gate-${route}` });
  }
  {
    // The turret's cup door across the entry: closed while a ball is held, so a second ball bounces back down the ramp.
    const p = onRing(SWITCH.entryAngle - half);
    const q = onRing(SWITCH.entryAngle + half);
    wall(walls, p[0], p[1], q[0], q[1], { r: 2.5, layers: R, e: 0.3, art: 'switchGate', kind: 'gate-entry' });
  }

  // Ramp exits: one-direction gates that set the ball down at a wire's end.
  const exitGate = (x, y, id) => layerGates.push({ ax: x - 16, ay: y, bx: x + 16, by: y, nx: 0, ny: 1, from: R, to: F, id, oneDirection: true });
  exitGate(RAMPS.solar.exit[0], RAMPS.solar.exit[1], 'solarExit');
  exitGate(RAMPS.telescope.exit[0], RAMPS.telescope.exit[1], 'telescopeExit');
  layerGates.push({ ax: 454, ay: 160, bx: 486, by: 160, nx: 0, ny: 1, from: R, to: F, id: 'deepExit', oneDirection: true });

  // Sensors.
  lineSensors.push({ ax: 10, ay: 230, bx: 80, by: 230, nx: 0, ny: -1, layers: F, id: 'leftOrbitLane' });
  lineSensors.push({ ax: mx(80), ay: 230, bx: 518, by: 230, nx: 0, ny: -1, layers: F, id: 'rightOrbitLane' });
  lineSensors.push({ ax: 10, ay: 262, bx: 80, by: 262, nx: 0, ny: -1, layers: F, id: 'spinner' });
  lineSensors.push({ ax: 522, ay: 600, bx: 550, by: 600, nx: 0, ny: -1, layers: F, id: 'shooterLane' });
  lineSensors.push({ ax: 10, ay: 600, bx: 38, by: 600, nx: 0, ny: 1, layers: F, id: 'outlaneL' });
  lineSensors.push({ ax: mx(38), ay: 600, bx: mx(10), by: 600, nx: 0, ny: 1, layers: F, id: 'outlaneR' });
  lineSensors.push({ ax: 10, ay: KICKBACK.sensorY, bx: 38, by: KICKBACK.sensorY, nx: 0, ny: 1, layers: F, id: 'kickback' });
  lineSensors.push({ ax: 44, ay: 600, bx: 84, by: 600, nx: 0, ny: 1, layers: F, id: 'inlaneL' });
  lineSensors.push({ ax: mx(84), ay: 600, bx: mx(44), by: 600, nx: 0, ny: 1, layers: F, id: 'inlaneR' });
  lineSensors.push({ ax: 160, ay: 260, bx: 200, by: 260, nx: 0, ny: -1, layers: R, id: 'orreryClimb' });
  for (const lane of TOP_LANES) zoneSensors.push({ x: lane.x, y: lane.y, r: 12, layers: F, id: lane.id });
  zoneSensors.push({ x: SWITCH.x, y: SWITCH.y, r: 14, layers: R, id: 'switchChamber' });
  zoneSensors.push({ x: RAMPS.solar.line[4][0], y: 420, r: 16, layers: R, id: 'solarWire' });
  zoneSensors.push({ x: RAMPS.lunar.cradle[0], y: RAMPS.lunar.cradle[1], r: 12, layers: R, id: 'moonCradle' });
  zoneSensors.push({ x: 340, y: 24, r: 16, layers: R, id: 'deepLoop' });
  zoneSensors.push({ x: RAMPS.telescope.apex[0], y: RAMPS.telescope.apex[1], r: 16, layers: R, id: 'telescopeApex' });

  // Standup and drop targets.
  for (const t of [...STANDUPS, ...DROP_TARGETS]) {
    const [fx, fy] = t.face;
    const tx = -fy;
    const ty = fx;
    const h = t.len / 2;
    wall(walls, t.x + tx * h, t.y + ty * h, t.x - tx * h, t.y - ty * h, { r: 4, e: 0.35, id: t.id, kind: t.id.startsWith('comet') ? 'drop' : 'standup', art: 'target' });
  }

  // The Meridian Gate's doors (the gate mechanism opens and shuts them).
  // They come after the targets: where a door and a target meet, the target takes the contact.
  for (const hinge of [MERIDIAN.hingeL, MERIDIAN.hingeR]) wall(walls, hinge[0], hinge[1], MERIDIAN.peak[0], MERIDIAN.peak[1], { r: 3, e: 0.35, id: 'meridianGate', kind: 'meridian', art: 'meridianDoor' });
  lineSensors.push({ ax: MERIDIAN.hingeL[0], ay: MERIDIAN.sensorY, bx: MERIDIAN.hingeR[0], by: MERIDIAN.sensorY, nx: 0, ny: -1, layers: F, id: 'meridianEntry' });

  return { walls, circles, lineSensors, zoneSensors, layerGates };
}

export { onRing, deg };
