// Screenshot scenarios: each one replays a real game, played through the real engine by the
// seeded autoplay player (the same one the attract mode uses), and stops at a recorded moment.
// Nothing is staged or composited: the frame shown is the engine's state at that instant.
// Open with ?shot=<name>. These runs are demos: the HUD marks them and records never see them.
//
// The stop times were found by tools/find-shots.mjs, which runs the same seeds headless and
// reports moments that show each part of the game.

export const SCENARIOS = {
  // The signature choice: a ball in the Meridian cradle, STABILIZE or SURGE, four constellations lit.
  gate: { seed: 13, until: 757.4333 },
  // Twin Moon Multiball rising: a flipper has just struck a moon back, both ramps lit for 1M.
  multiball: { seed: 76, until: 788.7014 },
  // The close camera on the last ball of a wizard run: three balls at the flippers as the Eclipse
  // Gate constellation is restored.
  closeup: { seed: 364, until: 576.1681 },
  // The Phoenix Jackpot, wings full: the bird of flame over the observatory.
  phoenix: { seed: 4, until: 352.544 },
  // Candidates kept for review of the other set pieces. The Wizard one is a practice game and says so.
  radiant: { seed: 4, until: 177.493 },
  eclipse: { seed: 76, until: 967.751 },
  wizard: { seed: 3, until: 413.718, practice: 'finale' },
  // The in-game handbook: constellations, the Meridian Gate, routes and events.
  codex: { seed: 13, until: 757.4333, codex: 2 },
  // A demo game that won the finale: the moment the sky is restored, and its results card at the end.
  restored: { seed: 364, until: 671.0 },
  summary: { seed: 364, until: 2400 },
};
