# CRANK Customs and original garage

Drive to CRANK Customs east of the centre road (x=38, z=15), stop inside the bay, and select **Enter Original Garage**. The browser navigates to the protected development garage with that exact car and opens its normal Workshop editor. The world is no longer rendered behind a second customization interface. The original garage room, lighting, reflections, wheel previews, body controls, airbrush and engine workshop are reused.

**Save & Return to World** flushes the online garage, returns with the selected car, restores the parking position and camera, and resumes online play if it was enabled. Private test builds are saved separately from public player saves. The return context is kept in the same tab for up to twelve hours; only a validated local private-world path can be opened. Microphone/radio sharing is not automatically restarted. Three.js uses the same pinned version already installed on the game server, avoiding a separate CDN dependency when opening the original garage.

Exploded Car is now in the original Workshop. It separates real wheel assemblies, a separate bonnet, installed replacements and disconnected authored bumper islands. It restores original transforms and geometry before changes, races, airbrush or returning. Connected body shells are not cut into invented doors. Tap a separated part to select its category. Controls are held while the initial parts view is prepared.

## Private-only development garage

The world shop opens `/track-test/<capability>/garage/` using the original garage interface. Every module/style alias and the private save API require the same valid preview capability. Private responses are no-store/no-referrer/noindex; direct requests to the override directory, unknown capabilities, traversal and unsupported API routes return 404. The public app and its cosmetic modules are unchanged by this development pass.

The private garage has its own server-side store and `crank_private_garage` cookie scoped to `/track-test/`. It never migrates public preferences or artwork. Private edits and resets cannot alter public garage revisions, builds or liveries. The private editor does not join the public racer list or publish ranking thumbnails. The private world still uses its separate online room, with private cosmetic rendering for peers. Save & Return retains the car, position and camera.

New private profiles start catalogue cars with original imported parts, no CRANK lowering, no engine upgrades and no livery. E36 alone now defaults to the wheel/sill restoration preview described below. Reset Customizations works for all prepared catalogue cars. This restores the **imported model**, not a claimed factory-showroom vehicle: some source models already contain aftermarket wheels, bodywork or a lowered stance. True OEM restoration requires model-specific stock geometry/fit verification, and is separate from clearing game modifications. Existing public player progress is never reset.

Private E36 Sport/Track skirts now remove the two imported sill assemblies and fit narrower, closed, straight sill profiles to their ends/top joins. They no longer stack over the large imported skirts. The original oversized imported skirts remain selectable as a separate modification; the default is a slimmer plain restoration sill. The generic private skirt sections are also reduced. Touring and Circuit use different bumper shapes: a restrained Touring inlet/valance versus a wider Circuit inlet and recessed lower rear channel with mounted fins. E36's bumper, sill and headlamp assemblies separate together in Exploded Car. These changes are served only by the private module aliases.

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
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:private-customs:browser`: private-only editor, no public writes/presence, imported defaults/reset, skirt fitting, style comparison, eight-part exterior explosion and world return.

## Factory restoration coverage (private development)

The user confirmed **standard E36 coupe** as the base, rather than M3 trim. The earlier 17-inch M-style wheel/sill preview was not a complete factory conversion. The previous labels “Original front bumper” and “Original lights” referred to the imported model, and were misleading. Private labels now distinguish the standard E36 parts from imported modifications; other unverified source cars are not described as factory-ready.

E36's standard exterior now contains a separately authored shallow front bumper with a continuous rubber moulding, horizontal central grille, rectangular fog lamps and plate mount; a plain rear bumper/valance; glass-covered silver-reflector headlights and amber corner indicators; narrow production-style sills; 15-inch rounded five-spoke alloys with taller 205/60-profile tyres; straight wheel axes and restored ride height; black side mouldings, clear production-style window glass, amber/red rear light clusters; and no rear wing or imported M badging. The original headlamp/bumper/wing triangles are removed from their source meshes before replacement parts are drawn. The original M-style bumpers, projector lamps, wing/badging bundle, oversized skirts, 17-inch M-style preview wheels and imported aftermarket alloys remain selectable modifications. Connected fenders, bonnet, cabin, nose/grilles and exhaust are retained. Source window glazing keeps its geometry, with the heavy imported tint retained as an optional modification. The factory rear lights reuse their fitted lens geometry with amber indicators, clear upper-inner reversing sections and red stop lenses; imported red clusters remain available. Body-colour side mouldings and all skirt attachment fragments are included with their imported modification choices.

The standard front mounting profile is measured in the shipped asset's coordinates. A monotone spline keeps its surface smooth; sampling a single ray height across the modified source intake was rejected because it hit internal surfaces and produced ridges. Recessed trim sits outside the painted skin; intakes are real holes. The rear return follows the wheel-arch cutout. Headlamp covers/amber outlines use the measured source geometry, with newly authored reflector bowls and lens fluting. There are no emissive halo rings in the standard option. Each standard bumper, sill, headlamp and rear light cluster is a separate complete assembly in Exploded Car; the imported wing also separates when installed.

Factory visual reference: https://www.bmwgroup-classic.com/en/models/bmw-classics/product-description-page.ad-463-6.bmw-328i-coupe-e36.html (BMW archive image AF-42285-1). Standard alloy reference: https://shop.bmw.co.uk/product/genuine-alloy-wheel-x1-15-round-spoke-18-rim-36-11-1-092-968 . Geometry is an authored visual recreation fitted to the game's source, not an OEM scan or manufacturer-certified asset. The standard exterior remains in visual verification; do not mark the entire vehicle factory-complete without checking its remaining cabin/body/detail geometry.

**Verified full factory conversions: 0.** E36 is the only car with a standard exterior conversion prepared for review. The other 42 public catalogue cars remain pending. Seven source models are explicitly modified: Golf Mk1 tuning, stanced E92, street E36, AC Schnitzer/GTR-style E46, drag Camaro, Pandem S2000 and ABT RS7-R. The other 36 imports also need verification; a source name without a tuning word is not proof of factory geometry. The complete audit is in `docs/FACTORY_RESTORATION_AUDIT.md`.

Private room validation accepts model-specific restoration wheel IDs and imported bumper/light/skirt choices only for E36. Public race validation, public cosmetic catalogues and public player saves remain unchanged. Tests cover exact source restoration, repeated stock/imported/custom wheel switching, ride height/caliper movement, real bumper openings, default/imported headlights and wing, complete assembly explosion, per-car paint, two-client synchronization, and the workshop's enabled model-specific controls.

The standard replacement bumper/sill/light/moulding assemblies use 43,668 triangles in 36 meshes, with rear lamp detail merged by finish. Original source glazing properties are restored on disposal. Reference for amber/red rear lights: BMW Group, “50 years BMW 3 Series”, E36 rear three-car archive photograph (40-anniversary-bmw-3-v3-1280x854).

Factory paint and rubber occupy separate surface bands, avoiding intersections between differently tessellated curved paint and trim. The geometry check ray-tests the intake and trim band.

## E36 surface and attachment cleanup

The private E36 masks every old sill section, including the small attached tabs. It also removes nine nonphysical, semi-transparent export sheets that protruded through the doors/rockers and old lamp area. The imported physical skirts and wing remain catalogue choices; the stray export sheets are not treated as modifications.

The boot lining crossed the painted deck near the former wing feet. A guarded, model-specific correction moves only the two offending lining islands beneath the measured metal surface with 12 mm vertex clearance. The exterior metal, genuine panel gaps, unrelated cabin vertices/UVs/normals and the original model file are preserved. Disposing the replacement state restores the exact authored geometry and glazing. The correction runs once per model preparation, with no per-frame deformation or additional draw calls.

Paint and bumper rubber use separate surface bands, preventing the overlapping curved caps that produced speckled joins. Checks cover the real source's visible export sheets, all old skirt tabs, measured boot-liner intersections, all three replacement skirt choices, exact source restoration, and close front/side/boot browser views. Existing E92 prototype work and factory checklist remain unchanged.

Replacement sill ends now taper into the original rocker and wheel-arch line, with matching smooth normals. Imported physical skirt geometry is unchanged. The surface regression checks the end profile and keeps replacement body/light geometry under the existing 50,000-triangle budget.


## E36 bumper fit follow-up

Front bumper skins, numberplate and trim now share a clipping lattice before curvature is applied. This eliminates the bent T-junction cracks that remained after separating paint and rubber bands. The rear bumper is lofted from the actual source upper mounting rail and measured arch end rather than a constant-height/wide rectangular return. Its thin arch cap extrudes inward and no longer projects forward across the arch. Both the painted inner-wheel-well tip and its dark backing are tucked inside the rocker; exact original source geometry remains available on disposal.

Regression checks cover closed front trim/plate and rear shell topology, removal of both low wheel-well tips, rear rail height, 43,668 triangles / 36 replacement meshes, original/imported part switching and save isolation. Front close-up and both rear arch views are included in the browser capture. This is an E36 fit correction for protected Customs only; it does not certify the complete factory restoration or release any modifications publicly.


## E36 front arch and expanded private catalogue

The front bumper now reads its real upper mounting rail and wheel-opening end from the shipped shell. Its lower return narrows with the arch instead of retaining a constant width. Both new front designs share that measured join and leave the fenders intact. The catalogue adds two complete front bumpers (wide-intake Aero and three-vent mesh), two vented rear bumpers, sculpted and carbon blade skirts, clear/halo projector headlamps, clear/dark rear lens clusters, and four deck-fitted spoilers (low lip, ducktail, club wing and GT wing). These are original CRANK custom designs, not certified OEM parts.

All 14 options are E36-only and protected. Private room validation accepts them; public room validation rejects them. Spoiler feet and full lip bases are seated against the real boot skin, the imported wing is removed when another spoiler is fitted, and the complete replacement spoiler separates in Exploded Car. Workshop cards now update when model-specific options are populated, including distinct schematic thumbnails. Save/reload, reset, two-client private build synchronization and source restoration are covered. A full mesh/halo/GT build uses 47,822 replacement triangles and 38 meshes, below the existing 50,000/40 limits. The factory default remains spoiler-free. Full factory verification and the remaining fleet checklist are unchanged.

### Modified bumper and R8 sound trial

The E36 factory bumper is retained. Aero and Deep Sport use a continuous painted shell, curved intake openings and a recessed rear diffuser with real strakes; the fitted arch profiles remain shared. The private garage R8 audio override uses the eight existing licensed PCM ranges, avoids generic synth fallback on AudioWorklet failure, retains recorded startup PCM and prevents frozen launch tone in compatibility playback. This is not a newly recorded GT-specific bank: original provenance and estimated high RPM ranges still apply. No public game audio module or saves changed.
