# Uploaded vehicles — first half

Integrated: Mercedes-Benz G63 AMG, 2018 Mercedes-Benz A45 AMG, 2011 BMW Z4 sDrive35is and 2006 Ford Focus ST.

Each model has mobile optimisation, independent aligned wheel pivots, paint tagging, manufacturer grouping, transmission/instrument settings, multiplayer registration and a distinct generated engine-layout voice. Turbo health applies to each stock engine. Performance values are game tuning. Audio is synthesized, not an authenticated factory recording. Model sources and licence conditions are retained in game/assets/ASSET_CREDITS.md.

Preparation: place the original uploads in ../car-inputs and run `blender -b --python tools/prepare_batch_one.py -- tools/batch_one_manifest.json`. Validate with `node tests/batch_one.mjs` and `npm test`.

## Remaining half

- Ford F-150 Raptor replacement: retain existing audio and drivetrain.
- 2014 Ford Fiesta ST.
- Jeep Wrangler Rubicon.
- Brabus G700: uploaded model declares CC BY-NC-ND 4.0. Obtain adaptation permission or a model permitting derivatives before wheel separation/mobile optimisation.

The uploaded driver and engine/workshop assets are outside this vehicle batch.
