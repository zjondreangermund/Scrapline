# Private world: road scenery and rendering cost

The eastern background formations could extend into the winding road, while decorative rocks had no collision. Eastern backdrop centres now include their full rotated radius beyond the driving boundary. Western hills keep their existing skyline positions and gain solid footprints; dune rocks and other roadside rocks/trunks also use the existing swept collision resolver. The dune approach and all main/drift roads are checked for clear decoration footprints.

Performance work preserves original vehicle meshes, texture sizes, lighting values, render resolution and scene detail:

- Static instances retain every original matrix and colour. A padded camera-frustum pass compacts visible instances into their existing batches and restores them when the camera turns. It updates at most every 50 ms while still, and immediately after significant camera movement. Newly loaded Ironline crowds and parked cars register with the same culler.
- Dune terrain is split into bounded static cells with every source triangle, material and vertex attribute retained. Smaller bounds allow normal frustum culling. Hidden, animated and transparent objects are excluded from static partitioning.
- Zero-opacity road glow planes and zero-intensity local lights stop rendering. Their existing appearance returns when the lighting state requires it.
- Parked rider IK reuses a solved stance until the host transform or steering changes. Moving away, terrain changes and steering invalidate the pose normally.
- A fixed obstacle grid narrows each driving collision query to nearby bodies while preserving original obstacle order and the swept/depenetration resolver. HUD text is only assigned when its displayed value changes.

## Measurements and checks

The same 600×800 portrait view, camera position, target, FOV and 1.35 pixel ratio on the original and updated scene submitted **504,414 → 307,046 triangles** (39.1% less), with **119 draw calls in both cases**. This is a software-browser geometry measurement, not a physical-phone FPS claim. The source assets and visible close-up detail are retained. The background-placement correction is an intentional scenery-position change.

`tests/world_performance_browser.mjs` checks actual world roads, all newly solid scenery footprints, 3,000 full-list versus indexed collision cases, camera-frustum instance reduction and parked-rider cache invalidation. The measured world had 251 obstacle bodies, averaging 1.19 candidates across those uniformly sampled world queries. All main and winding-road samples were clear, and collision results matched exactly. Repeated parked-rider calls made no additional pose-cache writes, while a position change triggered an update.

`tests/world_scenery.mjs` covers exact static triangle/material/attribute/bounds preservation, transformed parents, hidden objects, immediate camera-turn re-entry, instance colours, first-use empty batches, backdrop clearance, 42 solid dune rocks and another 2,000 collision equivalence cases. Existing bike/rider, protected-route, graphics and camera tests are retained.

Run `npm run test:world-performance`. Browser tests use `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:world-performance:browser` with the same optional Playwright/Chromium tooling as the other world tests. Full physical-phone FPS, memory, thermals and network behaviour require device testing before claiming that all lag is gone. Add future detail in bounded/nearby sections and measure its draw, triangle and texture costs incrementally.
