// Screenshot scenarios: each one replays a real game, played through the real engine by the
// seeded autoplay player (the same one the attract mode uses), and stops at a recorded moment.
// Nothing is staged or composited: the frame shown is the engine's state at that instant.
// Open with ?shot=<name>. These runs are demos: the HUD marks them and records never see them.
//
// The stop times were found by tools/find-shots.mjs, which runs the same seeds headless and
// reports moments that show each part of the game.

export const SCENARIOS = {
  cover: { seed: 15, until: 253.0333 },
  strategy: { seed: 15, until: 19.4333 },
  spectacle: { seed: 15, until: 237.3333 },
  progress: { seed: 141, until: 168.1 },
};
