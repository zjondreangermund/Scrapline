# Workshop assets

Place the optimized binary files directly in this directory, using the exact filenames below. The existing loaders fetch these files automatically when needed, with published wall murals taking precedence over old device imports. The live game no longer reads local model overrides.

- `engine-tfsi.glb` — VW/Audi TFSI exterior
- `engine-2jz.glb` — Toyota 2JZ-GTE exterior
- `engine-reference.glb` — unclassified engine, gallery only
- `racer_bikecar.glb` — driver
- `mural-1.jpg`, `mural-2.jpg`, `mural-3.jpg` — workshop textures

Preserve original asset attribution and verify licensing before public distribution. Do not commit the ZIP archive here: the loaders require the individual files. Deployment fails if required shared assets are missing.

The three mural JPGs are the owner-supplied graffiti artwork published in Alpha 1.00. They are shared by the garage and car meet, including on clean installations.

## Shared driver publication
Canonical path: `web/assets/workshop/racer_bikecar.glb`. Source: Racer Bike/Car by Subhash5922j (CC BY 4.0); https://sketchfab.com/3d-models/racer-bikecar-9a7eae7771f94572aa72ca153153f340 . Original supplied file is 5,445,216 bytes; SHA-256 `252133eeb254dea390e459d31fe71354441f62dc14f7cc741313c0bcdc8719b1`. All textures are embedded. Run `npm run test:shared-assets` to require the exact driver before declaring the migration complete. Normal users need not import models. Existing local backups remain available on the separate recovery page. Player saves and legacy uploads are held in private online garages on the persistent service volume.
