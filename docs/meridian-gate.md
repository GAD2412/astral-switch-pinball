# Meridian Gate (V4)

Three different major shots (either orbit, Orrery Ramp, Telescope Ramp) open two brass doors across
the centre lane. A ball shot through them waits in a cradle and the player picks a course with a
flipper: STABILIZE (left, and the default) returns it down the left inlane with ball save, the Comet
Kickback and the Astral Switch set for the current goal; SURGE (right) throws it back to the planet
lanes and shuts the doors. One ramp or orbit within 20 s charges and reopens them; a second pass then
collects the Meridian Jackpot. The ALIGN targets are the gate's own leaves: they slide 6 px apart
as it opens, and sit where V3.3 had them while it is shut.

## Acceptance limits, written before the first measurement

Same 100 seeds (1–100), same bot, same engine, V3.3 (`1d70d3b`) against the gate build.

| Measure | Limit |
|---|---|
| Median ball life | at least 85% of V3.3 |
| Median game time | at least 85% of V3.3 |
| Major shots per ball | at least 85% of V3.3 |
| Outlane drains per minute | at most 115% of V3.3 |
| Balls rescued by the stuck-ball search | no more than 110% of V3.3 |
| Gate shot window, cradled flip, each flipper | at least 20 ms |
| Gate entries by the bot, which never aims | above zero |

The bot does not aim, so these show that the table still plays and the gate can be reached. They say
nothing about whether a person enjoys it.

## Results (Node, seeds 1–100, same bot)

| Measure | V3.3 | Gate, bot never chooses (STABILIZE) | Gate, bot always picks SURGE |
|---|---:|---:|---:|
| Median ball life (s) | 57.2 | 58.5 | 58.8 |
| Median game time (s) | 332 | 380 | 378 |
| Major shots per ball | 26.3 | 32.3 | 27.4 |
| Outlane drains per minute | 0.44 | 0.39 | 0.44 |
| Stuck-ball rescues | 232 | 21 | 9 |
| Moon locks reached (games) | 71 | 70 | 62 |
| Constellations restored, mean | 2.37 | 2.45 | 2.24 |
| Multiball reached (games) | 42 | 39 | 38 |
| Median score (millions) | 5.63 | 5.20 | 5.72 |
| Gate entries | 0 | 381 | 280 |
| Meridian Jackpots | 0 | 0 | 43 |

Gate shot window from a cradled flipper: 30 ms left, 38 ms right (Orrery Ramp: 30 and 22 ms).

All limits above hold. Two things moved the other way: median score under STABILIZE is 7.6% lower
than V3.3 and fewer games reach multiball (39 against 42).

## Further cohorts, run after the limits were fixed

Bot never chooses (STABILIZE). V3.3 → gate build.

| Measure | Node, seeds 101–200 | Node, seeds 201–700 | Chrome, seeds 1–100 |
|---|---:|---:|---:|
| Median ball life (s) | 50.5 → 66.1 | 52.4 → 58.3 | 57.1 → 51.9 |
| Median game time (s) | 363 → 372 | 343 → 365 | 323 → 381 |
| Major shots per ball | 27.5 → 28.5 | 26.1 → 27.0 | 22.9 → 26.9 |
| Outlane drains per minute | 0.43 → 0.40 | 0.46 → 0.42 | 0.54 → 0.45 |
| Stuck-ball rescues | 196 → 17 | 918 → 87 | not counted |
| Multiball reached (share of games) | 35% → 30% | 35% → 33% | 34% → 33% |
| Median time to multiball (s) | 269 → 289 | 226 → 258 | 175 → 261 |
| Constellations restored, mean | 2.24 → 2.12 | 2.25 → 2.21 | 2.22 → 2.08 |
| Median score (millions) | 5.38 → 4.49 | 4.62 → 4.85 | 5.46 → 3.91 |

The limits hold in all three. What gets worse: multiball arrives later and in fewer games, and
slightly fewer constellations are restored. Score has no stable direction in the median (−28% to
+5%), but over the 500 seeds the mean is 13% lower (8.12 → 7.06 million), almost all of it multiball
jackpots (4.2 → 2.8 per game). The cause of that has not been established.

## In the real page, with real key events

`tools/play-keys.mjs` plays in headless Chrome: the demo player's flip rule reads ball positions to
time keys, every input is a key event, no state is written. In one game the gate opened at 25 s,
caught at 62 s (SURGE chosen with M, doors reopened 3 s later) and caught again at 116 s (STABILIZE
chosen with Z, 10 s ball save). The player does not aim, so no Meridian Jackpot came of it; that is
covered only by the engine test and the seeded cohorts. No person has playtested the gate.

## Two faults found by measuring

- The moved targets made a corner against each ramp flank. V3.3 already had it (the ball search
  freed 232 balls in 100 games). The two inner flanks now stop level with the targets.
- The first SURGE released the ball the same way every time, and it fell back through the gate in
  all 292 tries. It now needs a charging shot and the release drifts with the game seed.
