// Syzygy: ramp shots completed on different routes in a row. Each route completed within the
// window of the last one, on a route not yet in the chain, grows the chain; the full set of three
// (Solar, Lunar, Deep in any order) is a Syzygy and pays its award. Repeating a route restarts the
// chain from that route. The window counts interactive time only: while no ball is in play
// (a lock's replacement ball waiting on the plunger, a ball being served), the clock holds.
//
// Combos: major shots (orbits, ramps) made back to back within COMBO_WINDOW of interactive time.

export const SYZYGY_WINDOW = 15;
export const COMBO_WINDOW = 4.5;

export class SyzygyChain {
  constructor() {
    this.reset();
  }

  reset() {
    this.routes = [];
    this.left = 0;
    this.completed = 0;
  }

  /** Ramp-route multiplier for the next route shot: ×1, ×2 with one route in the chain, ×3 with two. */
  multiplierFor(route) {
    if (this.left <= 0 || this.routes.includes(route)) return 1;
    return this.routes.length + 1;
  }

  /** Register a completed route. Returns { length, syzygy } where syzygy is true on the third distinct route. */
  add(route) {
    if (this.left <= 0 || this.routes.includes(route)) this.routes = [];
    this.routes.push(route);
    this.left = SYZYGY_WINDOW;
    let syzygy = false;
    if (this.routes.length === 3) {
      syzygy = true;
      this.completed += 1;
      this.routes = [];
      this.left = 0;
    }
    return { length: syzygy ? 3 : this.routes.length, syzygy };
  }

  tick(dt, interactive) {
    if (!interactive || this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) {
      this.left = 0;
      this.routes = [];
    }
  }
}

export class ComboCounter {
  constructor() {
    this.count = 0;
    this.left = 0;
    this.last = null;
  }

  /** A major shot was made: returns the combo level reached (0 when this starts a new run). */
  hit(shot) {
    if (this.left > 0 && shot !== this.last) this.count += 1;
    else this.count = 0;
    this.last = shot;
    this.left = COMBO_WINDOW;
    return this.count;
  }

  tick(dt, interactive) {
    if (!interactive || this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) {
      this.left = 0;
      this.count = 0;
      this.last = null;
    }
  }
}
