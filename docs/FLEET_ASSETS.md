# Scrapline fleet additions — 2026-11-29

All three source models were uploaded by the user. Embedded GLB metadata and the BMW archive's license.txt identify **Black Snow / BlackSnow02** and **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Attribution and model-specific source links appear in the garage. No endorsement is implied.

| Model | Source | Prepared triangles | Meshes | Gzip download |
| --- | --- | ---: | ---: | ---: |
| Toyota Supra mk4 | https://sketchfab.com/3d-models/toyota-supra-mk4-8bebdee25b774067929bb33e648533ac | 75,808 | 71 | 3,274,111 bytes |
| BMW M3 e92 [stance] | https://sketchfab.com/3d-models/bmw-m3-e92-stance-c35a14d811b042d792a6da69381f7f80 | 72,070 | 81 | 4,411,024 bytes |
| Porsche GT3 RS | https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d | 127,599 | 107 | 6,249,879 bytes |

Based on these works by Black Snow (https://sketchfab.com/BlackSnow02), licensed under CC BY 4.0. Modifications: geometry reduction, texture resolution cap of 1024, exact shader deduplication, static material merging, wheel assembly separation, stationary calipers, bonnet hinges, configurable paint/rims, black rubber and paint clearcoat. Supra's original axle-wide wheel meshes were split into left/right assemblies. Authored UVs, normals, interior, glass and textured details are retained. The source assets depict modified/stance cars; they are not verified factory scans.

Reproduce with `blender -b --python tools/prepare_fleet.py -- <vehicle-id> <source.glb-or-gltf> game/assets/<name>.glb`. The tool saves `.glb.gz`; the server serves it with `Content-Encoding: gzip` for a `.glb` request. Load only the selected car and dispose the previous car's GPU resources; do not preload the whole fleet into GPU memory.

## Engine sound provenance

| Shipped loop | Recording and author | License | Source match |
| --- | --- | --- | --- |
| supra-engine.wav | Import car revs on Chassis Dyno with Turbo.wav — editboy23 | CC0, https://creativecommons.org/publicdomain/zero/1.0/ | Author identifies Toyota Supra on dyno; generation not independently verified |
| bmw-engine.wav | BMWM3_01.wav — ikbenraar | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ | Author identifies M3; E92 generation is **unverified** |
| porsche-engine.wav | Porsche.MP3 — mmplisskin | CC0, https://creativecommons.org/publicdomain/zero/1.0/ | Author identifies Porsche; GT3 RS generation is **unverified** |

Primary source/license pages checked 2026-11-29:

- https://freesound.org/people/editboy23/sounds/496171/
- https://freesound.org/people/ikbenraar/sounds/415276/
- https://freesound.org/people/mmplisskin/sounds/90404/

Public MP3 previews were downloaded from the audio URLs supplied in those pages. Short steady fragments (Supra 8.0s, M3 12.0s, Porsche 5.5s) were band-pass filtered 90–6500 Hz, downmixed to 24 kHz mono, cropped, overlap-crossfaded, DC corrected and level matched. The resulting loops last about 245 ms. `tools/prepare_engine_audio.py` documents the transform. RPM reference values are tuned playback references, not measured dyno telemetry. In-game sound labels disclose generation uncertainty. BMW recording credit and modification notice appear in the customization panel; the adjacent CC BY link also appears in garage attribution.

The fallback is original cylinder-specific synthesis (turbo six, V8, flat six) if fetching/decoding fails. The normal new-car path uses the actual recorded buffers. Golf engine and tyre recordings remain unchanged.

## Driving setup

Supra and E92 default to six-speed manual. Automatic conversion remains a per-car saved choice. The 992 GT3 RS uses factory seven-speed PDK, with manual override available. Redlines, gear counts, launch bands, shift bands, driven axle and sound profile follow the selected car. Quarter-mile bests and paint/wheel choices are stored separately. Acceleration, shift timing and gearing are **arcade tuning**, not a validated factory performance simulation.

Configuration references:

- Porsche 992 GT3 RS press kit (4.0L flat six, 9000 RPM, seven-speed PDK, rear drive): https://newsroom.porsche.com/dam/jcr%3A46a23375-e7ee-4507-a577-d9761b784d33/992%20911%20GT3%20RS%20Press%20Kit%201.pdf
- BMW July 2007 M3 media information (4.0L V8, 8400 RPM, six-speed manual): https://www.press.bmwgroup.com/global/article/attachment/T0137039EN/208331

Validation covers shipped GLB parsing, dimensions/axles, wheel contact and rotation, textures/materials, reachable staging revs, manual limiter, gear counts, finite race completion, per-car records, actual recording fetch/decode and seamless unclipped PCM. DOM integration exercises switching all four cars, labels, PDK/manual UI and saved paint. CPU renders inspect asset appearance; they do not measure browser GPU/mobile performance. Final phone audio character and FPS remain device-dependent.
