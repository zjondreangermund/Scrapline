# Scrapline: Built to Race

A mobile-first 3D drag racing and car restoration game. Find abandoned cars, dismantle assemblies, salvage components, build a personalized car, and prepare for the next race with an AI mechanic.

## Project status
Early garage prototype implemented in Godot, with an original reference-guided car model. This is a geometry and interaction study; final vehicle art and phone performance validation remain pending.

Open `game/project.godot` in Godot 4.6. See [garage study, controls, and validation](docs/GARAGE_STUDY.md).

![First car study](docs/previews/front-study.jpg)

## Core loop
Explore → recover → inspect → dismantle → repair/adapt → customize → tune → race → improve the workshop.

## Design pillars
- Deep visual and mechanical customization.
- Parts have distinct roles, compatibility requirements, wear, and performance effects.
- Salvaging a damaged assembly can yield useful components for another build.
- Driving skill matters: launch, traction, throttle, shifts, and gearing.
- The AI mechanic explains simulation-backed faults and repairs using actual inventory and telemetry.
- Strong mobile visuals and stable performance must be demonstrated on a Samsung Galaxy A14 early.

## Planning
- [Game design](docs/GAME_DESIGN.md)
- [First playable and acceptance criteria](docs/FIRST_PLAYABLE.md)
- [Development roadmap](docs/ROADMAP.md)

## Development approach
Finish and verify one milestone before expanding. Start with a visual and performance proof, then implement the complete salvage-to-race loop. Engine selection is pending a device-tested prototype. Use original or appropriately licensed assets and maintain an asset register.


## Mobile browser playable (alpha v0.2)

**Play:** https://scrapline-web-production.up.railway.app/

The browser build is a first playable quarter-mile drag race / interactive garage prototype, separate from the Godot garage study.

- Garage: drag/touch orbit, pinch zoom, paint, alloy finish, GLB file import with local IndexedDB persistence.
- Race: start light countdown, hold throttle, automatic or manual gear shifts, AI opponent, speed/RPM/gear/timer, quarter-mile finish, stored personal-best time, rematch and return to garage.
- Mobile browser: scalable UI, touch throttle and shift; keyboard also supports Space/Up throttle and E/Shift for shifting.
- Car models: the starter garage model is included; uploading a personal Volkswagen GLB on the device makes that model available in the browser and can be saved locally. The custom GLB is **not yet committed** as a shared repo asset and imported fixed mesh parts cannot necessarily open/animate/customize independently.
- Race physics, graphics and opponent behavior are alpha approximations, not yet a production simulation, true tire/engine setup or an optimized native game.
- Automated sanity check: `node tests/web_smoke.mjs`.

Hosting: `npm start` serves the `web/` UI plus `game/assets/` binaries. Railway deploys changes from `main`.


## Mobile 3D visual rebuild (v0.3, 11 Nov 2026)

The deployed browser game now uses an actual Three.js 3D scene, not a video or flat image. This update addresses screenshots from a phone:

- Player car: corrects the GLB off-origin rotation pivot that could move imported vehicles outside the chase camera.
- Camera: portrait-safe camera and selectable CHASE / SIDE / HOOD viewpoints.
- Track: 3D tarmac, pits, spectator seating, mountains, trees, cones, guardrails and trackside signs.
- Garage: improved workshop props, service bays, metallic reflections and ceiling lights.
- Materials: PBR updates for glass, tires and body panels; neutral reflections and soft ground shadows.
- UI: staging pole outside the race camera; GO notice fades and garage start button avoids the car.
- Mobile: dynamic light count and render resolution are capped.

Known limits: The user's Volkswagen GLB is only available through local import on each device, not permanently copied to the GitHub repo. Realistic mesh topology, UV/texture maps, detachable doors/bonnet, accurate physics and audio are future work. Smoke tests validate syntax and UI wiring but not phone rendering quality or FPS.

Play: https://scrapline-web-production.up.railway.app/


## V0.4 Mobile driving and graphics (Nov 11, 2026)

The 3D browser experience has an updated driving pass:

- Real 402.336 m progress from simulated car movement, stronger accelerating motion, gear ratios, wheel spin tied to road speed, and quarter-mile tuned around 14 seconds in automated physics simulation.
- Launch gameplay: press the throttle as the light turns green for a quick tire chirp and full grip. Holding before green or missing the green produces longer wheelspin and traction penalty.
- Mobile driving HUD: large analog-style RPM dial with a **narrow green perfect-shift band**, thumb throttle pedal, manual/automatic gear selection, and shift feedback.
- Cameras: CHASE, SIDE, HOOD and CINEMATIC, plus in-game distance and height sliders and touch-drag/pinch adjustments.
- Original WebAudio effects: pitch-changing engine note, clean-launch chirp, longer wheelspin sound, and sound on/off toggle.
- 3D environment: roadside industrial buildings, shutters, signs, workshop roof equipment, roadside markers and less artificial rounded hills.
- User-imported Golf: darker true-black rubber tires, rim/tyre material split, modest wheel inset, translucent window glass, individual front/rear seats, dashboard, steering wheel and seated driver silhouette.

This remains an **arcade prototype**. Engine power and traction are simplified; sounds are synthesized rather than sampled from a real Golf; it is not a full vehicle dynamics simulation. The underlying Volkswagen GLB still needs a dedicated high-fidelity mesh/UV/texture overhaul and separately rigged, animated body parts to reach modern premium racing-game visual quality. User GLB imports are saved locally on the device, not distributed with the repository.

Open https://scrapline-web-production.up.railway.app/ and refresh if an old version is cached.

## Midnight garage visual pass (v0.5)

A first step toward an original street-racing presentation: a dark studio with red architectural lights, a low camera, clearcoat body materials and a planar reflective floor. The customization drawer opens on demand so the vehicle remains visible. The included original hatchback now has crowned bonnet and roof meshes and smooth side-panel normals; it remains a prototype, not a production-quality Golf asset.

The floor reflection renders an additional scene pass at 256² on narrow screens and 512² on wider screens. These are render-target limits, not measured performance guarantees. Phone GPU/FPS and heat checks are still required before visual milestone acceptance. Imported GLBs remain device-local and retain the existing naming requirements for paint and parts.

Validation: JavaScript syntax/UI wiring smoke checks and race physics simulation pass. Corrected an existing smoke assertion to check the quarter-mile constant in its actual source module. Blender export succeeds. Interactive browser verification was blocked in the editing environment (missing Chromium executable; browser download denied; remote browser cannot reach the local server). Do not treat automated checks as visual acceptance.

## Real-time racing and phone rendering fixes (v0.6)

Race physics now runs at a fixed 120 Hz independently of rendering. Previously both the race and vehicle update clamped long frames to 50 ms, so slow devices discarded elapsed time and drove in slow motion. The new clock consumes visible frame time in small steps; switching tabs pauses the race without catch-up. GPU rendering is no longer deliberately capped to 30 FPS on narrow screens. A conservative pixel ratio and automatic resolution reductions respond to sustained slow frames.

Track units now match the 4.15m normalized car: one metre of travel is one scene unit, with a full-size quarter-mile road, closer/lower chase camera and speed-dependent field of view/airflow. The previous 0.18 scene-units-per-metre scale reduced the visual movement to 18% of the indicated road speed.

The mirror floor has been replaced with a rough environment-lit material, removing its extra scene render and oversized sharp duplicate car. Static geometry is combined by shared material; the full strip uses 64 drawable meshes (previous strip: 444), despite the longer road and additional distant buildings. Imported material copies are shared and a generated cabin is added only when recognizable cabin parts are absent.

Run `npm ci && npm test`. Tests exercise actual race countdown/AI/finish simulation at 5–120 FPS and mixed 200/450ms frames, plus static batching bounds and scene drawables. These checks do not measure GPU FPS, real-phone heat, or visual quality. The saved Volkswagen in the user's screenshots is a device-local model and has not been replaced or geometrically rebuilt by this fix.

## Manual gearbox, launch control and vehicle dial (v0.7)

The Golf starts with a five-speed manual. Its race auto toggle is hidden/disabled unless the selected vehicle has a factory DSG/automatic profile or an automatic conversion has been explicitly fitted in the garage. Conversion fitment is a local prototype upgrade with no currency charge; it is stored per vehicle. Unknown vehicle profiles default to manual. The AI now makes manual-driver shift decisions too.

At staging, hold the pedal to raise revs continuously; drag down to reduce throttle and hold the green 3400–4000 RPM launch band. On green, tap **LAUNCH** (keyboard E/Shift) to release the clutch. The same button then changes to **SHIFT**. High revs cause spin, low revs bog, and a reaction beyond 250 ms loses a perfect launch. Needle movement follows engine inertia, including a short clutch engagement/shift RPM transition. The manual rev limiter prevents accelerating indefinitely in first gear. Perfect shifts require 6375–6525 RPM, a 150 RPM interval; the rendered band derives from the same profile values. The original SVG dial is Mk1-inspired rather than a photo-exact OEM reproduction. Vehicle profiles own the dial limits, bands and audio.

The sphere-like backdrop hills intersecting the full-size road have been removed. A downward-triangle road-clearance regression covers both lanes and the centre for the whole quarter mile, excluding the overhead finish gantry. Garage controls are explicitly hidden while racing.

A CC0 **real Golf GTI recording** replaces the oscillator when loaded, with RPM-controlled playback and a brief gear-change volume interruption. See `web/audio/CREDITS.md` for source, license and processing. **The source does not verify Mk1 generation.** The game identifies this limitation in the garage; the synthesized fallback remains for failed audio loading. Authentic Mk1 idle/load/deceleration sample sets remain pending.

`npm test` covers manual/auto gating, smooth staging, launch outcomes, limiter/shift behavior, the narrow shift boundaries and audio routing, alongside frame-rate invariance and scenery clearance. No on-device FPS or audio audition is claimed by these automated checks.

## Dry engine sound, wheel axles, trim and bottom instruments (v0.8)

The short Golf GTI pass-by loop is no longer the default because its repeating ambient character sounded hollow. The Golf now uses original dry inline-four synthesis with a quieter wind layer and existing gear-change cut. This is a synthesized substitute, not an authentic Mk1 recording. The previous CC0 source remains available for optional recorded profiles and its credits are retained.

Imported wheels now get a centred spin pivot and an axle inferred from transformed tyre vertices, preserving fitted camber/toe and mesh orientation. This replaces rotation about an arbitrary GLB origin/local Z and removes the previous blanket pivot inset. The included GLB's separately exported tyre/spoke/tread meshes are collected into four assemblies. Unsupported wheel names remain static rather than rotating unrelated body geometry.

Exterior bumper/moulding parts receive satin black trim materials. Imports without separate trim get narrow bumper and door moulding strips anchored to surface ray hits, while body paint remains customizable. Matching RPM/km/h dials, digital speed and gear now occupy a bottom instrument binnacle, leaving the middle road view open.

Validation: npm test includes rotated/off-centre wheel fitment and full-rotation axle checks, clone metadata, all four included wheel assemblies, body-paint preservation and dry waveform signal checks. A DOM integration check verifies both bottom dials and that lower speed/gear match race telemetry through launch/driving. Real-phone audio audition, visual inspection of the user's device-local model and phone FPS remain pending.

## Touch shifting and window rubber correction (v0.9)

Shift/launch activates on primary-button pointer-down, including a secondary touch while the first finger holds throttle. Release/click is no longer required. Touch-generated clicks are suppressed to avoid double shifts; keyboard/assistive clicks remain supported. The button is larger and shows immediate pressed feedback. One request during the 100ms shift transition can be buffered for up to 120ms and is consumed once; grading still uses the actual RPM when that shift occurs.

The requested black trim is window rubber, not added body strips. Remove the procedural bumper/door-strip fallback and its broad material recolouring. Existing named window seals become black rubber; separate glass pane boundaries receive narrow 9mm gasket geometry. Exporter vertex splits are welded, disconnected panes stay separate, and closed thin glass uses a projected outline. Mixed body/glass materials and lamp/mirror surfaces are filtered. Body paint and source bumpers retain their original materials.

Regression checks exercise secondary-finger pointer-down with held throttle, duplicate-click suppression, exactly one buffered shift, separate/non-indexed/solid glass panes, mixed materials, excluded headlamps and the included GLB's window contours. The device-local Golf still requires phone review; the uploaded recordings were inspected through extracted frames, not used as model geometry.

## Road contact, launch robot and visual detail (v0.10)

Race clones now align the tyre assemblies to the actual raised road (0.06m contact target), rather than aligning the lowest body/exhaust point to zero. Whole-car acceleration pitch is removed until body/suspension can move independently of wheels. Contact shadows and paint markings sit below the tyres, and garage tyre/floor/shadow heights are also aligned.

A red/amber/green traffic-light robot displays the launch countdown from the race state. The shift button/glow flashes green in the 150 RPM perfect interval and amber above it, respecting reduced-motion preferences. Camera mode/zoom/height can be set during staging or explicitly locked; all camera controls/gestures freeze and hide at green for that race and reset on restart. While moving, duplicate top gauges disappear in favour of a compact timer and the bottom instruments; sound remains accessible in the top bar.

The strip now includes pitched warehouse roofs, parapets, recessed roller doors/slats, structural awnings and framed windows. Shared-material batching keeps the full static strip at 70 drawable meshes. Body-only paint gets glossy physical clearcoat and crease-aware smooth normals, with shinier alloys and rounded generated interior details. These are shading/detail changes: the device-local Golf's low-poly silhouette is not rebuilt. Window seals are opaque near-black matte rubber with very low environment reflection; named seals sharing a body material are separated so the paint is not blackened.

Validation: existing tests pass plus transformed-parent tyre grounding, robot states, paint/seal material separation and building geometry counts. DOM checks cover red/amber/green timing, camera lock/reset, hidden driving gauges, retained sound control and shift cues. On-phone appearance, touch feel, GPU FPS and the user's saved mesh still require review.

## Rendered-green launch and linked tyre feedback (v0.11)

Perfect-launch reaction is measured from the first completed rendered green frame, rather than simulation time accumulated before the player sees green. The renderer explicitly marks presentation; visibility changes/restarts reset the timestamp. The reaction allowance is 450ms. The 3400–4000 RPM launch band is unchanged, but a staging pedal detent over a wider drag range makes its midpoint easier to hold. Driving throttle remains continuous. Perfect shifts retain the narrow 150 RPM interval.

One tyre-feedback event now drives squeal duration, visible driven-wheel spin and smoke. Perfect launches give a short 120ms squeak/brief spin without a smoke cloud; late and over-rev launches give longer squeals, real traction loss and smoke. Perfect shifts into second chirp for the base Golf; third-gear chirps require at least 1.2x power, and higher gears do not chirp. Thresholds and driven axle belong to the vehicle profile. Smoke is now a soft sprite emitted from the driven axle (front for the Golf), with capped particles and cleanup on restart. Tyre voices have a soft tonal attack instead of the sharp noise burst and are faded/stopped on mute/exit.

The dry engine waveform gains a modest richer exhaust harmonic/gain mix for more roar. It is still synthesis, not authenticated recorded Mk1 audio.

Validation: the full test suite covers displayed-green latency, launch pedal detent, perfect/late grip-to-audio/smoke linkage, power/gear thresholds, tyre envelope attack and stop, and driven-axle smoke. A DOM integration check exercises the actual pedal → rendered-green → launch/shift feedback path and a late launch with smoke. Phone audio audition and GPU performance remain pending. See docs/ASSET_CANDIDATES.md for the user-referenced Sketchfab Golf, which is not installed.

## Expanded garage (Alpha 0.19)

The live browser garage now has eight selectable cars: Golf Mk1, Supra Mk4, BMW M3 E92, Porsche GT3 RS, BMW E39, BMW M4 F82, Skyline GT-R R33 and BMW E36. The four additions have optimized user-uploaded models, original model-inspired RPM/km/h gauges, manual gearboxes, per-car records/customization and labelled substitute recorded audio. Exact-generation sounds for the four additions remain pending. Rapid car switching can no longer start stale overlapping engine voices. See [additional fleet details and validation](docs/ADDITIONAL_FLEET.md).

## Steady engine playback (Alpha 0.20)

All eight cars now use one phase-stabilized, recording-derived engine tone through staging and racing, removing captured pitch/volume wobble and multi-recording overlap. The Golf source showed the largest measured instability. Exact car recordings remain pending; these processed temporary tones change timbre and still need phone listening. See [audio audit, validation and downloadable recording candidates](docs/STEADY_ENGINE_AUDIO.md).

## Original combustion sound (Alpha 0.21)

All eight cars now have original engine-layout-inspired sound generated on the audio thread, with per-car firing/bank patterns, exhaust/intake response, turbo air and shift cuts. This replaces the flattened loops as the default. No paid audio pack is required. [Sound check](https://scrapline-web-production.up.railway.app/sound-check.html) lets you rev and shift every car without the 3D scene. These are coded approximations; exact recording fidelity and phone sound/performance still require review. See [implementation and verification](docs/COMBUSTION_AUDIO.md).

## Recorded Golf and M4 comparison

[Try the playable real-recording comparison](https://scrapline-web-production.up.railway.app/recorded-drive.html): idle, held revving, lift-off and gear-change response for Golf and M4, using the accepted real references. This is a listening comparison before fleet rollout. The full M4 preview has also been recovered after the previous transfer was found truncated. See [source preparation, playback and validation](docs/RECORDED_DRIVE_PREVIEW.md).

## Race a Friend

Alpha 0.23 adds private two-player Colyseus/WebSocket races on the existing Railway service. Choose **RACE A FRIEND**, create/share a six-digit code, and have both racers ready up. See [friend-race setup, validation and operational limits](docs/FRIEND_RACES.md). Run `npm run test:multiplayer` for independent-client network and UI integration checks. Node 22 or newer is required.

### Watch live races (Alpha 0.70)

Open **Race a Friend → Live Races → Watch**. Select either driver's card to follow their car; camera modes, sound and fullscreen remain available. Spectators see the live race, official results and finish replay, and can leave with **Leave Race** or Escape.

Online challenges are watchable. Code-based private rooms stay hidden unless the host selects **Allow spectators for my private room** before creating the room. The watch list and spectator stream never disclose the private race code or invite tokens.

Each race supports up to 16 viewers on a separate read-only Colyseus room. Viewers receive a bounded 10 Hz stream, cannot send driving/readiness/rematch commands, and do not occupy racer seats, keep an abandoned race alive, or pause a race when they leave.
