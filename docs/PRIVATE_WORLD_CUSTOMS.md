# CRANK Customs and original garage

Drive to CRANK Customs east of the centre road (x=38, z=15), stop inside the bay, and select **Enter Original Garage**. The browser navigates to the existing game garage with that exact car and opens its normal Workshop editor. The world is no longer rendered behind a second customization interface. The original garage room, lighting, reflections, wheel previews, body controls, airbrush and engine workshop are reused.

**Save & Return to World** flushes the online garage, returns with the selected car, restores the parking position and camera, and resumes online play if it was enabled. The return context is kept in the same tab for up to twelve hours; only a validated local private-world path can be opened. Microphone/radio sharing is not automatically restarted. Three.js uses the same pinned version already installed on the game server, avoiding a separate CDN dependency when opening the original garage.

Exploded Car is now in the original Workshop. It separates real wheel assemblies, a separate bonnet, installed replacements and disconnected authored bumper islands. It restores original transforms and geometry before changes, races, airbrush or returning. Connected body shells are not cut into invented doors. Tap a separated part to select its category. Controls are held while the initial parts view is prepared.

## Wheels and replacement bumpers

Four additional actual rim meshes are available: concave twin five-spoke, lightweight six-spoke, racing twelve-spoke and centre-lock cross mesh. They use the existing measured wheel fitting and keep the original tyres/brakes.

Touring and Circuit replacement bumper styles are fitted to these measured slots:

| Vehicle | Replacement slots |
| --- | --- |
| BMW E36 | Front lower bumper and rear bumper |
| BMW E39 | Rear bumper |
| BMW M3 E92 | Front bumper |
| Honda Civic EK9 1998 | Front bumper |
| Honda Civic FK8 2018 | Front bumper |

The factory painted islands are removed before a new sculpted, vented skin is mounted. Selecting Original restores the exact source geometry. Headlights, grille carriers, badges and connected fenders remain intact. New intakes have recessed backing and metal slats. Other cars retain existing lips/valances/skirts; full bespoke bumper replacement for the entire catalogue is not implied. These choices save per car and are also applied in the world and multiplayer.

Artwork is still processed/rendered on the player's device, saved by vehicle online and shared through compact IDs. New uploads retain up to 1024 pixels and panel textures use a 1024/2048 long edge based on device memory. Cutout/stylization are optional, and old compact designs remain supported. Re-upload an original image to gain detail lost in an older downsampled design.

## Spin performance

The old world smoke submitted up to 64 separate transparent sprite draws. The new renderer retains the same 64 puffs, texture, lifetime, motion and opacity in one instanced draw. A conservative octagonal billboard trims only transparent texture corners, reducing covered billboard area about 14.6%; the browser check confirms every nontransparent texture pixel remains inside the mesh. Wheel rotation also reuses its axis vector instead of allocating one on each physics step.

In a controlled BMW E36 view, total draw calls with 64 puffs fell from 172 to 109. Real steering plus throttle is exercised in the browser test. Model detail, world render resolution and driving physics are unchanged. These measurements establish reduced rendering work, not physical-phone FPS or a guarantee against every device-specific stall.

## Checks

- `npm run test:customs`: five real bumper assets, exact factory restoration, finite new rim geometry, garage transfer validation, existing five-car customization/projection, livery and two-client networking checks.
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:customs:browser`: actual world → original garage → E36 wheels/front/rear replacements → exploded view → saved world return, with original studio reflections and the same parking place.
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:world-spin:browser`: real throttle/steering emission, a 64-puff stress case, one smoke draw, unchanged render ratio and texture coverage.
- Existing garage, modular replacement, livery, camera, scenery, protected-route and world-arrival checks.
