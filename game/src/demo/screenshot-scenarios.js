// Screenshot scenarios: each one replays a real game, played through the real engine by the
// seeded autoplay player (the same one the attract mode uses), and stops at a recorded moment.
// Nothing is staged or composited: the frame shown is the engine's state at that instant.
// Open with ?shot=<name>. These runs are demos: the HUD marks them and records never see them.
//
// The stop times were found by tools/find-shots.mjs, which runs the same seeds headless and
// reports moments that show each part of the game.

export const SCENARIOS = {
  // Syzygy in Twin Moon Multiball: the Orrery swings into line, both jackpot arrows lit in gold.
  cover: { seed: 98, until: 146.4333 },
  // A route decision: a moon locked, the Syzygy chain at ×2, the switch on a route the chain holds,
  // so the ALIGN insert lights in SOLAR and only the ALIGN target that turns there stays lit.
  strategy: { seed: 36, until: 141.6667 },
  // Eclipse: the Moon across the engraved Sun under its corona, DEEP lit, the 2M super jackpot insert.
  spectacle: { seed: 12, until: 296.5 },
  // The end of the same game: the finale won, all five constellations restored, the results card.
  progress: { seed: 12, until: 2400 },
};
