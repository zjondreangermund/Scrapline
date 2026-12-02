# Alpha 0.93 draft — not for deployment
- Finish replay uses half-speed playback (approximately 2.7 seconds for the original window).
- Independent bounded gear-ratio sliders use actual drivetrain speed and torque calculations on both client and server. Values relative to factory ratio, not actual tooth counts. An unused gear cannot change ET.
- Full-width tuning controls and longer explanatory text.
- Online meet uses existing presence and challenge messages. Opt in to park, four real cars per page to cap GPU usage. Paint, rims, lights and normalized modular cosmetics shared; livery artwork is not yet synchronized in the meet. Challenge distances reuse existing authoritative race.
- Five deterministic pose variants using the original full-body driver rig. The source driver GLB is not bundled in main; local imported asset or future bundled asset is required. No placeholder character. Bonnets only open for models with a separate bonnet mesh. No fabricated geometry or unsupported claims.
- Before merge: run CI, two-client join/leave/challenge/reconnect tests and inspect real models on mobile; confirm pose orientation, engine-bay front and hood hinge fit for each vehicle. Do not deploy until approved.
