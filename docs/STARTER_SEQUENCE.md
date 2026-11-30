# Alpha 0.33 — stationary starter and bumper-aligned grid

The female starter stays at x=0, z=-2 in the clear centre gap between the two
lanes. She does not run or cross a driver's lane. Original idle breathing is
retained; actual UpperArm/LowerArm/Wrist bones perform the start gestures while
preserving their animated joint twist.

One countdown controls the HUD robot, physical three-bulb robot and both arms:

| Countdown | Robot | Gesture |
| --- | --- | --- |
| More than 2 seconds | First yellow | Her left arm checks the right lane |
| 2 to 1 seconds | Second yellow | Her right arm checks the left lane |
| Final second | Both yellows | Both arms rise above her head |
| Green | Green only | Both arms drop sharply over 240 ms |

Solo and authoritative friend snapshots use the same sequence. No animation
starts or delays physics, and launch still requires the existing launch input.
After the drop she remains stationary for the launch window, then is hidden. The red
bulb and old generic waving/running actions are removed from this presentation.

Previously cars were staged with their model origin at the painted stripe,
putting the front bumper ahead of it. Measure each rotated car body's leading
Z extent, excluding its contact shadow, and use a per-car front offset in every
placement: initial clone, countdown/rematch, driving and finish replay. The front
bumper now starts exactly at z=4; a travelled distance of 402.336 or 800 metres
puts that same bumper on the selected finish stripe. Physical ETs are unchanged.

Car placement now runs before the countdown branch returns, fixing friend
rematches that could visually leave the cars at their previous stopping point
until green.

Tests cover all lamp phases, both actual skinned arms pointing toward the
correct lanes, hands above the head and dropping on green, stationary clearance,
bumper alignment for different car lengths with oversized shadows, finish/reset
alignment, and the real countdown presenter resetting a rematch. Existing race,
network, audio and wheel-style checks remain in the full suite.
