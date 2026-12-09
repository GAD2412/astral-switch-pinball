// The five constellations the observatory has lost, and the finale they open. Each is restored
// node by node by real shots; each plays differently:
//   Navigator      three different shots, one of them an orbit that turns the Astral Switch
//   Twin Moons     two Lunar-route locks in the Moon Cradle, then multiball and its jackpots
//   Solar Phoenix  two Solar-route ramps and the Comet bank, then a timed Radiant window
//   Broken Compass the compass standups in the order the table lights them; each one turns the switch
//   Eclipse Gate   two Deep loops and a Syzygy, then the Eclipse and its super jackpot
// Restored, each one changes the rest of the game through a mechanism the table already has:
//   Navigator      every new ball starts with a longer ball save (12 s instead of 8)
//   Twin Moons     multiball jackpots pay double
//   Solar Phoenix  the Comet Kickback relights at the start of every ball
//   Broken Compass the compass becomes a route selector: N Solar, E Lunar, S Deep, W one step back
//   Eclipse Gate   the Deep route pays double
// Star positions are in a unit box for the Star Atlas; `lines` join node indices.

export const CONSTELLATIONS = [
  {
    id: 'navigator',
    name: 'THE NAVIGATOR',
    hint: 'Orbit · Orrery Ramp · Telescope',
    gift: 'BALL SAVE 12 S',
    color: '#ffe1a0',
    nodes: ['orbit', 'orrery', 'telescope'],
    labels: ['ORBIT', 'ORRERY', 'TELESCOPE'],
    stars: [[0.15, 0.7], [0.5, 0.25], [0.86, 0.62]],
    lines: [[0, 1], [1, 2]],
  },
  {
    id: 'twinMoons',
    name: 'THE TWIN MOONS',
    hint: 'Lock 2 on LUNAR · Multiball jackpots',
    gift: 'JACKPOTS ×2',
    color: '#9fd3ff',
    nodes: ['lock1', 'lock2', 'multiball', 'jackpot1', 'jackpot2'],
    labels: ['LOCK', 'LOCK', 'MULTIBALL', 'JACKPOT', 'JACKPOT'],
    stars: [[0.18, 0.3], [0.32, 0.72], [0.52, 0.5], [0.72, 0.28], [0.86, 0.7]],
    lines: [[0, 2], [1, 2], [2, 3], [2, 4]],
  },
  {
    id: 'solarPhoenix',
    name: 'THE SOLAR PHOENIX',
    hint: '2 SOLAR ramps · Comet bank · Radiant',
    gift: 'KICKBACK EVERY BALL',
    color: '#ffb547',
    nodes: ['solar1', 'solar2', 'comets', 'radiant', 'phoenix'],
    labels: ['SOLAR', 'SOLAR', 'COMETS', 'RADIANT', 'PHOENIX'],
    stars: [[0.1, 0.42], [0.32, 0.22], [0.5, 0.5], [0.7, 0.2], [0.9, 0.44]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 4]],
  },
  {
    id: 'brokenCompass',
    name: 'THE BROKEN COMPASS',
    hint: 'Compass targets in the lit order',
    gift: 'COMPASS PICKS ROUTE',
    color: '#54d7c5',
    nodes: ['c1', 'c2', 'c3', 'c4'],
    labels: ['', '', '', ''],
    stars: [[0.5, 0.12], [0.86, 0.5], [0.5, 0.88], [0.14, 0.5]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0]],
  },
  {
    id: 'eclipseGate',
    name: 'THE ECLIPSE GATE',
    hint: '2 DEEP loops · a Syzygy · Eclipse',
    gift: 'DEEP ROUTE ×2',
    color: '#cb557a',
    nodes: ['deep1', 'deep2', 'syzygy', 'eclipse', 'super'],
    labels: ['DEEP', 'DEEP', 'SYZYGY', 'ECLIPSE', 'SUPER'],
    stars: [[0.12, 0.62], [0.3, 0.3], [0.52, 0.56], [0.72, 0.3], [0.9, 0.6]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
];

export const FINALE = {
  id: 'lastObservatory',
  name: 'THE LAST OBSERVATORY',
  hint: 'Restore all five to open the dome',
};

export class ConstellationProgress {
  constructor() {
    this.reset();
  }

  reset() {
    /** id → Set of restored node ids */
    this.lit = new Map(CONSTELLATIONS.map((c) => [c.id, new Set()]));
    /** id → seconds since it was restored (for the completion animation), or null */
    this.restoredAt = new Map();
    /** Last node lit, for the atlas line-drawing animation. */
    this.lastLight = null;
  }

  def(id) {
    return CONSTELLATIONS.find((c) => c.id === id);
  }

  has(id, node) {
    return this.lit.get(id).has(node);
  }

  count(id) {
    return this.lit.get(id).size;
  }

  restored(id) {
    return this.lit.get(id).size === this.def(id).nodes.length;
  }

  restoredCount() {
    return CONSTELLATIONS.filter((c) => this.restored(c.id)).length;
  }

  /** Light a node. Returns 'node', 'restored' (the last node) or null when it was already lit. */
  light(id, node, now) {
    const set = this.lit.get(id);
    if (set.has(node)) return null;
    set.add(node);
    this.lastLight = { id, node, at: now };
    if (set.size === this.def(id).nodes.length) {
      this.restoredAt.set(id, now);
      return 'restored';
    }
    return 'node';
  }

  /** The constellation the HUD should point at: the most advanced one not yet restored. */
  focus() {
    let best = null;
    for (const c of CONSTELLATIONS) {
      if (this.restored(c.id)) continue;
      const frac = this.count(c.id) / c.nodes.length;
      if (!best || frac > best.frac || (c.id === 'navigator' && frac >= best.frac)) best = { c, frac };
    }
    return best ? best.c : null;
  }
}
