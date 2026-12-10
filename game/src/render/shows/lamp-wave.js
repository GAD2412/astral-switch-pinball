// Celestial Resonance: the machine itself answers. Every lamp on the table and along the cabinet
// rails lights in turn from the player's end to the dome, twice, and the backbox bulbs race.

import { BUMPERS, SHOT_INSERTS, STANDUPS, TABLE_H, TABLE_W, TOP_LANES } from '../../table/table-layout.js';
import { glow } from '../palette.js';
import { clamp01 } from './stage-props.js';

const LAMPS = [...Object.values(SHOT_INSERTS), ...TOP_LANES, ...STANDUPS, ...BUMPERS].map((l) => [l.x, l.y]);

/** How lit a lamp at table height v is at `age`: two passes travelling up the table. */
export const lit = (v, age) => Math.max(...[0, 0.75].map((d) => 1 - Math.abs(clamp01((age - d) / 0.8) * (TABLE_H + 240) - (TABLE_H + 120 - v)) / 120), 0);

export const lampWave = {
  dur: 1.8,
  pose: 0.45,
  mood: () => ({ chase: 5 }),
  air(ctx, { age, a, still }) {
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y] of LAMPS) {
      const k = still ? 0.6 : lit(y, age);
      if (k <= 0) continue;
      glow(ctx, x, y, 34, '#ffd65a', a * k * 0.85);
      glow(ctx, x, y, 9, '#fffbe9', a * k);
    }
    ctx.globalCompositeOperation = 'source-over';
  },
  room(ctx, { age, a, still }, view) {
    ctx.globalCompositeOperation = 'lighter';
    for (const u of [-11, TABLE_W + 11]) {
      for (let v = 20; v < TABLE_H; v += 52) {
        const k = still ? 0.6 : lit(v, age);
        if (k <= 0) continue;
        const [x, y, px] = view.at(u, v, 36);
        glow(ctx, x, y, 22 * px, '#ffd65a', a * k);
        glow(ctx, x, y, 7 * px, '#fffbe9', a * k);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  },
};
