// Screenshot scenarios: each one replays a real game, played through the real engine by the
// seeded autoplay player (the same one the attract mode uses), and stops at a recorded moment.
// Nothing is staged or composited: the frame shown is the engine's state at that instant.
// Open with ?shot=<name>. These runs are demos: the HUD marks them and records never see them.
//
// The stop times were found by tools/find-shots.mjs, which runs the same seeds headless and
// reports moments that show each part of the game.

export const SCENARIOS = {
  // Syzygy: three routes aligned in multiball, light runs from each route through the turret.
  cover: { seed: 98, until: 146.4333 },
  // A moon held in the cradle, a Syzygy chain running, a ball on the Telescope Ramp.
  strategy: { seed: 36, until: 141.6667 },
  // Twin Moon Multiball: a jackpot collected at the cradle with three constellations restored.
  spectacle: { seed: 12, until: 282 },
  // Late game: four constellations restored and the Eclipse crossing the engraved sun.
  progress: { seed: 98, until: 316.5333 },
};
