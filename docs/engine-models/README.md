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
