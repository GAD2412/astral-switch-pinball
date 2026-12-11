// Score values and the multiplier policy. Values keep the hard shots worth far more than the
// easy ones: a bumper is pocket change, a ramp is a real shot, a jackpot is an event.

export const SCORE = {
  sling: 110,
  bumper: 750,
  spinnerSpin: 300,
  topLane: 1500,
  topLanesComplete: 20000,
  skillShot: 75000,
  compassWrong: 1000,
  compassRight: 15000,
  drop: 3000,
  dropBank: 30000,
  orbit: 15000,
  orreryRamp: 20000,
  telescopeRamp: 25000,
  route: { solar: 5000, lunar: 10000, deep: 40000 },
  lock: 50000,
  syzygy: [0, 0, 100000, 400000],
  combo: 25000,
  constellation: 250000,
  jackpot: 500000,
  phoenixJackpot: 750000,
  superJackpot: 1500000,
  eclipseSuper: 2000000,
  finale: 10000000,
  meridianEntry: 50000,
  meridianJackpot: 750000,
  meridianPotStep: 150000,
  meridianPotMax: 1500000,
  bonusPerRamp: 5000,
  bonusPerTarget: 1000,
  bonusPerConstellation: 50000,
};

/** Every stacked multiplier is capped here: Radiant ×2 and Syzygy ×3 can meet but never pass ×6. */
export const MULTIPLIER_CAP = 6;

/** A shot repeated within this many seconds scores half: the loop guard against farming one easy shot. */
export const REPEAT_WINDOW = 8;

/** The observatory's own records: the scores a new player sets out to beat, lowest first. */
export const HOUSE_RECORDS = [
  { name: 'THE APPRENTICE', score: 5000000 },
  { name: 'THE KEEPER', score: 20000000 },
  { name: 'THE ASTRONOMER', score: 50000000 },
];

/** The next house record above `score`, or null once all of them are beaten. */
export function nextHouseRecord(score) {
  return HOUSE_RECORDS.find((r) => r.score > score) ?? null;
}

/** Where a game's points came from: the results card's breakdown, in this order. */
export const POINT_SOURCES = [
  ['shots', 'RAMPS · ORBITS · COMBOS'],
  ['routes', 'WIRE ROUTES · SYZYGY'],
  ['jackpots', 'JACKPOTS'],
  ['sky', 'CONSTELLATIONS · FINALE'],
  ['table', 'BUMPERS · TARGETS · LANES'],
  ['bonus', 'END-OF-BALL BONUS'],
];

export function cappedMultiplier(...factors) {
  return Math.min(MULTIPLIER_CAP, factors.reduce((a, b) => a * b, 1));
}

export function formatScore(n) {
  return Math.round(n).toLocaleString('en-US');
}
