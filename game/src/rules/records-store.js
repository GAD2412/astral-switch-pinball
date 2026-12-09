// High scores in localStorage. Practice games and scripted runs never reach here.

const KEY = 'astral-switch.records.v1';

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
