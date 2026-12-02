# Alpha 0.93 draft — not for deployment
- Finish replay uses half-speed playback (approximately 2.7 seconds for the original window).
- Independent bounded gear-ratio sliders use actual drivetrain speed and torque calculations on both client and server. Values relative to factory ratio, not actual tooth counts. An unused gear cannot change ET.
- Full-width tuning controls and longer explanatory text.
- Online meet uses existing presence and challenge messages. Opt in to park, four real cars per page to cap GPU usage. Paint, rims, lights and normalized modular cosmetics shared; livery artwork is not yet synchronized in the meet. Challenge distances reuse existing authoritative race.
- Five deterministic pose variants using the original full-body driver rig. The source driver GLB is not bundled in main; local imported asset or future bundled asset is required. No placeholder character. Bonnets only open for models with a separate bonnet mesh. No fabricated geometry or unsupported claims.
- Before merge: run CI, two-client join/leave/challenge/reconnect tests and inspect real models on mobile; confirm pose orientation, engine-bay front and hood hinge fit for each vehicle. Do not deploy until approved.

## Lobby and visual reactions
- Meet walls clone the currently loaded garage mural maps (local photo imports included); default art stays consistent when photos are absent.
- Emoji-only chat messages pop up in small sender-labelled balloons without opening chat; five animations, bounded at three on-screen and reduced-motion support. Text chat and history remain private.
- Side navigation opens existing solo race (Career entry, not a new progression system), online meet, settings, customization and garage. Manufacturer-only bottom strip opens paged live 3D turntables with real catalog GLBs. Three cars per page, one shared preview renderer, 20 fps cap; close releases preview resources. Mobile visuals and memory still require testing.

## Production compatibility gate
Per user instruction, individual gear ratios are SOLO/DYNO ONLY. Multiplayer selection strips ratio inputs server-side; clients use the same legacy eight controls. Default tuning retains the original drivetrain object and best-time key. Existing authoritative race rooms, rewards, engine failures and timing logic must remain unchanged. Production runs a single process with in-memory race rooms; a restart may interrupt active players. Do not release without CI and a safe rollout window.

## Community chat
Community messages are scoped to available car-meet participants, separate from opponent chat. A locally saved racer name gets a case-insensitive unique active-session handle, with a numeric suffix if taken. No durable account registration or identity verification. @mentions resolve on the server, suggestions use active handles, and messages highlight mentions. History is bounded to 40 messages in room memory, with a per-sender 5 messages/10 seconds limit and plain-text rendering. No race simulation messages are changed.
