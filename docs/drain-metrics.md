# Drain and flow metrics, V1 against V2

Both columns come from the same 100 seeded games (seeds 1–100), played by the built-in attract-mode
player in the same headless Chrome, with the same 2400 s cap per game. Run: serve the repository root
and open `tools/drain-metrics.html?seeds=1-100&limit=2400` (V1: the same two tool files beside the
`v1-r1` game). Raw results: `metrics-v1-chrome-final.json`, `metrics-v2-chrome-final.json`.

The player is a bot: it flips by a timing rule and does not aim. These numbers describe the table's
physics and rules under one fixed way of playing. They are not a measure of fun, and no person
has play-tested V2.

| Metric | V1 (`v1-r1`) | V2 |
|---|---:|---:|
| Ball life p25 (s) | 12.7 | 15.7 |
| Ball life median (s) | 23.8 | 57.1 |
| Ball life p75 (s) | 49.5 | 130.9 |
| Game median (s) | 132 | 323.2 |
| Play time, all games (min) | 234.4 | 584.7 |
| Outlane drains (count) | 283 | 314 |
| Centre drains (count) | 21 | 69 |
| Saved drains (ball save) | 29 | 79 |
| Kickbacks fired | 0 | 145 |
| Kickbacks that drained again within 4 s | 0 | 4 |
| Outlane share of drains | 0.931 | 0.82 |
| Outlane drains per ball | 0.94 | 1.05 |
| Centre drains per ball | 0.07 | 0.23 |
| Outlane drains per minute | 1.207 | 0.537 |
| All drains per minute | 1.297 | 0.655 |
| Major shots per ball | 8.08 | 22.9 |
| Flipper contacts per ball | 30.4 | 89.8 |
| First progress, median (s) | 5.1 | 7 |
| Games reaching a lock | 35 | 56 |
| Games reaching multiball | 2 | 34 |
| Time to multiball, median (s) | 236.7 | 175.2 |
| Constellations restored, mean | 0.94 | 2.22 |
| Score median | 1439910 | 5464500 |

Per ball, V2 drains slightly more often through the outlanes (1.05 against 0.94), because a
ball lives more than twice as long and the kickback and ball save return balls that then drain
again later. Per minute of play the outlane drain rate falls from 1.21 to 0.54. The centre drain
share rose (7% to 18%) after the outlane mouths were narrowed and the sling corners deadened: the
ball now leaves more often between the flippers, where nudging and flipper skill matter.

## V3 (Astral Flow)

V3 changes presentation only: the shot guide, effects, event lighting, audio and the results card
read the game and never write it (the only rules-file edits add counters for the results card and
point values to presentation cues). The same 100-seed Chrome cohort at limit 2400
(`docs/metrics-v3-chrome-final.json`) matches V2 (`docs/metrics-v2-chrome-final.json`) in all 27
fields, wall time aside. With no physics or rules change there was nothing for a holdout cohort to
guard against, so none was run for V3. Frame timing is in `docs/perf-v3-chrome.json`: render p99
3.1 to 3.3 ms against V2's 2.8 to 3.0 ms, physics p99 at most 0.9 ms, rAF interval p99 16.8 ms.

## V3.1 (presentation only)

Same 100-seed Chrome cohort (limit 2400): all 27 metric fields are identical to V3
(`metrics-v31-chrome-final.json` vs `metrics-v3-chrome-final.json`, wall time aside), as expected:
V3.1 changes the results screen, art and effect light, not physics, rules or scoring.

Frame timing (`perf-v31-chrome.json`, with the impact flares drawn by the harness): render p99 ms
ordinary 3.1, multiball 3.0, eclipse 3.1, finale 3.2 (V3: 3.1 / 3.3 / 3.1 / 3.2). Physics p99 ≤ 0.8 ms.
rAF interval p99 16.8 ms in all four. Dossier: 1,389,622 bytes (limit 1,572,864), identical across two
`main.ts` runs.

## V3.2 celebrations

Chrome 100-seed gameplay metrics (`metrics-v32-chrome.json`) equal V3.1 in every field but wall time.
Frame timing (`perf-v32-chrome.json`, the harness keeps the finale celebration on screen the whole
run): render p99 ms ordinary 2.7, multiball 2.5, eclipse 2.8, finale 2.6 (V3.1: 3.1 / 3.0 / 3.1 /
3.2, a difference within run-to-run noise); physics p99 ≤ 0.7 ms; rAF interval p99 16.8 ms.
Dossier: 1,398,543 bytes (limit 1,572,864), identical across two `main.ts` runs.

## V3.3 balancing

Chrome 100-seed gameplay metrics (`metrics-v33-chrome.json`) equal V3.1 in every field but wall time.
Frame timing (`perf-v33-chrome.json`, finale celebration held on screen): render p99 ms ordinary 3.1,
multiball 2.8, eclipse 3.6, finale 3.8 (V3.2: 2.7 / 2.5 / 2.8 / 2.6); physics p99 ≤ 0.9 ms; rAF
interval p99 16.8 ms. Dossier: 1,389,264 bytes, identical across two `main.ts` runs.
Full-screen celebrations in 320 s demo games: seed 12 from 6 to 2, seed 98 from 15 to 1.
