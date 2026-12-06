# CRANK Customs and original garage

Drive to CRANK Customs east of the centre road (x=38, z=15), stop inside the bay, and select **Enter Original Garage**. The browser navigates to the existing game garage with that exact car and opens its normal Workshop editor. The world is no longer rendered behind a second customization interface. The original garage room, lighting, reflections, wheel previews, body controls, airbrush and engine workshop are reused.

**Save & Return to World** flushes the online garage, returns with the selected car, restores the parking position and camera, and resumes online play if it was enabled. The return context is kept in the same tab for up to twelve hours; only a validated local private-world path can be opened. Microphone/radio sharing is not automatically restarted. Three.js uses the same pinned version already installed on the game server, avoiding a separate CDN dependency when opening the original garage.

Exploded Car is now in the original Workshop. It separates real wheel assemblies, a separate bonnet, installed replacements and disconnected authored bumper islands. It restores original transforms and geometry before changes, races, airbrush or returning. Connected body shells are not cut into invented doors. Tap a separated part to select its category. Controls are held while the initial parts view is prepared.

## Wheels and replacement bumpers

The wheel catalogue has 20 choices, including concave twin five-spoke, lightweight six-spoke, racing twelve-spoke, centre-lock cross mesh, deep concave five-spoke, split six-pair forged, retro three-spoke and vented rally disc. They use the existing measured wheel fitting and keep the original tyres/brakes.

Touring and Circuit replacement bumper styles are fitted to these measured slots:

| Vehicle | Replacement slots |
| --- | --- |
| BMW E36 | Complete fitted front and rear assemblies |
| Toyota Supra Mk4 | Front and rear bumpers |
| Toyota RunX 2001 | Front and rear bumpers |
| Nissan Skyline R33 | Rear bumper |
| BMW E39 | Rear bumper |
| BMW M3 E92 | Front bumper |
| Honda Civic EK9 1998 | Front bumper |
| Honda Civic FK8 2018 | Front bumper |

For the generic fitted slots, the factory painted islands are removed before a new sculpted, vented skin is mounted. Selecting Original restores the exact source geometry. Headlights, grille carriers, badges and connected fenders remain intact. New intakes have recessed backing and metal slats. Other cars retain existing lips/valances/skirts; full bespoke bumper replacement for the entire catalogue is not implied. These choices save per car and are also applied in the world and multiplayer.

### BMW E36 model-specific assemblies

E36 bumper choices use the shipped model's actual curved shell, wheel-arch returns, trim and lower inserts, extracted into two complete assemblies. Original bumper triangles are masked once; only the chosen assembly is drawn. The source exhaust, headlights, grille carrier and connected fenders remain on the car. Sport and Track are fitted lower treatments; Touring and Circuit sculpt the lower bumper face while locking the upper seam and wheel-arch joins. The stock lower front lip supplies the splitter footprint. Rear fin roots are raycast against the actual deformed insert. E36 no longer receives the generic floating splitter/diffuser plates.

Stock and replacement bumpers separate as whole groups in Exploded Car, including their trim. The generic island heuristic is skipped for E36, so upper grille pieces do not detach accidentally. Stock geometry is copied exactly, and disposal restores the exact source geometry objects. Original paint material properties, textures and UVs are retained. The two assemblies together use 4,850 triangles for stock/Sport/Touring and 5,090 for Track/Circuit, including four mounted diffuser fins. Other cars still use their existing implementations; this assembly rebuild is the E36 first pass.

Artwork is still processed/rendered on the player's device, saved by vehicle online and shared through compact IDs. New uploads retain up to 1024 pixels and panel textures use a 1024/2048 long edge based on device memory. Cutout/stylization are optional, and old compact designs remain supported. Re-upload an original image to gain detail lost in an older downsampled design.

## Spin performance

The old world smoke submitted up to 64 separate transparent sprite draws. The new renderer retains the same 64 puffs, texture, lifetime, motion and opacity in one instanced draw. A conservative octagonal billboard trims only transparent texture corners, reducing covered billboard area about 14.6%; the browser check confirms every nontransparent texture pixel remains inside the mesh. Wheel rotation also reuses its axis vector instead of allocating one on each physics step.

In a controlled BMW E36 view, total draw calls with 64 puffs fell from 172 to 109. Real steering plus throttle is exercised in the browser test. Model detail, world render resolution and driving physics are unchanged. These measurements establish reduced rendering work, not physical-phone FPS or a guarantee against every device-specific stall.

## Checks

- `npm run test:customs`: eight real bumper assets, E36 fixed seams/full trim assemblies/stock restoration/triangle budget, exact factory restoration, finite new rim geometry, garage transfer validation, existing five-car customization/projection, livery and two-client networking checks.
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:customs:browser`: actual world → original garage → E36 wheels/front/rear replacements → exploded view → saved world return, with original studio reflections and the same parking place.
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:world-spin:browser`: real throttle/steering emission, a 64-puff stress case, one smoke draw, unchanged render ratio and texture coverage.
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:e36-bumpers:browser`: all five E36 choices from front/rear/quarter views, stock/custom full-assembly explosion, reassembly and saved reload.
- Existing garage, modular replacement, livery, camera, scenery, protected-route and world-arrival checks.
