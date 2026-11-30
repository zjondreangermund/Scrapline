# Alpha 0.43 — time slips and setup trade-offs

The results popup compares both drivers, including the AI in solo and the real opponent in friend races. It adds reaction, launch quality/RPM, 60 ft, 330 ft, eighth-mile, 1,000 ft, quarter-mile and 800 m splits, 0–100 / 0–200 / 100–200 km/h, finish-line exit speed, top speed during the timed run, moving ET, perfect/early/late shift counts and a gear-by-gear shift/RPM log. Unreached gates or speeds show a dash rather than an estimated time.

Distance and speed crossings interpolate inside the existing 120 Hz physics steps. Splits and acceleration timings start at launch. Existing race ET and win rules continue to include reaction from green. As corrected in Alpha 0.44, reported reaction uses the same simulation green-to-launch clock as race ET. Multiplayer reaction is observed by the authoritative server and includes input transit time. Solo launch grading still compensates for the displayed green; that input grade does not overwrite the reported race-clock reaction. Exit speed is the instantaneous interpolated finish-line speed, not an average trap speed. All metrics stop at the timed finish and survive braking/replay. AI launch quality and accepted shifts use the same collector.

Customize → Engine → Setup & Tuning provides four bounded, game-balanced settings. They are simulation choices, not real-world engineering or dyno recommendations:

| Setting | Gain | Cost |
| --- | --- | --- |
| Short / long final drive | Short improves acceleration; long raises gear speed ceilings | Short lowers top-speed ceiling; long reduces drive force |
| Low / high power delivery | More pull in the chosen RPM range | Less pull at the opposite end |
| Soft / firm tyre pressure | Soft recovers from spin sooner; firm rolls with less resistance | Soft adds rolling resistance; firm prolongs spin recovery |
| Gentle / quick clutch | Gentle forgives bad shifts; quick reduces clean-shift interruption | Gentle engages slower; quick punishes early/late shifts more |

Balanced defaults retain the original physics. Setup saves per vehicle with garage preferences; Reset Balanced Setup restores it independently, while full Reset to Stock resets it alongside other modifications. Personal-best keys include nondefault tuning to avoid mixing setups. Existing installed engine-part upgrades still stack with setup.

Friend-room selection whitelists identifiers; clients cannot submit arbitrary gains, gear ratios or statistics. Server and local prediction derive identical drivetrains from the selected setup. Detailed time slips are attached only to completed snapshots, avoiding extra shift logs and split payloads during the live 20 Hz race stream. Reconnection/rematch uses the authoritative stats/reset paths.

Validation: `tests/time_slip_tuning.mjs` exercises interpolated gates, clipped finish speed, unreached speeds, frozen runout metrics, actual full runs, four setup trade-offs, validation, server/prediction agreement and safe DOM rendering. The two-independent-client test uses a tuned host and compares both clients' complete stats, including reaction + moving ET matching server race ET. The full suite covers existing physics, audio, garage, vehicle switching, liveries and reconnect/rematch behavior. Phone GPU visual testing is separate from these CPU/DOM and transport checks.
