# Engine wobble correction — Alpha 0.20

The reported echo/pulsing remained after Alpha 0.19 because rejecting duplicate asynchronous loads did not remove captured pitch/volume modulation inside the recordings. The old staging path also blended two RPM recordings. The Golf was the most unstable source in this audit.

## Current playback

Each of all eight vehicle profiles now loads and runs one steady engine buffer throughout staging, launch and driving. RPM controls playback pitch continuously, including below half the reference RPM; throttle controls engine-bus gain and filter, and actual manual/PDK shifts retain their cut and pitch dip. The placeholder sawtooth is silent while samples load. Accepted sound loading still rejects stale A → B → A decodes. Only one approximately 10 KB engine recording buffer is decoded per selected car; there are no simultaneously running silent RPM layers.

`tools/prepare_steady_engines.py` uses the licensed shipped mid-RPM recordings as sources, estimates combustion phase, averages phase-aligned firing cycles and constructs a band-limited periodic waveform. This removes independent pitch and amplitude clocks and repeated room/pass-by tails. This is **periodic resynthesis**, not transparent denoising or a newly acquired authentic car recording. It changes the timbre. UI credits and labels disclose processing/generation uncertainty. The original recordings and credits remain available in the repository. Source SHA-256 hashes, exact playback calibration and cycle counts are in `game/assets/audio/steady-engines/provenance.json`.

| Cars | Processed source bank | Exact-generation status |
| --- | --- | --- |
| Golf Mk1 | Golf GTI / EverydaySounds / CC0 | Mk1 unverified |
| Supra Mk4 | Supra / editboy23 / CC0 | Author identifies Supra; generation unverified |
| BMW M3 E92 | M3 / ikbenraar / CC BY 4.0 | E92 unverified |
| Porsche GT3 RS | 911 / jerry.berumen / CC BY 4.0 | Exact GT3 RS unverified |
| BMW E39 | M3 bank substitute | Exact E39 V8 pending |
| BMW M4 F82, Skyline R33, BMW E36 | Supra six-cylinder bank substitute | Exact S55/RB26/E36 recordings pending |

The dry fallback remains cylinder-matched. All new processing retains the existing CC0 / CC BY source obligations. No paid preview, downloaded game mod or unlicensed ripped audio is used.

## Measurement and verification

The same narrow-band analytic-phase measurement on repeated source loops gives these coefficients of pitch variation at constant reference RPM (not human listening scores):

| Source | Old mid-loop | New steady loop |
| --- | ---: | ---: |
| Golf | 9.8088% | 0.0361% |
| Supra | 6.4067% | 0.0298% |
| BMW | 3.7347% | 0.0133% |
| Porsche | 2.4786% | 0.0518% |

`npm test` now runs 19 suites. The new spectral regression checks actual shipped WAVs for off-harmonic beat/warble energy (below -90 dB relative to retained harmonics) and every vehicle's single-source staging, uncapped low-RPM pitch tracking, launch, shift cut, pitch dip, mute/stop and silent placeholder. Existing stale-load and lifecycle tests remain. Tests expecting the old four-source loading were updated to verify the new one-source path.

Offline Web Audio renders use the actual RaceAudio class, all eight real profiles and real WAV decoding through 22-second staging/launch/gear/stop sequences. Engine-only peaks: Golf 0.150, Supra 0.139, E92 0.127, Porsche 0.191, E39 0.127, M4 0.140, R33 0.140, E36 0.139. All render one source and remain finite/unclipped. This does not establish phone FPS, subjective sound quality or full tyre/wind mix quality. The browser executable remains unavailable locally. User phone listening remains necessary; do not claim the sound is factory-authentic or fully approved.

## Download candidates checked 2026-11-29

Prefer dry onboard engine/exhaust WAVs with idle, steady low/mid/high RPM holds, acceleration, lift-off and gear changes. Exact recordings replace these temporary processed tones without needing vehicle model changes. Listen to previews and check the stated engine/generation and license before purchase.

| Car / purpose | Candidate | Match / notes |
| --- | --- | --- |
| Free starter pack | https://muted.io/performance-cars/ | 68 real field recordings, CC0; exact car mapping requires inspection |
| Free M4 source | https://freesound.org/people/Andreabarata/sounds/335345/ | BMW M4 startup/revs, CC0; original WAV download requires Freesound login; not installed |
| Golf | https://sonniss.com/sound-effects/vw-golf-gti/ | Paid Golf GTI Turbo onboard recordings with constant-RPM revs; **Mk1 generation not verified** |
| Supra | https://sonniss.com/sound-effects/toyota-supra-1993/ | Paid 1993 Supra recording library |
| E92 | https://sonniss.com/sound-effects/bmw-m3-e92/ | Paid exact E92 collection with constant-RPM takes |
| E39 | https://sonniss.com/sound-effects/bmw-m5-v8/ | Paid E39 M5 V8 with onboard constant-RPM takes |
| M4 F82 | https://www.sweetsfx.com/product/bmw-m4-f82/ | Paid F82 onboard engine and exhaust recordings |
| E36 | https://www.asoundeffect.com/sound-library/bmw-3-series-e36-1990-large-family-car/ | Paid E36 collection; confirm engine variant before purchase |
| R33 | https://sonniss.com/sound-effects/nissan-r33-skyline-1997-car-sound-effects/ | Paid 1997 R33 2.6-litre twin-turbo recordings, including steady RPMs |
| Porsche alternative | https://sonniss.com/sound-effects/porsche-997-gt3-rs-2008/ | Paid **997 GT3 RS**, an older generation than the game's 992 model |

No purchases were made. Paid libraries list royalty-free licensing with their respective supplier terms. Downloaded files and the applicable licence/receipt should be retained together when acquiring a pack. No licensed candidate has been silently substituted into this build.
