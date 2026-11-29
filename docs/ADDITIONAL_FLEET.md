# BMW E39, M4 F82, E36 and Skyline R33 — Alpha 0.19

The four user-uploaded Black Snow models are selectable in the garage and on the strip. Original upload metadata identifies Black Snow / BlackSnow02 and CC BY 4.0. Model-specific author/source links and the license remain visible in the garage. Modifications include mobile geometry reduction, 1024px texture cap, material merging, spinning wheel assemblies, stationary calipers, paint/rim customization and E39 orientation correction. Prepared root metadata retains author and license.

| Profile | Source | Triangles | Meshes | Gzip bytes |
| --- | --- | ---: | ---: | ---: |
| BMW E39 | https://sketchfab.com/3d-models/bmw-e39-free-531a5a93da5d493d9918eb36f011c20d | 70,572 | 63 | 2,425,356 |
| BMW M4 F82 | https://sketchfab.com/3d-models/bmw-m4-f82-8e87379f40fd40dcac0a751e22c1a188 | 120,387 | 80 | 4,566,326 |
| Nissan Skyline GT-R R33 | https://sketchfab.com/3d-models/nissan-skyline-gtr-r33-6df98cc48f5a4c3192950e5a91e74b96 | 69,293 | 50 | 1,973,161 |
| BMW E36 | https://sketchfab.com/3d-models/bmw-3-series-e36-street-13d0a12ecda04317b96ce1e618300412 | 101,118 | 64 | 6,656,120 |

Reproduce using `blender -b --python tools/prepare_fleet.py -- <vehicle-id> <original-upload.glb> game/assets/<catalog-name>.glb`. The tool produces `.glb.gz`. All original source files remain unmodified. The R33 upload contains no texture images; authored material colours are retained. The E39 and E36 have fused bonnet/body geometry, so bonnet opening is disabled rather than moving badges alone. M4 and R33 bonnets remain hinged. Only the selected model is loaded.

Each car has named RPM/km/h instruments, a calibrated dial range, launch and shift bands, a manual gearbox, its own saved preferences and best time. E39/E36 use amber instrument markings, M4 white/blue, and R33 white/red. These are original model-inspired instruments, not reproductions of OEM dashboard graphics. The E39 uses an M5-inspired V8 arcade setup; E36 a six-cylinder street setup. M4 is a six-speed manual; R33 is a five-speed manual with all-wheel tyre feedback. Physics/gearing are arcade values, not validated manufacturer telemetry.

## Audio and video

Exact-generation audio is still pending. E39 uses the existing credited M3 recording bank as an explicitly labelled substitute (ikbenraar, CC BY 4.0); the other three use the credited Supra six-cylinder bank (editboy23, CC0). This avoids describing reused samples as authentic E39/S55/RB26/E36 recordings. All credits are visible in the garage; existing source/license details are in FLEET_ASSETS.md and AUDIO_FINISH_PASS.md. Cylinder-specific synthesized fallbacks remain available on failed loading. No new unlicensed game audio is included.

A real M4 startup/rev recording was located at https://freesound.org/people/Andreabarata/sounds/335345/ (Andreabarata, CC0), but downloading the recording was blocked in this environment. It is not shipped or claimed as installed.

The supplied `1001053953.mp4` contains 46.69 seconds of non-silent audio (FFmpeg volume measurement: mean -27.0 dBFS, peak -10.5 dBFS). These are signal measurements, not a subjective audio audition. No claim is made that the reported buzz is fully resolved. A concrete independent overlap bug was fixed: rapid A → B → A selection could accept the old A decode and start duplicate engine sources. A monotonic load generation rejects stale decodes, and all accepted RPM layers now share one start timestamp. The approved staging tone and shift pitch/cut behaviour are preserved.

## Validation

All 18 npm suites pass. Fleet validation parses the actual shipped binaries for all eight cars, checks bounds, axle orientation, full-turn wheel pivots, tyre contact, paint/materials, manual limiters, reachable gears and finite quarter-mile completion. All-wheel feedback is checked for R33. All eight profiles receive launch-tone/shift checks. A new asynchronous switching test reproduces A → B → A and verifies only four current layer sources start. Existing audio PCM/seam, envelope, lifecycle, material-finish and opponent-detail checks pass with the expanded fleet.

CPU Blender renders were inspected for all four models. Local HTTP verified exact gzip response bytes, decompressed GLB headers and content encoding for all four new models. Browser GPU execution is unavailable here (Chromium launcher exists but its executable is missing), so phone FPS, touchscreen layout and subjective sound still require device review. No phone testing is claimed.
