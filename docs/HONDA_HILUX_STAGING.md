# Honda/Hilux fleet and staging — Alpha 0.54

Eight uploaded models bring the fleet to 32. Both EK9 uploads are separate selections: 1998 and 2000. The S2000 name reflects the uploaded widebody asset title rather than a claimed factory model year. The Hilux is given a turbo-diesel sound-design direction, not a verified recording of the uploaded vehicle's engine.

| Selection | Individual generated voice | Drive | Gearbox |
| --- | --- | --- | --- |
| 1999 Civic Si | Rounded B-series four-cylinder | Front | Manual |
| 1998 Civic Type R | Dry B-series exhaust bark | Front | Manual |
| 2000 Civic Type R EK9 | Crisp B-series four-cylinder | Front | Manual |
| Integra DB8 | Deeper B-series four-cylinder | Front | Manual |
| Integra DC5 | K-series exhaust bark | Front | Manual |
| S2000 Pandem | F-series high-rev exhaust | Rear | Manual |
| 2018 Civic Type R FK8 | K-series turbo exhaust | Front | Manual |
| 2022 Hilux | Low turbo-diesel pulse/clatter | Rear | Manual |

Physics, dimensions and gearing are gameplay configuration, not certified stock specifications. Voices use the existing pressure-exhaust renderer, without replacing the previous approved fleet voices or adding recorded sound assets. Each has a distinct preset with restrained upper exhaust energy. Human listening approval is still needed to judge character.

## Garage and audio

All cars are grouped under collapsible manufacturer headings in the garage and option groups in sound-check. The selected car's group opens when loaded. Race generates a one-shot cranking/ignition/idle-settle sound from that exact car voice. Hilux gets a longer diesel start. The main driving voice fades in at the end of the start; stop, mute, visibility and profile changes cancel the one-shot. No external audio generation or downloads.

## Staging flow

Race enters warm-up with no countdown or elapsed time. Hold BURNOUT and THROTTLE together; GEAR 1 ↔ 2 (or SHIFT) changes warm-up gears. The car remains at zero speed/distance with driven-wheel rotation and smoke. Second gear spins faster. Release either control to end the burnout. Tyre heat rises only while the tyres spin and cools while waiting. Heat is capped at 100%; warm tyres reduce launch wheelspin by at most 18%, without changing power or fabricated race statistics.

READY resets the car to first gear and idle and starts the existing yellow-light countdown. Solo starts after that button. Friend races need both drivers ready. Ready drivers cannot continue heating tyres. The server validates burnout/gear commands and computes heat; peers cannot submit temperature, distance or results. Local prediction uses the same warm-up function. Disconnect, tab hiding and stale input stop the burnout. Friend rematches can return to warm-up via the rematch button before readying again.

## Assets, provenance and cost

About 138 MB of uploaded originals become 18.03 MB of deterministic gzip assets, with 256px textures, separate centred wheel rigs and bounded meshes/triangles. Each car is loaded only when selected: roughly 0.54–3.65 MB, with no new Railway service. Existing storage and bandwidth grow with usage. Warm-up snapshots run at 10 Hz while revving and fall back to 1 Hz when idle; races retain their existing 20 Hz snapshots.

Embedded author/source/licence metadata is preserved in the model roots and garage credits. `HONDA_HILUX_IMPORT_MANIFEST.json` keeps selectors and source metadata without private workspace paths. Existing NC and NC-SA model terms remain attached to the adapted assets.

## Validation

- Actual GLBs: dimensions, four wheel rigs, wheel-width stability through two revolutions, source credits, per-car sound layout and download limits.
- All 32 engine starts: finite bounded PCM, settle to per-car idle, one-shot lifecycle and mute.
- Shared simulation: first/second stationary burnouts, real heat, cold/hot grip difference, no race time/distance before ready, prediction equality and strict input validation.
- Two actual SDK clients: replicated second-gear burnouts, both-ready countdown, plus existing multiplayer reconnect/results/rematch checks.
- Full regression suite; Blender render inspection of every prepared new model.
