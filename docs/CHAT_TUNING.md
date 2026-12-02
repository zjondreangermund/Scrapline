# Opponent chat and tuning (Alpha 0.92)

## Opponent chat

A compact bottom dock contains a chat button and four quick emoji buttons.
The default shortcuts are 👍 😂 🔥 🏁. They adapt to the emojis used most on
that device. Opening chat shows a 16-emoji picker, message history and a text
field. Opponent messages produce an unread badge and a short toast. Opening
the panel releases held throttle; typing/emoji keyboard controls do not trigger
race hotkeys. The race HUD reserves a separate bottom row for the dock.

Messages go only to the two racers in the private friend room, including races
started by online challenges. The server assigns sender identity, limits text
to 120 Unicode characters, accepts at most three messages per second and keeps
the latest 40 messages in room memory. History is restored after reconnection;
leaving clears the local conversation. Spectators and other rooms do not receive
these messages. Rendering uses text nodes, never message HTML.

## Eight functional tuning controls

Four new sliders join final drive, power delivery, tyre pressure and clutch:

| New control | Mechanical effect in the game | Trade-off |
| --- | --- | --- |
| Ignition timing | Changes delivered torque and heat target | More advance pulls harder and runs hotter |
| Fuel mixture | Changes torque across the RPM range and heat target | Richer runs cooler with less high-RPM pull |
| Launch preload | Changes early torque, wheelspin duration and high-speed delivery | Hard preload improves a clean launch but costs exit pull and amplifies wheelspin |
| Aero balance | Changes aerodynamic drag and spin recovery | Low drag improves top-end speed with worse spin recovery |

Balanced positions retain the previous physics. All sliders save exact positions
and are normalized by the authoritative multiplayer server. The local predictor,
solo race, dyno and server use the same setup calculations. Aero is measured on
the road; roller dyno runs omit aerodynamic drag. These are game-balanced effects,
not real manufacturer calibration or performance claims.

## Measured validation

The tuning test runs both slider extremes for every control over 402.336 m and
800 m on all 43 cars, plus manual-shift runs on four representative vehicles:
1,504 complete simulations. Every control changes measured ET by more than
1 ms in every tested pairing. Results come from simulated movement and finish
crossings; the settings do not directly alter recorded result times.

Example: Golf Mk1, automatic shifts, identical perfect launch. Absolute ET
separation between the two extremes (seconds):

| Control | Quarter-mile | 800 m |
| --- | ---: | ---: |
| Ignition | 0.511 | 0.760 |
| Mixture | 0.218 | 0.366 |
| Launch preload | 0.233 | 0.143 |
| Aero | 0.484 | 0.884 |
| Final drive | 0.815 | 0.977 |
| Power delivery | 0.655 | 1.191 |
| Tyre pressure | 0.243 | 0.411 |
| Clutch | 0.056 | 0.074 |

Advanced ignition and lean mixture also increase heat/wear in the longer run.
Compare the 60-foot split, ET, exit speed and condition rather than assuming
that every slider should be pushed to its maximum.
