# Alpha 0.41 — multiplayer motion and opponent volume

Remote motion now uses a steadily advancing playback clock with limited clock adjustment, a slightly larger jitter buffer, and bounded position correction. Incoming packets no longer directly teleport the rendered opponent. Extrapolation remains bounded to 150 ms; pauses apply the authoritative frozen state. This affects presentation only; the server still decides physics, finish times and results.

Local prediction retains up to two seconds of unacknowledged physics ticks instead of truncating replay to 400 ms. Corrections preserve visual continuity and limit how quickly positive distance offsets decay so the displayed car keeps moving. After the finish the client predicts braking between server snapshots rather than displaying packet-stepped runout.

The server schedules active broadcasts against a 50 ms cadence, avoiding the old reset-after-each-send interval drifting toward 66 ms. Cadence switches immediately when a race starts or pauses. Physics remains at 120 Hz; WebSocket image payloads, engine upgrades, customization and livery handling are unchanged.

Opponent-only output gain increases from .22 to .28 (about 27%, 2.1 dB). Existing separation attenuation, shared audio context, mute/page guards and the player's engine sound remain intact.

Validation: extended `tests/network_response.mjs` covers longer replay queues, delayed/bursty updates, bounded per-frame rival correction, moving local corrections, continuous runout and pause handling. `tests/finish_runout.mjs` checks opponent gain, distance fade and mute. Full `npm test` includes independent-client racing/reconnection and existing physics, audio baseline, garage and livery checks. Real mobile GPU/network conditions may still expose bottlenecks beyond simulated delay tests.
