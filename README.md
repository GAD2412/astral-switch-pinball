# astral-switch-pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/GAD2412/astral-switch-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/GAD2412/astral-switch-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**Astral Switch — The Last Observatory** is a strategic adventure pinball game for the browser.
The observatory has lost five constellations. You restore them by choosing where the ball goes.

![The Phoenix Jackpot: the bird of flame rising over the observatory table](screenshots/1-cover.jpg)

## The idea: you steer the ball's route

At the head of the Orrery Ramp sits the **Astral Switch**, a brass turret. A ball that climbs the
ramp drops into its cup, and the turret fires it into one of three wire routes:

| Route | Where it goes | What it is for |
|---|---|---|
| **SOLAR** (amber) | down the left wire to the left inlane | a safe feed back to your flipper; charges the Solar Phoenix |
| **LUNAR** (silver-blue) | across the top to the **Moon Cradle** | locks a ball; the second lock starts three-ball Twin Moon Multiball |
| **DEEP** (violet) | a high loop over the dome, dropping to the right | the big value, and the Eclipse Gate, but the ball comes back fast |

You turn the switch with the two **ALIGN** targets between the ramps (◀ back, ▶ forward). The
turret never moves under a ball: a step asked for while it holds one is queued and applied after it
fires, so multiball stays predictable. Each route is a different physical path, tested.

**Syzygy**: complete different routes one after another (within 15 s of play) for ×2, then ×3, and
all three for a Syzygy award. Repeating a route restarts the chain, so the best play keeps turning
the switch.

## The Meridian Gate: open it, then choose your course

Three different major shots (either orbit, Orrery Ramp, Telescope Ramp) fill three latch lamps and
the two ALIGN targets swing apart into a gate on the centre lane. Shoot through it and the ball waits
in the cradle while you pick with a flipper:

| Course | What happens | Why take it |
|---|---|---|
| **◀ STABILIZE** (default) | the ball rides back down the left inlane | ball save, the Kickback lit, the switch turned to what your goal needs |
| **SURGE ▶** | the ball is thrown to the top and the gate shuts | one ramp or orbit within 20 s reopens it; a second pass collects the Meridian Jackpot |

Rules in `game/src/rules/meridian.js`, mechanism in `game/src/table/meridian-gate.js`, measurements
in `docs/meridian-gate.md`.

## Observatory Codex and camera

**H** on the title or pause screen opens the Codex: the live table with every shot numbered, the five
constellations and the modes, and the points and controls, all read from the rules' own constants.
**C** switches between the tilted cabinet view and a flat top-down view.

## Astral Flow: the table tells you what to shoot

Every shot mouth carries an arrow insert set in a brass bezel (dark enamel when open, light when it matters), and all of them are lit from one place,
`game/src/rules/shot-guidance.js`, which reads the game state and never writes it. The HUD's
NEXT SHOT reads the same guide, so the table and the panel cannot disagree. Shape and motion carry
the meaning, not colour alone:

| Insert | Means |
|---|---|
| dim arrow | the shot is open |
| steady star | that objective is finished |
| white chevrons chasing | the next shot keeps your combo alive (the combo bar shows the time left) |
| bright chasing arrow, haloed | the current mission; a brass plate shows what it pays now |
| crescent | the Orrery Ramp will lock a moon (the switch already points LUNAR) |
| gold starburst | a jackpot is lit |
| gold and rose double burst | the super jackpot (Eclipse, or the finale's dome) |

When a goal needs a different route, the ALIGN insert turns the colour of that route and only the
ALIGN target that turns the switch there stays lit under a pulsing halo while the other goes dark. The chosen route's wire chases toward its end, and
a turn queued while the turret holds a ball shows as a blinking pointer at its next exit.

Hits answer in proportion: a bumper flashes locally (Mars ember, Jupiter banded, Saturn pale gold,
scaled by impact speed) with a small score, a named shot rings its insert and shows its points, a
combo climbs in light and pitch, and only jackpots, the super jackpot, a restored constellation and
the finale reach the whole table. Each event has its own light: Radiant wakes the engraved Sun,
Eclipse slides the Moon across it under a rose corona with a countdown arc and lights the DEEP
wire, multiball washes the rim silver-cyan, and a Syzygy swings every arm of the Orrery into line.

## Five constellations and a finale

Progress is kept across balls on the **Star Atlas** (left). Each constellation plays differently:

1. **The Navigator**: an orbit, the Orrery Ramp and the Telescope Ramp. The tutorial.
2. **The Twin Moons**: lock two moons on LUNAR, start multiball, collect two jackpots.
3. **The Solar Phoenix**: two SOLAR routes and the Comet drop bank light **Radiant** (20 s, every
   score ×2); the Telescope Ramp then pays the Phoenix jackpot.
4. **The Broken Compass**: hit the compass targets in the order the table lights them. Every correct
   hit turns the switch, so your routes change under you.
5. **The Eclipse Gate**: two DEEP routes and a Syzygy start the **Eclipse**; loop DEEP for the super jackpot.

A restored constellation changes the rest of the game through mechanisms already on the table:
the Navigator gives a 12 s ball save on every ball, the Twin Moons double jackpots, the Solar
Phoenix relights the kickback on every ball, the Broken Compass lets each compass target pick a
route, and the Eclipse Gate doubles DEEP route value. The Atlas names each gift once it is earned.

**Comet Kickback**: clearing the Comet drop bank lights a kickback in the left outlane. It fires once,
throws the ball back into play, and needs the bank cleared again.

Restore all five and **The Last Observatory** opens: a four-ball finale in three phases (align the
switch to DEEP, restore three lit shots, then the Orrery Ramp on DEEP).

### Event rules

- Radiant ×2 and Syzygy ×2/×3 stack, capped at ×6.
- Multiball and Radiant can run together. Eclipse never starts during multiball: it waits, lit.
- The finale suspends every other event.
- Every timed window counts only time with a ball in play: a lock's replacement ball waiting on the
  plunger does not eat your Syzygy.
- A shot repeated within 8 s pays half; bumpers stop paying after 40 hits a ball.
- Ball save (8 s), tilt with two warnings, a ball search for stuck balls, a skill shot (the Orrery
  Ramp within 6 s of the plunge).

## Controls

| Key | Action |
|---|---|
| Z or Left Shift | left flipper |
| M or Right Shift | right flipper |
| Space (hold, release) | plunger: the longer you hold, the harder the launch |
| X / . | nudge |
| P | pause · S sound · Esc title |
| 1 2 3 on the title | practice starts (Twin Moons, Eclipse, finale); never recorded |

High scores are kept in your browser. Practice games and the attract demo never reach them.

## Run it

```sh
node serve.ts    # then open http://localhost:8080
```

Plain ES modules and Canvas 2D: no build, no library, no network request. Every sound is
synthesised with Web Audio at play time.

## How it is built

- `game/src/physics/`: a fixed-step (720 Hz) ball simulation: capsule walls, circle bumpers, kinematic
  flippers that pass their surface velocity to the ball, one-way gates, and two layers (playfield and
  ramps). A ball changes layer only by crossing a gate line, at one continuous point.
- `game/src/table/`: the table layout (one source for both collision and artwork), the Astral Switch
  turret, and the machine that wires flippers, plunger, drop targets and the Moon Cradle together.
- `game/src/rules/`: the game session (ball lifecycle, ball save, tilt, events), scoring,
  Syzygy and combos, constellations, records.
- `game/src/render/`: the painted table, the Star Atlas and Orrery dial instruments, effects, screens.
- `tests/`: `npm test` runs the engine: each switch route takes its own path, queued switch steps,
  flipper reach, no tunnelling at top speed, cradling, lock → multiball, Syzygy timing,
  deterministic replay, and full autoplay games.
- `docs/shot-graph.md`: where each flipper sends the ball at early, middle and late contact,
  measured before the rules were written.

### About the screenshots

Each screenshot is a frame of a real game played by the built-in attract-mode player (it presses
the same flipper and plunger inputs a person does), replayed from its seed with `?shot=<name>` and
captured with `node tools/take-screenshots.mjs`. Nothing is composited; the HUD says **DEMO PLAY ·
NOT RECORDED** because those games never reach the high-score table.

The four frames: the Phoenix Jackpot (seed 4); a ball in the Meridian cradle asking STABILIZE or
SURGE (seed 13); Twin Moon Multiball with three balls out and a jackpot scoring (seed 5); and the
in-game Codex. `?shot=summary` shows the results card of a long game (seed 15).

The results card shows the game's own tally: best combo, major shots, multiballs, Syzygies,
jackpots, super jackpots, how far the finale got, and each restored constellation with the gift it
gave. It covers the table completely and is built only from that tally: the live Star Atlas starts
counting the next sky after a finale, so showing it behind the card would contradict it. Real games
add the stored records and the lifetime Observatory Atlas (kept in the browser); demo and practice
games never write to either, and the card says so instead of showing empty panels.

### V3.2: Celestial Impact & Resonance

Presentation only (`game/src/render/celestial-resonance.js`); physics, missions and scoring are
unchanged. Each celebration comes from a cue the rules already raise:

| Achievement | Reaction |
|---|---|
| Ramp shot | light runs along that ramp's own two wires |
| Combo ×2, ×3, ×5, ×6 | one spinning arc per link on the shot's insert, a small plate |
| Combo ×4, ×8+ | surge: the arcs plus one gold ring |
| Skill shot | a lance of chevrons from the plunger lane into the Orrery Ramp |
| Jackpot / Phoenix | gold octagons from the paying shot, shards, a plate |
| Combo ×7 or Syzygy | Celestial Resonance: shockwaves, orbital rings, every rail, the lit constellations in turn, beams, a crescendo, and the next shot ringed |
| Eclipse super jackpot | an eclipse corona over the orrery |
| Finale | corona and resonance together |

A ×7 within 5 s of a full celebration gets the surge instead. A lesser award that lands while a
larger one holds the plate is listed on that plate, not floated over it. After a full celebration the
next shot's insert stays ringed. Everything is clipped to the playfield, and each ball gets a dark
seat while a plate is up.

All of it is painted on the floor or along the wires, under balls, flippers and ramps. Reduced
motion keeps the plates and static light, with no travel, spin or particles.

### V4: set pieces

Presentation only (`game/src/render/set-pieces.js`, `phoenix-art.js`). Each special event has a shape of its own on
the playfield and a burst in its colours around the table:

| Event | On the playfield |
|---|---|
| Multiball | twin crescent moons on spiral arms, three ripples |
| Jackpot | a gold sunburst and falling stars |
| Phoenix jackpot | a Celestial Art Deco phoenix climbs out of the orrery, opens three ranks of blade feathers before a ruled sun halo, flares and scatters into stardust |
| Solar Phoenix (Radiant) | the engraved Sun bursts across the table |
| Constellation restored | that constellation traces itself, large |
| Eclipse | night falls, the Moon slides across a burning Sun, the corona and diamond ring open |
| Wizard mode | a brass armillary sphere turns round a small sun with all five figures |
| Syzygy, super jackpot, finale won | the plates above, plus the burst (fireworks for the finale) |

One piece holds the stage and one more can wait. The floor art is under the balls, the sky layer
(figure and name) is cut away round every floor ball, and the burst is clipped outside the
playfield. Reduced motion holds each figure still.

## V3.1 art and feel

- The backglass (`game/src/render/backglass-art.js`) is original artwork painted in code: an
  observatory on a horizon under a rising sun and a telescope beam, in a fanned Art Deco sky.
- Rails and guides are shaded as lit cylinders (chrome and brass); every ramp stands on bolted
  flange supports with saddle clamps; the drain is a recessed black mouth with a brass lip, and the
  plunger lane has a ribbed floor, rising chevrons, a launch plate and a brass spring housing.
- A cached glass layer adds the cabinet's depth: shadow falling in from the rails and a soft sheen.
- Impacts now answer by size: a bumper, a flipper strike, a slingshot, a target or a ramp entrance
  each flashes light on the playfield where it happened; multiball release lights the cradle and
  runs a beam to the plunger lane. Completing the Comet bank lights all three targets, names the
  award and runs a beam to the kickback it arms, with its own sound. Ordinary hits stay local; only
  major events reach the whole table.
- `node tools/record-clip.mjs <seed> <start> <seconds> <out>` steps a seeded demo replay one frame at
  a time through the real engine and renders an mp4 and a contact sheet (review tooling only).

This game was designed and written by an AI agent (Claude) for the make.fun bounty.

## License

MIT

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
