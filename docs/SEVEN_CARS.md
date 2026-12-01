# Seven uploaded cars — Alpha 0.53

Adds seven separate selections, bringing the fleet to 24. The original customizable Mk1 remains unchanged. The uploaded 1976 Mk1 and Clubsport are separate selections with separate saved builds.

| Model | Sound design | Gearbox | Driven wheels |
| --- | --- | --- | --- |
| 1976 Golf GTI Mk1 | Naturally aspirated 1.6 four-cylinder | 4-speed manual | Front |
| 1992 Golf GTI Mk2 | Crisp naturally aspirated four-cylinder | 5-speed manual | Front |
| 2002 Golf R32 Mk4 | Deep six-cylinder VR6 growl | 6-speed manual | All |
| Golf GTI Mk5 | Rounded turbo four | 6-speed manual | Front |
| 2016 Golf GTI Clubsport Mk7 | Sharper turbo-four bark | 6-speed dual clutch | Front |
| 2025 Golf R | Deeper turbo-four exhaust | 7-speed dual clutch | All |
| 1967 Camaro SS drag car | Heavy V8 exhaust | 4-speed manual | Rear |

Sounds are original generated artistic interpretations, not factory recordings. Physics/power/gearing are game balancing, not claimed stock specifications. Each sound is fitted to its car in races and sound-check, with the physics-matched limiter, load response and shift events. No existing sound renderer is changed.

## Models and budget

Original uploads total 102.8 MB; prepared gzip assets total 15.2 MB, loaded only when selected. Individual downloads are 0.97–3.18 MB. Each car has four centred axle pivots, retained materials/UVs, a physical scale, roughly 34–75k triangles and at most 51 meshes. Texture maximum is 256 pixels. Camaro opening animations are frozen at their closed endpoints; the visible supercharger remains. Clubsport hidden Icosphere is excluded from normalization. Tyre-only principal axes avoid asymmetric rim/brake wobble.

The existing Railway static server serves these files. No new service or subscription is introduced. Storage and egress still increase with use: downloading all seven once transfers about 15.2 MB before caching. The combined uploaded-fleet budget is explicitly capped at 46 MiB, with a separate 16 MiB cap for these seven.

## Provenance

Creator, source URL and licence are extracted from each uploaded GLB, retained in exported root metadata, shown through the existing garage attribution UI, and listed in `SEVEN_CAR_IMPORT_MANIFEST.json` and `web/sevenCarFleet.js`. The Ddiaz Design uploads carry CC BY-NC-SA 4.0; the other uploaded sources retain their own embedded licence. Adapted model assets retain those terms; source models must not be represented as original Scrapline artwork.

To reproduce, supply local input paths in a copy of the manifest and run `blender -b --python tools/prepare_seven_cars.py -- manifest.json`. The manifest's selectors and original filenames are retained; private runtime paths are excluded.

## Validation

`tests/seven_cars.mjs` loads all seven actual GLBs; checks model dimensions, four wheel pivots, stable wheel width through rotation, cloning, closed animations, per-model cylinder/turbo routing, multiplayer selection/prediction, audio output and download limits. The existing full regression suite additionally exercises all 24 cars, gears, launch/shift/fuel-cut behaviour, time slips and multiplayer transport. Rendering checks inspected prepared models with Blender; mobile appearance and sound character still benefit from user listening feedback.
