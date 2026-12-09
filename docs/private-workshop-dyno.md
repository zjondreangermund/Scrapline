# Private workshop and dyno workspace

The protected development garage places modification categories and parts in a full-width bottom drawer, leaving the vehicle visible above it. View controls and factory restoration actions live in compact popovers. Home navigation includes Dyno / Tune; Install APK is available in the top bar.

The dyno offers Automatic and Manual driving. Automatic uses the existing vehicle physics, shifts into the selected test gear and records a measured pull to the limiter. Results remain available while the player changes performance parts or unlocks, edits and saves tuning, then runs again in the same room. The previous pull remains available for comparison. Tuning and parts are disabled during an active pull; an unsaved tuning draft blocks a new run. Engine swaps still require engine removal through the existing workshop flow.

All UI overrides are served only through the protected garage. Public garage modules, player save formats and multiplayer behavior are unchanged. The private installation popup does not register the public service worker.

Validation:

- `npm test`: existing regression suite plus automatic dyno coverage for all 43 stock vehicle profiles.
- `npm run test:private-dyno:browser`: real Chromium / E36 asset, desktop and phone layouts, actual automatic and manual controls, part and saved tune changes between runs, previous-run comparison, airbrush and install flows, clean exit, and no public API writes.

Mobile view follow-up: the camera fits visible vehicle meshes with a lower viewing angle, excluding hidden variants. The dyno tabs and automatic driver/gear/run controls share one compact row in landscape. The panel's top grip supports drag and keyboard resizing, with a minimum remaining vehicle preview even after rotation. View car / Show controls folds the panel without stopping the dyno session. Native vertical touch scrolling remains available when a gesture starts on a horizontally scrollable part card.

Dyno coast-down and owned parts: completing a measured pull posts its result once and releases throttle while the same engine/wheel/roller simulation continues to slow. Results and tuning/part refitting remain available. Starting another pull, fitting an owned part or explicitly stopping ends the previous run; completion no longer resets wheel angles at high speed.

Parts use horizontal 3D thumbnail category browsers in Customize and the dyno, with rendered views for all 48 stock/road/competition variants. The private garage saves `ownedEngineParts` per vehicle, keeps existing fitted upgrades (including rebuild-package components), and treats factory parts as owned. The dyno exposes owned options only. Customize uses existing career part prices and the private garage's CR balance for new purchases; owned refits are free. Career balances, public purchase rules and public modules remain unchanged. This is the private free-play ownership ledger, not an authoritative multiplayer economy.

Browser validation covers continued RPM/speed decay after the graph appears, owned-only visibility, all category thumbnails, actual CR deduction/purchase/fitting, private save persistence and repeat tuning/pulls. A separate live-public comparison confirmed RPM and roller speed continue falling after pedal release.
