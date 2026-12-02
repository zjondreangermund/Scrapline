# Alpha 0.73: racers, replacement parts and engine builds

The safe order is to prepare and verify each car before releasing full body kits for it. A car needs named original parts, local mounting frames, compatible replacement IDs and an exact route back to stock. Connected bodywork must be separated at its panel seams in the source model; disconnected islands can be separated without cutting the shell. A bumper replacement removes the corresponding factory geometry. A lip or splitter remains an explicitly labelled add-on. Model-specific fitments prevent a generic bumper or engine from being placed over every car.

## Delivered

- Seated helmeted racers on all 38 shipped cars. `driverAnchors.js` records measured steering/cabin positions from the actual uploaded layouts (nine right-hand-drive and 29 left-hand-drive), rather than inferring the side from the manufacturer. Most anchors use steering geometry; Raptor, RS7-R and Golf R 2025 use fitted wheel depth on the measured instrument-cluster side. Custom cabins with an explicit `SteeringAssembly` use that node directly. Five material batches per racer, preserved window maps and readable cabin glazing.
- Golf Mk1 front and rear **Street bumper** options remove the factory bumper islands, markers and associated trim before fitting new shells. Stock restores the original index buffers. Existing lip/splitter/diffuser options remain add-ons with distinct names. Other models retain their current fitment restrictions.
- Fuel system, cooling and flywheel/clutch upgrades join intake, exhaust, ECU and internals. Power values are game balancing, not factory horsepower or dyno measurements.
- Golf Mk1 custom engine conversions: 2.0 turbo four (Golf Mk5 engine voice), 3.2 VR6 (Golf R32 voice), and K20 (Integra DC5 voice). Engine sound, tachometer range, limiter, launch/shift bands and gear-speed calibration follow the installed engine. Transmission choice remains a separate build choice. Existing donor voices are synthesized engine-layout sounds, not newly sourced factory recordings.
- The server validates supported conversions and uses the same built profile as local prediction. Rivals and spectators receive the installed engine's voice. Stock profile data and historical audio baselines remain guarded.
- Original 3D engine assemblies and parts, fitted first to the Golf Mk1 bay. Changing the engine build hides the authored engine and radiator assembly before inserting the modeled build. Restoring stock restores those originals. Parts include the block, sump, head, valve cover, pistons, rods, cams, crank, headers, airbox/filter, intake, fuel rail/injectors, ECU, radiator, oil cooler, clutch/flywheel and turbo/charge pipe. Repeated components are batched; hidden bay geometry is not rendered during racing. `VIEW ENGINE BAY` opens the Golf's bonnet.
- Three editable assembly GLBs and eight component/subassembly GLBs in `game/assets/parts`, reproducible with `node tools/export_engine_parts.mjs`. These are original game models, not exact manufacturer CAD files.

## Fitment expansion

For the next car: separate original front/rear bumpers, bonnet, skirts, lights and engine/cooling assemblies; record mount positions, orientation, size envelope, paint surfaces and steering/seat anchors; validate replacements through a full stock → fitted → stock cycle; then enable only the verified parts and conversions in its catalog. This is still required for full replacement kits and visible engine-bay builds beyond the Golf Mk1.

## Verification

Full regression suite; actual 38-car geometry checks for driver sides/cabin bounds/cloning; factory bumper removal and exact geometry restoration; engine/radiator replacement and restore; bounded named-component previews; swap limits and donor voice identity; and two independent WebSocket clients with different conversions retaining their server physics, sounds and body choices. An exported 2.0 turbo assembly was rendered in Blender for a geometry/material check. Phone FPS and cabin appearance still need device review.
