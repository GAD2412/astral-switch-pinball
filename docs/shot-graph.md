# Shot graph

Where each flipper sends the ball, measured with the real engine before any rule was written
(`node tools/shot-graph.mjs both [--cradle]`). No homing, no guidance: the ball leaves the flipper
with the flipper's surface velocity at the contact point (ω × r) and goes where physics takes it.

Two feeds per flipper:

- **cradled**: the ball rests on the raised flipper, the flipper drops, and the flip comes the given
  number of milliseconds later, while the ball rolls down the bat (early flip = contact near the
  pivot, late flip = contact near the tip). This is the controlled shot a player makes.
- **fed from inlane**: the ball rolls down the inlane and the flip comes at the given time after the
  feed: a shot on the move.

Each row lists the first shots the ball reached, in order (`>`), or `DRAIN`.

## What the sweep showed and what changed

- The first layout had the orbit mouths low on the side walls, outside the flippers' fan of
  −13°…+33° from vertical: unreachable. The orbits were rebuilt with wide mouths high on each side.
- The Orrery Ramp met the switch chamber at an angle: fast shots lost 85% of their speed on the rail
  ends and rolled back. The chamber became a turret that catches the ball and fires it into the
  selected route, so a made ramp shot is always a made ramp shot.
- Balls jammed between the inlane guide's end and the flipper's base. The guide now ends on the
  tangent to the flipper's base circle, so the ball rolls onto the bat without a step.
- The ALIGN targets were flat ledges a slow ball could rest on; they are now an inverted V.
- Slingshot-to-slingshot loops could run forever; the sling kick was lowered and now needs a real hit.

Every major shot is reachable from both flippers: Orrery Ramp, Telescope Ramp, both orbits, both
ALIGN targets, the Compass bank and the Comet bank.

## Cradled

```

left flipper (cradled, re-flip after drop)
  flip @  0ms  first=DRAIN           DRAIN
  flip @ 20ms  first=DRAIN           DRAIN
  flip @ 40ms  first=DRAIN           DRAIN
  flip @ 60ms  first=DRAIN           DRAIN
  flip @ 80ms  first=DRAIN           DRAIN
  flip @100ms  first=DRAIN           DRAIN
  flip @120ms  first=DRAIN           DRAIN
  flip @140ms  first=-               
  flip @160ms  first=DRAIN           DRAIN
  flip @180ms  first=DRAIN           DRAIN
  flip @200ms  first=compassW        compassW
  flip @220ms  first=compassE        compassE
  flip @240ms  first=compassN        compassN
  flip @260ms  first=leftOrbitLane   leftOrbitLane
  flip @280ms  first=-               
  flip @300ms  first=alignFwd        alignFwd
  flip @320ms  first=-               
  flip @340ms  first=DRAIN           DRAIN
  flip @360ms  first=DRAIN           DRAIN
  flip @380ms  first=DRAIN           DRAIN
  flip @400ms  first=DRAIN           DRAIN
  flip @420ms  first=DRAIN           DRAIN
  flip @440ms  first=orreryMouth     orreryMouth > switchChamber > fired:solar > solarExit
  flip @460ms  first=alignBack       alignBack
  flip @480ms  first=alignBack       alignBack > alignFwd
  flip @500ms  first=alignFwd        alignFwd > DRAIN
  flip @520ms  first=comet2          comet2
  flip @540ms  first=telescopeMouth  telescopeMouth > telescopeApex
  flip @560ms  first=-               
  flip @580ms  first=saturn          saturn
  flip @600ms  first=comet1          comet1 > rightOrbitLane
  flip @620ms  first=DRAIN           DRAIN
  flip @640ms  first=DRAIN           DRAIN

right flipper (cradled, re-flip after drop)
  flip @  0ms  first=DRAIN           DRAIN
  flip @ 20ms  first=DRAIN           DRAIN
  flip @ 40ms  first=DRAIN           DRAIN
  flip @ 60ms  first=DRAIN           DRAIN
  flip @ 80ms  first=DRAIN           DRAIN
  flip @100ms  first=DRAIN           DRAIN
  flip @120ms  first=DRAIN           DRAIN
  flip @140ms  first=-               
  flip @160ms  first=DRAIN           DRAIN
  flip @180ms  first=DRAIN           DRAIN
  flip @200ms  first=comet3          comet3
  flip @220ms  first=comet2          comet2
  flip @240ms  first=-               
  flip @260ms  first=rightOrbitLane  rightOrbitLane
  flip @280ms  first=-               
  flip @300ms  first=alignFwd        alignFwd
  flip @320ms  first=-               
  flip @340ms  first=DRAIN           DRAIN
  flip @360ms  first=telescopeMouth  telescopeMouth > telescopeApex
  flip @380ms  first=DRAIN           DRAIN
  flip @400ms  first=telescopeMouth  telescopeMouth
  flip @420ms  first=telescopeMouth  telescopeMouth > telescopeApex
  flip @440ms  first=telescopeMouth  telescopeMouth > telescopeApex
  flip @460ms  first=alignFwd        alignFwd > alignBack > DRAIN
  flip @480ms  first=alignBack       alignBack
  flip @500ms  first=alignBack       alignBack
  flip @520ms  first=orreryMouth     orreryMouth > switchChamber > fired:solar > solarExit
  flip @540ms  first=orreryMouth     orreryMouth > switchChamber > fired:solar > solarExit
  flip @560ms  first=compassN        compassN
  flip @580ms  first=saturn          saturn
  flip @600ms  first=compassN        compassN > laneA > mars > laneC
  flip @620ms  first=DRAIN           DRAIN
  flip @640ms  first=DRAIN           DRAIN
```

## Fed from the inlane

```

left flipper (fed from inlane)
  flip @640ms  first=DRAIN           DRAIN
  flip @660ms  first=DRAIN           DRAIN
  flip @680ms  first=DRAIN           DRAIN
  flip @700ms  first=DRAIN           DRAIN
  flip @720ms  first=DRAIN           DRAIN
  flip @740ms  first=DRAIN           DRAIN
  flip @760ms  first=-               
  flip @780ms  first=DRAIN           DRAIN
  flip @800ms  first=DRAIN           DRAIN
  flip @820ms  first=orreryMouth     orreryMouth > DRAIN
  flip @840ms  first=DRAIN           DRAIN
  flip @860ms  first=DRAIN           DRAIN
  flip @880ms  first=alignBack       alignBack > alignFwd > DRAIN
  flip @900ms  first=alignFwd        alignFwd > alignBack > DRAIN
  flip @920ms  first=telescopeMouth  telescopeMouth > telescopeApex > DRAIN
  flip @940ms  first=alignBack       alignBack > alignFwd
  flip @960ms  first=rightOrbitLane  rightOrbitLane
  flip @980ms  first=rightOrbitLane  rightOrbitLane > alignFwd > alignBack
  flip @1000ms  first=DRAIN           DRAIN
  flip @1020ms  first=DRAIN           DRAIN
  flip @1040ms  first=DRAIN           DRAIN
  flip @1060ms  first=DRAIN           DRAIN
  flip @1080ms  first=DRAIN           DRAIN
  flip @1100ms  first=DRAIN           DRAIN
  flip @1120ms  first=DRAIN           DRAIN

right flipper (fed from inlane)
  flip @640ms  first=DRAIN           DRAIN
  flip @660ms  first=DRAIN           DRAIN
  flip @680ms  first=DRAIN           DRAIN
  flip @700ms  first=DRAIN           DRAIN
  flip @720ms  first=DRAIN           DRAIN
  flip @740ms  first=DRAIN           DRAIN
  flip @760ms  first=-               
  flip @780ms  first=-               
  flip @800ms  first=DRAIN           DRAIN
  flip @820ms  first=telescopeMouth  telescopeMouth > telescopeApex > DRAIN
  flip @840ms  first=telescopeMouth  telescopeMouth > telescopeApex > DRAIN
  flip @860ms  first=DRAIN           DRAIN
  flip @880ms  first=alignFwd        alignFwd > alignBack > DRAIN
  flip @900ms  first=DRAIN           DRAIN
  flip @920ms  first=orreryMouth     orreryMouth > switchChamber > fired:solar > solarExit
  flip @940ms  first=-               
  flip @960ms  first=leftOrbitLane   leftOrbitLane
  flip @980ms  first=leftOrbitLane   leftOrbitLane > comet1
  flip @1000ms  first=DRAIN           DRAIN
  flip @1020ms  first=DRAIN           DRAIN
  flip @1040ms  first=DRAIN           DRAIN
  flip @1060ms  first=DRAIN           DRAIN
  flip @1080ms  first=DRAIN           DRAIN
  flip @1100ms  first=DRAIN           DRAIN
  flip @1120ms  first=DRAIN           DRAIN
```
