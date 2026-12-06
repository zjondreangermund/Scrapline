# Private Motorsport World: orbit camera, rider balance and RPM audio

The private world opens in orbit mode, aimed at the vehicle/rider rather than a point far down the road. Drag the clear scene to rotate horizontally and vertically; pinch out to move closer and pinch in to move away. Mouse wheel and Camera & lighting → Zoom + / Zoom − offer the same control. Distance spans 1.4–18 m. Orbit holds its chosen angle while driving; the top camera button cycles Orbit → Chase → Drone → Hood. Lock, reset, sliders and preferences use the private world's own settings. Camera surfaces exclude the driving buttons, and touch capture clears on cancel/blur/visibility changes.

For two-wheel motorcycles, stopping lowers the rider's left foot to the local terrain with a small balance lean. The right foot remains on its peg. Speed hysteresis avoids repeatedly tapping the foot while creeping; moving away returns it smoothly to the peg. The ATV retains both feet on its rests. Local and online riders run the same pose code. The original racer_bikecar is retained. Palms, rather than wrist origins, are now placed on the handlebars with explicit wrist orientation and curved fingers; they follow full-lock steering. Seated leg IK keeps the boots aligned with the pegs.

Every bike now blends native RPM ranges instead of pitching a single 5,000 RPM simulation down to idle or stretching an idle recording up to the limiter. Exhaust formants in the generated banks remain fixed as RPM changes. The private local controller and peer controller use the same blend and loop preprocessing. Bikes without a recorded starter no longer play the default car starter. Existing public car audio and graphics settings are untouched.

| Vehicle | Current audio source | Limitation |
| --- | --- | --- |
| Hayabusa | Heigh-hoo, Freesound 49326, CC0; startup/idle plus two rev excerpts | Exact year/exhaust unverified; RPM estimated |
| Both R6 variants | bodhistone, Freesound 855305, CC0; startup/idle plus low/mid/load excerpts | Family recording; exact year/race exhaust unverified |
| ZX-6R | Sclolex 211668 and Hurry_Joe33 428191, CC0 | Family recording; exact year/exhaust unverified |
| S1000 RR | Joe.L85 578059, CC0: 2021 S1000R Sport with Black Widow exhaust | Related S1000R recording; **not an exact RR recording** |
| GSX-R750, R1 Race, Banshee, ZX-10R, H2 | New multi-RPM engine-layout simulations | **Not authentic recordings**; exact distributable recordings still required |

New recordings are trimmed, converted to mono 24 kHz, high-pass filtered at 30 Hz, crossfaded at the loop seam, and peak/RMS normalized. Source, author, licence, byte ranges, excerpt offsets, estimated RPM and output hashes are preserved in `world-audio-provenance.json`. Rebuild with `python tools/prepare_bike_ranges.py /path/to/decoded-audio`; input details are in the script.

Validation: `npm run test:world-bikes`, the full `npm test` suite, `tests/world_bikes_browser.mjs`, and `tests/world_camera_browser.mjs`. Browser tools can be supplied with `CRANK_BROWSER_TOOLS=/path/to/package.json`. The rider checks cover all ten models, both steering locks, stopped and moving contacts, left ankle ground clearance and the ATV exception. Camera checks exercise mouse drag, real touch pinch, wheel/buttons, lock/reset, target framing, orbit while moving, and a four-wheel car. The actual world loads every bike's configured audio ranges without generic fallback. Physical-phone listening and frame-rate measurements remain user testing.
