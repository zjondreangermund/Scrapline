# Private workshop and dyno workspace

The protected development garage places modification categories and parts in a full-width bottom drawer, leaving the vehicle visible above it. View controls and factory restoration actions live in compact popovers. Home navigation includes Dyno / Tune; Install APK is available in the top bar.

The dyno offers Automatic and Manual driving. Automatic uses the existing vehicle physics, shifts into the selected test gear and records a measured pull to the limiter. Results remain available while the player changes performance parts or unlocks, edits and saves tuning, then runs again in the same room. The previous pull remains available for comparison. Tuning and parts are disabled during an active pull; an unsaved tuning draft blocks a new run. Engine swaps still require engine removal through the existing workshop flow.

All UI overrides are served only through the protected garage. Public garage modules, player save formats and multiplayer behavior are unchanged. The private installation popup does not register the public service worker.

Validation:

- `npm test`: existing regression suite plus automatic dyno coverage for all 43 stock vehicle profiles.
- `npm run test:private-dyno:browser`: real Chromium / E36 asset, desktop and phone layouts, actual automatic and manual controls, part and saved tune changes between runs, previous-run comparison, airbrush and install flows, clean exit, and no public API writes.

Mobile view follow-up: the camera fits visible vehicle meshes with a lower viewing angle, excluding hidden variants. The dyno tabs and automatic driver/gear/run controls share one compact row in landscape. The panel's top grip supports drag and keyboard resizing, with a minimum remaining vehicle preview even after rotation. View car / Show controls folds the panel without stopping the dyno session. Native vertical touch scrolling remains available when a gesture starts on a horizontally scrollable part card.
