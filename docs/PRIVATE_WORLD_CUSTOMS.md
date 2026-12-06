# CRANK Customs and original garage

Drive to CRANK Customs east of the centre road (x=38, z=15), stop inside the bay, and select **Enter Original Garage**. The browser navigates to the protected development garage with that exact car and opens its normal Workshop editor. The world is no longer rendered behind a second customization interface. The original garage room, lighting, reflections, wheel previews, body controls, airbrush and engine workshop are reused.

**Save & Return to World** flushes the online garage, returns with the selected car, restores the parking position and camera, and resumes online play if it was enabled. Private test builds are saved separately from public player saves. The return context is kept in the same tab for up to twelve hours; only a validated local private-world path can be opened. Microphone/radio sharing is not automatically restarted. Three.js uses the same pinned version already installed on the game server, avoiding a separate CDN dependency when opening the original garage.

Exploded Car is now in the original Workshop. It separates real wheel assemblies, a separate bonnet, installed replacements and disconnected authored bumper islands. It restores original transforms and geometry before changes, races, airbrush or returning. Connected body shells are not cut into invented doors. Tap a separated part to select its category. Controls are held while the initial parts view is prepared.

## Private-only development garage

The world shop opens `/track-test/<capability>/garage/` using the original garage interface. Every module/style alias and the private save API require the same valid preview capability. Private responses are no-store/no-referrer/noindex; direct requests to the override directory, unknown capabilities, traversal and unsupported API routes return 404. The public app and its cosmetic modules are unchanged by this development pass.

The private garage has its own server-side store and `crank_private_garage` cookie scoped to `/track-test/`. It never migrates public preferences or artwork. Private edits and resets cannot alter public garage revisions, builds or liveries. The private editor does not join the public racer list or publish ranking thumbnails. The private world still uses its separate online room, with private cosmetic rendering for peers. Save & Return retains the car, position and camera.

New private profiles start catalogue cars with original imported parts, no CRANK lowering, no engine upgrades and no livery. E36 alone now defaults to the wheel/sill restoration preview described below. Reset Customizations works for all prepared catalogue cars. This restores the **imported model**, not a claimed factory-showroom vehicle: some source models already contain aftermarket wheels, bodywork or a lowered stance. True OEM restoration requires model-specific stock geometry/fit verification, and is separate from clearing game modifications. Existing public player progress is never reset.

Private E36 Sport/Track skirts now remove the two imported sill assemblies and fit narrower, closed, straight sill profiles to their ends/top joins. They no longer stack over the large imported skirts. The original oversized imported skirts remain selectable as a separate modification; the default is a slimmer plain restoration sill. The generic private skirt sections are also reduced. Touring and Circuit use different bumper shapes: a restrained Touring inlet/valance versus a wider Circuit inlet and recessed lower rear channel with mounted fins. E36's four bumper/sill assemblies separate together in Exploded Car. These changes are served only by the private module aliases.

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

Stock and replacement bumpers separate as whole groups in Exploded Car, including their trim. The generic island heuristic is skipped for E36, so upper grille pieces do not detach accidentally. Imported bumper geometry is copied exactly, and disposal restores the exact source geometry objects. Original paint material properties, textures and UVs are retained. The two assemblies together use 4,850 triangles for stock/Sport/Touring and 5,090 for Track/Circuit, including four mounted diffuser fins. Other cars still use their existing implementations; this assembly rebuild is the E36 first pass.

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

- `npm run test:private-customs`: protected module/API access, public/private cookie and revision isolation, unchanged public modules, smaller sill sections, distinct bumper geometry, full assembly restoration.
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:private-customs:browser`: private-only editor, no public writes/presence, imported defaults/reset, skirt fitting, style comparison, four-part explosion and world return.

## Factory restoration coverage (private development)

The user confirmed genuine factory starting states, keeping the existing aftermarket parts as optional modifications. Clearing saved upgrades does **not** satisfy that request by itself. No car is yet marked as a fully verified factory conversion. The private editor displays that status explicitly rather than labelling a tuned import as stock.

The E36 now defaults to a **restoration preview**: a model-specific five-spoke 17-inch wheel, a 235/40-profile tyre, straight wheel axes (removing the imported extreme camber), and narrow plain sills. The larger tyre restores some ride height. This is authored procedural geometry guided by the official BMW M3 E36 silhouette, not an OEM scan or a certified part-number recreation. Original imported alloys/tyres/camber and oversized skirts remain separate selectable modifications, and switching back restores their exact source meshes/visibility/axes/radii. Front/rear bumpers still require OEM comparison; the entire E36 is not claimed factory-complete. All four wheel groups and bumper/sill assemblies still separate in Exploded Car.

Factory reference: https://www.bmwgroup-classic.com/en/models/bmw-classics/product-description-page.ad-1564-1.bmw-m3-coupe-e36.html

The source audit found seven explicitly modified imports: Golf Mk1 tuning, stanced E92, street E36, AC Schnitzer/GTR-style E46, drag Camaro, Pandem S2000, and ABT RS7-R. These need verified original body/wheel/suspension geometry before full factory restoration. The remaining 36 imports also need visual verification; lack of a tuning word in the source name is not proof of OEM geometry. Their source models and public player saves are preserved. We inspected the separate 1976 Golf import but did not blindly substitute it for the main Golf: the exact trim, bumper, wheel, bonnet and engine fit need verification first.

Private room validation accepts the E36 restoration wheel ID and imported skirt choice only for the E36. Public race validation and public cosmetic catalogues remain unchanged. Tests cover repeated source/restoration/custom wheel switching without leaked groups, restoration of all authored wheel visibility/axes/radii, default/imported sill dimensions, private-versus-public allowlists and factory coverage labels.
