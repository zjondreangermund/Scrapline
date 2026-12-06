# Private world: first-arrival preparation

The night meet and Ironline had heavy work tied to first approach. The DJ stage synchronously baked and discarded full spectator geometry, then performed precise skinned bounds scans for every clone. Ironline created posed crowd geometry and clustered parked-car meshes on the main thread when the car crossed the entrance threshold. First rendering also uploaded textures and compiled new lighting/material variants.

The private world now prepares those assets ahead of arrival:

- Stage dancers use the same rigged male/female assets and pose. Their unnecessary static bake is removed. Character bounds are prepared cooperatively once per template, cached on skinned meshes and reused by clones. Original character geometry and textures are retained.
- Stage and crowd share one source download/parse per character type, with independent skeleton clones.
- Crowd posing, vertex transformation and normal calculation run in short cooperative slices. Parked-car simplification uses the **unchanged** existing scenery algorithm on one module worker. A compatibility fallback retains the original algorithm when workers are unavailable.
- Material textures are initialized one at a time and shader variants are compiled before the new group becomes visible. Temporary material/light changes are restored synchronously before awaiting compilation, preserving live lighting changes. Existing scenery and player-car materials are warmed after the selected vehicle is ready.
- Stage character preparation starts in the outer stage range. Ironline preparation starts 75 m earlier than before. GPU batches still register with the existing scenery culler.
- The additive, double-sided stage beams use one rendering pass, retaining both faces and their current appearance.

The public crowd/paddock constructors keep their original synchronous defaults. Cooperative preparation and GPU warming are opted into only by the private world. Player physics, controls, model detail, texture dimensions and render resolution are unchanged.

## Verification

`tests/world_preparation.mjs` compares original and cooperative male/female poses and all four real parked-car templates: triangle/index counts, positions, normals, UVs and material groups. It also checks cached skinned bounds and asynchronous warm-up restoring original material arrays and live light state. `tests/track_venues.mjs` covers the existing default path.

`tests/world_arrival_browser.mjs` opens the actual night world with the Porsche 930, confirms all five original dancers (162,449 triangles) and cached bounds, then exercises arrival at Ironline. All 24 parked cars and 31 spectators complete; 185 worker jobs return without errors while a main-thread heartbeat continues. Stage and crowd share one female-source request. The original 1.35 render ratio is retained. Rendering is paused only during the test's preparation heartbeat phase to isolate main-thread responsiveness; this is not a measured phone frame rate.

A separate cold-stage fixture compared the original and cooperative path at 4× Chromium CPU throttling, with rendering paused during preparation. The largest observed animation-frame gap fell from 250.1 ms to 66.7 ms, while all 162,449 dancer triangles were retained. Stage draw calls fell from 50 to 44 through single-pass additive beams. This synthetic preparation benchmark does not establish physical-phone FPS, GPU/thermal behaviour or performance on every connection.

Run `npm run test:world-arrival`. Browser tooling follows the existing pattern: `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:world-arrival:browser`. The existing world scenery, route, camera and static-batching checks remain in place.
