# Private BMW engine models

Two original modular game interpretations were built in Blender for the protected CRANK workshop. They are not dimensionally verified OEM CAD replicas.

| Model | Mesh triangles | Compressed transfer | Logical components |
| --- | ---: | ---: | ---: |
| BMW S54 inline-six | 61,458 | 512,064 bytes | 47 |
| BMW S65 V8 | 64,780 | 520,829 bytes | 42 |

The files contain separate block/head/cover, intake, exhaust, fuel, ignition, piston, rod, crankshaft, camshaft, valve, bearing, gasket, accessory and flywheel geometry. The V8 has two banks and a shared crankshaft. No skeleton, external image textures, remote model downloads or additional game-engine packages are required.

Manufacturer architecture references:

- S54: https://www.press.bmwgroup.com/usa/article/attachment/T0022127EN_US/41385 (six cylinders, DOHC, six individual throttles).
- S65: https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST709%204th%20Generation%20M3%20Complete%20Vehicle.pdf (two banks, eight individual throttles and a shared intake collector).

Rebuild with `blender -b -t 4 --python tools/build_bmw_engine_models.py -- <repository-root>`. `CRANK_ENGINE_IDS=bmw-s54` or `bmw-s65` limits regeneration. Raw render PNGs are intermediate previews; the GLBs and manifests are the deliverables.

The protected `garage/engine-models.html` viewer provides rotation, zoom, separation/reassembly and GLB download. The protected garage replaces its procedural reference with the modular asset after loading it, retaining the original car assembly for restoration. The private world and peer cars load the same selected asset. Existing public engine modules and player saves are unchanged.

The models keep the current part-selection and performance effects. New visual meshes for every forged/internal upgrade variant are not included in this batch.

Checks: `npm run test:private-engine-models` validates actual GLBs, metadata, geometry budgets, download/gzip/HEAD, route protection and public-source isolation. `npm run test:private-engine-models:browser` checks the phone viewer, repeated swaps/GPU cleanup, exploded-part restoration and both models in the actual F82 bay.

## Honda and full garage coverage

Six additional original modular GLBs cover B16A2, B16B, B18C, K20A, K20C1 turbo and F20C. Rebuild with `blender -b -t 4 --python tools/build_honda_engine_models.py -- <repository-root>`. The shared exporter supports `CRANK_SKIP_RENDERS=1` for asset-only rebuilds. Each Honda file has separate rotating, head, cover, intake, exhaust, fuel, ignition, oil and timing components; B engines use a distributor and belt front, K/F engines have coil packs and a chain front, and K20C1 includes turbo hardware.

Architecture references (appearance, proportions and placement remain original game interpretations):

- https://global.honda/en/newsroom/news/2001/4010702-integra-eng.html — DC5 i-VTEC and shared intake.
- https://www.honda.co.jp/factbook/auto/CIVIC/19970822/cv97-004.html — EK9 B16B.
- https://www.honda.co.jp/sportscar/sportscar/integra_type_r/ — B18C and K20A model history.
- https://www.honda.co.jp/sportscar/vtec_history/F20C/ — longitudinal F20C four.
- https://hondanews.com/en-US/releases/release-f8ff745190e341c4bb001e01668d19e4 — K20C1 turbo.

All 43 garage cars now support engine removal, stand inspection and hoist reinstallation. Where there was no usable removable assembly, a stock engine is constructed from separate curved castings, covers, manifolds, rotating assemblies and accessories. These runtime models cover inline-four/five/six, narrow-angle six, V6/V8/V10, flat-six and twin-rotor layouts; they are also downloadable as assembled GLBs from the viewer. Their dimensions are estimated. This coverage applies to garage cars; motorcycles in the separate world catalogue are outside this workshop change.

Engine-named atlases are separated only at complete connected islands inside the engine zone. Unrelated connected body and chassis geometry is retained. Original source islands are physically stored under the car's hidden storage instead of leaving a second motor in the bay. For merged bodies and mid/rear engines, OPEN ENGINE ACCESS temporarily hides exterior paint panels; closing it restores the original visibility. This is a service cutaway, not a claim that merged bonnets have working hinges.

Three additional private swaps (B16B, B18C and K20C1) reuse existing donor physics/audio profiles with separate balanced output, estimated mass, recipient lists and descriptions. Existing tuning IDs and public save formats remain intact. The world-return button requires the workshop engine to be installed.

`tests/private_all_engine_bays.mjs` loads every actual catalogue GLB, validates removal/reinstallation, verifies triangle conservation during named-source separation, restores temporary visibility, checks exploded/reassembled positions and completes repeated hoist cycles. The Honda phone browser test also checks six imported models, four runtime architectures, assembled GLB export, seven real vehicle bays and the actual removal/install controls.

## Complete private swap catalogue

The private catalogue now has 16 donor engines and every donor has an original modular GLB. This batch adds VW 2.0 TFSI, VW 3.2 VR6, Toyota 2JZ-GTE, Nissan RB26DETT, Nissan VR38DETT, Audi 2.5 TFSI, Mazda 13B-REW and Chevrolet 5.7 pushrod V8. B16A2 is also offered as a conversion rather than only a stock preview. Existing conversion identifiers, part choices and tune settings are retained.

Rebuild the eight new assets with `blender -b -t 4 --python tools/build_swap_engine_models.py -- <repository-root>`. `CRANK_SWAP_IDS=nissan-rb26` limits a rebuild. All model generators preserve the complete manifest. The files are 293–548 KB compressed with 31,652–65,120 triangles, no external image textures, and at most 62 drawables. The private loader measures precise transformed geometry before normalizing angled cylinder banks.

Architecture references:

- VW VR6: https://www.volkswagen-newsroom.com/en/publications/more/50-years-or-the-sporty-golf-content-creator-days-2718/download — narrow-angle six-cylinder architecture.
- VW TFSI: https://www.volkswagen-newsroom.com/en/engine-versions-golf-5-gti-profile-19513
- Toyota: https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60006850/index.html
- Nissan RB: https://www.nissan-global.com/EN/HERITAGE_COLLECTION/skyline_gt-r_1992.html
- Nissan VR: https://usa.nissannews.com/en-US/releases/2020-nissan-gt-r-press-kit
- Audi: https://www.audi.com/en/high-performance-redefined-audi-rs-3-sportback-and-rs-3-sedan-2021-14310/the-engine-legendary-five-cylinder-14313
- Mazda: https://www.mazdausa.com/discover/rx-7-heaven
- Chevrolet: https://www.chevrolet.com/performance-parts/crate-engines/small-block-engines/350-engine

These sources inform architecture, not dimensionally exact fittings or certified simulation output. The rotary has two separate rotors, housings and an eccentric shaft; it does not contain piston/DOHC placeholders. The Chevrolet has two banks, one in-block cam, pushrods, rocker arms and a carbureted intake. The VR38 has two three-cylinder banks, four cams and twin turbo hardware. The RB26 has six intake throttles. The private TFSI/2JZ previews now use these modular models; existing public scan assets are retained.

The viewer lists compatible recipient cars and estimated installed mass, and opens the protected workshop with an explicit donor request. The request cannot change an installed engine. The player removes the engine, selects the requested donor and reinstalls it. Invalid recipients are ignored. Neither drivetrain conversions nor new exact factory recordings are implied: swaps keep the recipient's axle/transmission and use the existing donor engine voice.

Validation includes all 133 allowed donor/car combinations across 31 real vehicle GLBs, physical replacement without duplicate motors, stand inspection, explosion/reassembly and stock restoration. Geometry tests count actual piston, cam, turbo and rotor components. Phone browser checks cover each new model and the complete compatible-recipient/rotary swap flow, tuning retention, donor voice/limiter/mass profiles and public-save isolation.
