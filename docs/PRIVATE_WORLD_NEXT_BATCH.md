# Private Motorsport World: next uploaded batch

This release builds on PR #137's graphics restoration. Main renderer quality, antialiasing, lighting, public vehicle catalogues and approved car sound sources are unchanged. It adds five original uploaded models to the protected development world and unified motorshow. The supplied engine-reference GLB is SHA-256 identical to the existing workshop asset, so it is not replaced.

| Vehicle | Private world ID | Uploaded model | Model licence |
| --- | --- | --- | --- |
| BMW i8 | bmw-i8-preview | bmw_i8.glb | CC BY-NC 4.0 |
| BMW S1000 RR | bmw-s1000rr | bmw_s1000_rr.glb | CC BY-NC-SA 4.0 |
| Kawasaki Ninja ZX-6R | ninja-zx6r | kawasaki_ninja_zx-6r.glb | CC BY 4.0 |
| 2008 Kawasaki Ninja ZX-10R | ninja-zx10r-2008 | 2008_kawasaki_ninja_zx-10r-em.glb | CC BY-NC-SA 4.0 |
| Kawasaki Ninja H2 | ninja-h2 | kawasaki_ninja_h2_free.glb | CC BY 4.0 |

All files are hosted in the repository as transparently served `.glb.gz` files under `web/track-test/motorcycles/`. Private access routes explicitly allowlist each model, module and sound. Public racing rejects every new ID; the public catalogue remains at 43 cars. Some uploads carry noncommercial/share-alike licences; their original metadata, attribution and licence URLs remain intact, and they must not be promoted into a monetized release without appropriate permission.

Optimization retains all triangles and materials. Smaller textures retain their dimensions and use lossless WebP only when smaller. The ZX-6R's 4096px texture set is capped at 2048px to reduce its decoded memory cost; this affects only that new asset. Geometry uses the same Draco settings as the existing six bikes. Rebuild with `prepare_private_batch.py`, then `compress_motorshow.mjs`; append the new manifest records without rebuilding existing assets. Original/hosted hashes and image dimensions are in `motorcycles/provenance.json`.

The four motorcycles use the existing racer_bikecar skeleton, independently calibrated seat/grip/peg contacts and steering IK. Original tyres, rims and brake discs rotate. Named handlebars move with steering. The i8's combined rear-wheel exports are split by triangle location into two hubs without removing geometry; all four original wheels rotate and front wheels steer. Online peers use the same loaders. The i8 is isolated from main garage saves, tuning and car audio profiles.

## Audio status — generated previews are not authentic recordings

- ZX-6R: real CC0 recordings from Sclolex (Freesound 211668) and Hurry_Joe33 (428191), trimmed into startup, idle, medium- and high-rev ranges. Estimated native RPMs and edits are recorded in `world-audio-provenance.json`. Local and peer playback use the same three layers with matching RPM mixing. Exact year/exhaust is unverified.
- GSX-R750: distinct generated 750cc inline-four layout preview.
- R1 Race: generated uneven-firing crossplane layout preview, with 270/180/90/180-degree intervals. This is a layout assumption for the preview, not verification of the uploaded model's year.
- Banshee: generated two-stroke twin pressure pulses and sharper expansion-chamber resonances; two firings per crank revolution. It is not an actual Banshee recording.
- S1000 RR, ZX-10R, H2 and i8: separate generated inline-four, supercharged inline-four or turbo three-cylinder/hybrid previews, clearly labelled as such. No unrelated vehicle recording is substituted.
- Existing Hayabusa/R6 recordings and all approved car audio remain unchanged.

Authentic GSX-R750, R1, Banshee, S1000 RR, ZX-10R, H2 and i8 recordings are still outstanding. The freely reusable GSX-R750 source located on Capture SFX permits game use, but its media endpoint returned HTTP 403; no audio from that source was installed. Free indexed R1/Banshee results did not provide verified reusable matching recordings. Do not describe this release as completing authentic audio for all vehicles.

## Validation

- `npm run test:world-bikes`: ten original motorcycle GLBs, hosted media, model hashes/licences, five new private selections, public exclusion, explicit private route protection, PCM headroom and audio provenance.
- `npm run test:motorshow`: all eleven additions Draco-decode; catalogue and WebGL fallback remain usable; source licences displayed per model.
- `npm run test:world-bikes:browser`: original Draco assets and rider, two/four moving wheels, full-lock hand/foot contacts, lean, online peer rider rendering and actual world-page audio/landscaping. Filter with `BIKE_TEST_IDS` and `BIKE_TEST_WORLD_IDS` when repeating checks.
- `npm run test:world-next:browser`: actual i8 world loading/driving, four original rotating wheels and peer rendering for all five new vehicles in pairs.
- Existing main-game regression suite, including the restored graphics and exact approved car-audio checks.

Browser tests use optional tooling outside the shipped dependency tree. Physical-phone performance and listening are not claimed.

## Wheel-centre follow-up

Split meshes compact their referenced vertex attributes and remap indices, including normalized/interleaved attributes and morph targets. Keeping the source's full vertex arrays made precise bounds cover both rear i8 wheels despite separate index lists, so both hubs could be placed at the axle midpoint. Compaction preserves all source triangles while giving each split part independent bounds. The i8 uses the existing principal-axis wheel helper to retain its real axle planes and remove the exported parked steering angle before driving. Existing car wheel behavior is unchanged; the helper is only newly exported. Regression checks verify four separate i8 hub centres and less than 25 mm geometry-centre movement during rotation, plus the affected existing bike wheel splits.
