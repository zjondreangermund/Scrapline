# Original engine-layout audio — Alpha 0.21

The user rejected paid sound libraries and the flattened, recording-derived tones. This replaces the default sound path with original combustion-pulse sound design. No paid pack, third-party engine code, ripped game sample or new downloaded recording is required.

## Signal path

`combustionCore.js` maintains a continuous crank/firing clock at the audio sample rate. Firing events excite pressure envelopes, shared or two-bank exhaust resonators and intake resonators. Cylinder charge follows throttle; pulse shape, displacement weighting, exhaust resonances, intake tone, rasp and turbo-air response differ by vehicle. Low-level stochastic turbulence is non-looping. A dry outlet filter and DC blocker feed a bounded soft saturation stage. There is no output delay/reverb, periodic volume LFO, sample loop, or sawtooth engine source in this path. Resonators represent short acoustic ringing, not a separate delayed copy of the engine.

`combustionWorklet.js` renders this engine on Web Audio's dedicated audio thread. The main game sends RPM, throttle and active level; smooth sample-level response continues between visual frames. Existing manual/PDK shift torque cuts and RPM dips remain connected. Processor output sizes are read from the supplied buffer. Hidden-page, mute, exit, car switching and A → B → A loading are covered. Old processors are disposed/disconnected and the module is loaded once per context. Silent engines stop doing synthesis work after the fade.

This is lightweight acoustic sound design, not thermodynamic cylinder simulation or a measured digital twin. Vehicle-specific resonance values and pulse widths are artistic tuning. The profiles are **engine-layout-inspired approximations**, not authentic recordings of the exact cars. Subjective realism and Galaxy A14 performance are not established by the automated checks.

| Car | Coded character |
| --- | --- |
| Golf Mk1 | 1.8-inspired inline four, sharper exhaust rasp and intake |
| Supra Mk4 | 3.0-inspired turbo inline six, rounder exhaust and boost air |
| M3 E92 | 4.0-inspired two-bank V8, brighter exhaust and high-rev intake |
| Porsche GT3 RS | 4.0-inspired alternating-bank flat six, higher exhaust resonances |
| E39 | 4.9-inspired two-bank V8, lower exhaust resonances and longer pressure pulses |
| M4 F82 | 3.0-inspired turbo inline six, shorter pulses and brighter rasp |
| Skyline R33 | 2.6-inspired turbo inline six, higher intake/boost-air emphasis |
| E36 | 2.5-inspired naturally aspirated inline six, softer exhaust and intake |

The old credited recordings remain only as compatibility fallback when AudioWorklet cannot load. Their attribution links remain visible. No claim is made that free exact-generation recordings were obtained; searches found ambiguous-generation material and code samples with uncertain asset provenance. Those were not installed. The synthesis is original implementation rather than adaptation of a third-party simulator.

## Sound check

`/sound-check.html` loads no Three.js or car models. It uses the same RaceAudio path as the race and allows all eight selections, held revving, an RPM slider, gear-change dips and explicit stop. It indicates when compatibility audio is active. This provides a focused phone listening route without GPU scene load. The page describes the sounds as original coded approximations.

## Verification

`npm test` runs 20 suites. The new combustion suite renders all eight configurations at idle, mid and high RPM, verifies finite bounded output and shutdown, checks cylinder firing rate and distinct spectral fingerprints, executes the actual worklet processor with variable block lengths, and exercises the production worklet-loading/control path with no recording fetches. It covers per-car configuration, shift dips, mute/stop, one-time module loading, disposal and deferred A → B → A loads. Older tests continue to exercise recording compatibility and the existing game/asset/physics paths.

Ten-second CPU audio renders of the new core for all eight presets completed in approximately 24–40 ms each on this executor; output peaks were 0.166–0.192 at the game level. These are executor CPU and signal measurements, not mobile performance or subjective listening results. A later test includes additional analysis overhead and is not a standalone benchmark. Browser installation was attempted but its download failed; native browser audio processing and phone listening remain to be reviewed.

No purchases were made. No newly sourced commercial audio assets are included.
