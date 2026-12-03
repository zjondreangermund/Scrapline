# CRANK Alpha 1.10: verified rankings and original graffiti branding

Rankings is available from the main menu. Categories include quarter mile, 800 m, 0–100, 100–200, 0–200, 60 ft and eighth mile. The screen includes monthly/previous-month/all-time periods, racer/model search, manufacturer/model/engine-swap/drivetrain/track/race-distance filters, pagination, a pinned personal best and an expandable run time slip. Months follow Africa/Windhoek time. Rankings use launch-to-gate elapsed times; reaction and green-to-finish time are shown separately in the slip. Missing/unreached metrics have no ranking value.

## Verified run sources

Ranked Quick Race runs a human against a server-controlled named AI rival in a private one-human room. It uses the same authoritative 120 Hz physics, validated control messages, prediction, reconnect protocol and models as multiplayer. Ordinary Quick Race remains practice and does not submit records. Authenticated multiplayer finishes qualify too. Career remains disabled; no venue layouts or career phases are unlocked by this update. Current records identify the actual existing CRANK Strip; planned real-world venue names are not attached to unrelated scenery.

HTTP score uploads are rejected. Only a completed, non-DNF player run from the server's race simulation is considered. AI entries, anonymous seats and forfeits are excluded. Pseudonymous player identities are derived server-side from the authenticated garage cookie; garage tokens and recovery codes are never included in the public board. Results preserve the car, engine/parts, drivetrain, gearbox, distance, track, date and measured stats used for that run. Private tune ratios are not published. Eligible new finishes retain the best record per player/car/build class/metric/month and all-time bucket. Queries then show one best row per player and car within the chosen filters. A slower run cannot replace a faster best.

Records are kept in `rankings/rankings.json` beneath the persistent garage directory. Writes are serialized and atomic; orphaned superseded run details are reclaimed and monthly buckets older than 24 months expire while all-time bests remain. Runtime ranking writes retry after transient storage failures. There is no fabricated initial leaderboard: it starts empty until players complete eligible runs. Ranked AI races issue no multiplayer-win prize.

Small thumbnails capture the player's actual garage renderer before joining a race, never DOM panels or codes. Authenticated uploads are format/dimension/size/rate bounded; a failed thumbnail never prevents a race. Each result freezes its content-addressed image, with a manufacturer badge fallback.

## Branding

`web/assets/crank-graffiti.webp` is a compressed copy of the owner's original Neon Graffiti CRANK Racing Logo. Its original letter artwork replaces provisional type in the header, loading state, rankings and garage/meet signs. The Golf launcher artwork is preserved. The same hosted asset is used by the website and installed Android shell.

## Validation

Rankings tests exercise real simulated measurements, monthly/all-time best retention, filters, unique player/car rows, unreached metrics, rejection of DNF/forfeit/client-posted times, persistent reloads, escaped UI text, filters, pinned rank and details. A real HTTP/WebSocket Ranked Quick Race verifies garage authentication, a named server AI, measured score publication, thumbnails, human reconnection, no AI rows and no multiplayer prize. Existing friend-race transport/UI, Career lock and shared-asset tests remain in place. Full suite runs before release. Physical-phone GPU appearance/performance still needs device validation.
