// High scores in localStorage. Practice games and scripted runs never reach here.

const KEY = 'astral-switch.records.v1';
const ATLAS_KEY = 'astral-switch.atlas.v1';

export class RecordsStore {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.list = [];
    try {
      const raw = storage?.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) this.list = parsed.filter((r) => Number.isFinite(r.score)).slice(0, 10);
    } catch {
      this.list = [];
    }
    /** The lifetime Atlas: games, each constellation's restorations, best combo, jackpots, finales won. */
    this.atlas = { games: 0, restored: {}, bestCombo: 1, jackpots: 0, finales: 0 };
    try {
      const a = JSON.parse(storage?.getItem(ATLAS_KEY) ?? 'null');
      if (a && Number.isFinite(a.games)) this.atlas = { ...this.atlas, ...a };
    } catch {
      // A damaged Atlas starts again.
    }
  }

  /** Add a finished normal game's tally to the lifetime Atlas. */
  addToAtlas(tally) {
    const a = this.atlas;
    a.games += 1;
    for (const id of tally.restored) a.restored[id] = (a.restored[id] ?? 0) + 1;
    a.bestCombo = Math.max(a.bestCombo, tally.bestCombo);
    a.jackpots += tally.jackpots + tally.supers;
    if (tally.finale >= 5) a.finales += 1;
    try {
      this.storage?.setItem(ATLAS_KEY, JSON.stringify(a));
    } catch {
      // Storage full or blocked: the Atlas lives for this session only.
    }
  }

  get best() {
    return this.list[0]?.score ?? 0;
  }

  /** Record a finished normal game. Returns true when it made the table. */
  submit(score, stars) {
    if (score <= 0) return false;
    const date = new Date().toISOString().slice(0, 10);
    this.list.push({ score, stars, date });
    this.list.sort((a, b) => b.score - a.score);
    this.list = this.list.slice(0, 10);
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.list));
    } catch {
      // Storage full or blocked: the records live for this session only.
    }
    return this.list.slice(0, 5).some((r) => r.score === score);
  }
}
