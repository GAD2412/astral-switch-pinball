// Screenshot scenarios: each one replays a real game, played through the real engine by the
// seeded autoplay player (the same one the attract mode uses), and stops at a recorded moment.
// Nothing is staged or composited: the frame shown is the engine's state at that instant.
// Open with ?shot=<name>. These runs are demos: the HUD marks them and records never see them.
//
// The stop times were found by tools/find-shots.mjs, which runs the same seeds headless and
// reports moments that show each part of the game.

export const SCENARIOS = {
  // The signature moment: a ball in the Meridian cradle, STABILIZE or SURGE, four constellations lit.
  cover: { seed: 13, until: 757.4333 },
  // Twin Moon Multiball: three balls, jackpots lit on both ramps and the cradle.
  multiball: { seed: 28, until: 460.2 },
  // The in-game handbook: constellations, the Meridian Gate, routes and events.
  codex: { seed: 13, until: 757.4333, codex: 2 },
  // The end of a long game: the results card with its own tally.
  summary: { seed: 15, until: 2400 },
};
