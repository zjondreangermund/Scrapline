# Race a Friend — Alpha 0.23

## Playing

Choose a catalog car and customize it in the garage. Select **RACE A FRIEND**, enter a name and create a private room. Share its six-digit code; the other racer enters that code with **JOIN ROOM**. Both cars load before **READY TO RACE** becomes available. Both racers must ready up; then the server starts a shared four-second countdown. Hold/adjust the pedal, launch on green and shift normally. Automatic conversions and factory automatic gearboxes also work. Results come from the server. **REMATCH** opens the readiness panel again; Garage/Leave returns to single-player.

Catalog model identity, paint, alloy color and headlight choice are shared. Each player keeps their existing local garage/customization. Uploaded GLB geometry stays on its owner's device; the other player sees the corresponding catalog car. No arbitrary model upload or large asset transfer is added to the match server.

## Authority and transport

Colyseus Core 0.18.30, WebSocket transport 0.18.5 and browser/Node SDK 0.18.10 are pinned in the lockfile. The SDK is served from the existing host, without a new CDN. HTTP assets, matchmaking and WebSockets share the current Railway service/port/domain. HTTPS clients use WSS. The existing one-replica production configuration is retained; no database, Redis, new paid service or extra replica is provisioned.

The server imports the same physics and vehicle profiles as single-player. It measures monotonic wall time independently of the Colyseus patch clock, integrates physics at 120 Hz and emits snapshots at approximately 20 Hz. Clients interpolate the displayed positions/RPM; they never submit position, speed, RPM, power, race time or a winner. Client messages carry only increasing sequence numbers, bounded throttle and a launch/shift action. The server validates timing, gear cooldowns, launch quality and the quarter-mile crossing, including sub-tick finish times. Both clients receive the same result. Online races do not write single-player local best times.

Rooms are unlisted, cryptographically random six-digit codes, with exactly two seats. The exposed matchmaking operations are create, exact-code join and token reconnect. HTTP/WS origins are checked, request/WS payload sizes are capped, per-IP matchmaking and per-seat control/input rates are bounded, stale/replayed/malformed inputs are rejected and the selected vehicle is allowlisted. These are authority/abuse controls, not a claim to eliminate bots or compensate all network latency. A six-digit invite is not an account login; share it privately.

## Reconnection and lifecycle

A dropped connection reserves its original seat/token for 30 seconds. The race pauses for both players while a seat is disconnected or restoring; input is released. The SDK automatically retries transient drops, and sessionStorage supports returning after a page reload in the same tab. After assets restore, the client explicitly resumes its seat with a fresh sequence. Old input messages are not replayed. Missing input heartbeats also trigger a pause after two seconds, so a phone background/network stall cannot leave the pedal held indefinitely. If restoration expires or a racer leaves, the server determines a forfeit. Both racers can ready for a rematch without changing the code.

Room state is held in this one process. Normal network reconnection works within the running instance; a service deployment, restart or crash ends active rooms. Invite codes expire after five minutes of lobby waiting; completed rooms expire after two minutes. There is a default cap of 64 rooms (`MAX_FRIEND_ROOMS`). Scaling beyond a single instance would require shared matchmaking/presence and should be designed before adding replicas. Existing Railway usage billing applies; no new subscription or purchase is introduced.

## Rendering and audio

The multiplayer adapter enters through the current race scene/HUD setup and retains camera orbit, visual suspension, local car appearance and single-player behavior. It loads the actual opponent catalog car and its profile's engine. The quieter opposite-lane mix follows server RPM/throttle/gear state and separation, with launch/shift tyre and pressure-release events generated only by server-accepted actions. Both audio sources stop for pause, finish, mute or exit. Scene assets loaded specifically for a friend room are disposed when leaving.

## Validation

`npm test` runs 27 suites. `npm run test:multiplayer` covers two separate real Colyseus SDK clients, real WebSockets, different car selections, capacity/privacy/origin checks, fabricated movement and malformed/replayed inputs, a shared countdown, same-seat reconnects before/during staging and during driving, a complete real-time race, identical times/winner on both clients, actual launch/shift events, rematch readiness, forfeit, stale pedal release, token cleanup, lobby/render integration, opponent car/audio selection, immutable garage and return to single-player.

The cloud browser cannot initialize WebGL; the 3D rendering/touch feel still needs phone review. The network tests do not depend on WebGL and drive the actual authoritative server with independent clients.

Production network verification can run the same two-client suite with `FRIEND_TEST_URL=https://scrapline-web-production.up.railway.app node tests/friend_multiplayer.mjs`. The suite creates its own private test rooms and closes them afterward; it does not inspect other players’ rooms.

Live Railway verification on 29 November 2026 passed with two independent HTTPS/WSS SDK clients: Golf 14.262 s and Supra 12.950 s, identical results/winner on both clients, lobby/staging/driving reconnection, rematch and forfeit. The remote suite waits for acknowledgements and ordered-message barriers instead of assuming LAN round-trip times. The phone garage uses side-by-side solo/friend buttons to keep Customize uncovered.

Alpha 0.24 sound restoration: the rival's continuous engine layer is disabled to remove the reported overlapping/warbling tone. Server-driven launch, wheelspin, shift and turbo-release cues remain audible. The local player uses the earlier recording tone; multiplayer timing, physics, reconnection and results are unchanged.

## Alpha 0.25: full pre-challenger audio rollback

Alpha 0.24 removed the continuous rival layer but left the main race using the newer short recorded-bank override. Following the continued warble report and request for the version before challenger audio, restore the exact RaceAudio controller, recorded-engine DSP and comparison controls from commit `0cbd3649217f8f7ae3e58dc50710a467f1475533`. Race profiles now pass through unchanged, matching that version's original engine path for every car. Do not switch the main race to the standalone comparison's short recorded banks. All challenger audio controllers and the later racing-shift/turbo additions are disabled/removed. The standalone recording comparison retains its historical explicit recording overrides and Golf click.

A hash manifest tests the restored audio modules byte-for-byte against the pre-challenger revision; a runtime test checks the historical Golf/M4 worklet selection and absence of a rival controller. Multiplayer state/results/reconnection, camera gestures and body motion remain. This verifies an actual code rollback rather than claiming a subjective listening result; phone listening still needs review.

Alpha 0.26 adds local input prediction with processed-input ACK replay and a timestamped opponent jitter buffer. Authoritative results are unchanged. See [response and shift-clack validation](MULTIPLAYER_RESPONSE.md). The separate metallic gearbox clack is now enabled in actual races; engine synthesis/playback remains on the restored baseline.
