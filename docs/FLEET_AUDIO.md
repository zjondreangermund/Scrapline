# Fleet audio — Alpha 0.51

Engine-inspired generated voices, with physics-matched fuel-cut limits. The five approved engine tones are retained; the other twelve have new individual profiles for listening feedback. These are sound-design profiles, not verified OEM recordings.

| Car | Voice | Fuel cut (RPM) | Listening status |
| --- | --- | ---: | --- |
| Golf Mk1 | Golf Mk1 · approved four-cylinder | 7500 | Approved tone fitted |
| Toyota Supra Mk4 | Supra · 2JZ twin-turbo six | 7200 | Approved tone fitted |
| BMW M3 E92 | BMW M3 E92 · high-rev V8 | 8400 | New profile fitted; feedback pending |
| Porsche 911 GT3 RS | Porsche GT3 RS · high-rev flat-six | 9000 | New profile fitted; feedback pending |
| BMW E39 | BMW E39 · deep V8 | 7000 | New profile fitted; feedback pending |
| BMW M4 F82 | BMW M4 F82 · twin-turbo six | 7600 | New profile fitted; feedback pending |
| Nissan Skyline GT-R R33 | Skyline R33 · RB26 twin-turbo six | 8000 | New profile fitted; feedback pending |
| BMW E36 | BMW E36 · naturally aspirated six | 6800 | New profile fitted; feedback pending |
| Mazda RX-7 | RX-7 · 13B twin-turbo rotary | 8000 | Approved tone fitted |
| Toyota AE86 Sprinter Trueno | Toyota AE86 · high-rev four | 7600 | New profile fitted; feedback pending |
| BMW M3 E30 | E30 · a little grumpier | 7300 | Approved tone fitted |
| BMW M3 GTR E46 | BMW E46 GTR · V8-inspired bark | 8000 | New profile fitted; feedback pending |
| Nissan GT-R R35 | GT-R R35 · VR38 twin-turbo V6 | 7200 | New profile fitted; feedback pending |
| Porsche 911 930 Turbo | Porsche 930 · turbo flat-six | 6800 | New profile fitted; feedback pending |
| Ford F-150 Raptor | Raptor · rebuilt heavy exhaust | 6500 | Approved tone fitted |
| Volkswagen Golf GTI Mk7 | Golf GTI Mk7 · turbo four | 6800 | New profile fitted; feedback pending |
| Nissan Fairlady 300ZX Z32 | Nissan 300ZX · twin-turbo V6 | 7200 | New profile fitted; feedback pending |

The old free-rev target stopped 300 RPM short of fuel cut. Free revving now reaches the true limit, while staging-assist and AI throttle calibration preserve the launch midpoint. Solo, server simulation and client prediction share this change. Existing road-speed limiting and measured time-slip/statistics logic remain in place.

The green shift band is checked to remain below fuel cut. Modern browsers use sample-level worklet cuts; the recording fallback also receives an audible limiter gate. The approved Golf engine body is tested sample-for-sample below the limiter.

Listen at `/sound-check.html`; select a car and hold to rev, or move the slider. Direct links accept `?car=<vehicle-id>`.

## Exhaust-body revision

The twelve previously unapproved performance voices now use a separate pressure-exhaust renderer. Broad low resonances, individual manifold groups, bank balance and load-dependent outlet filters replace the shared bright combustion renderer. The GT3 retains six-cylinder firing but follows the heavier Raptor direction with a clearer upper exhaust bark. E92, E39, M4 and R33 have separate body/filter/manifold settings. These remain generated sound designs requiring listening feedback. Approved Golf, E30, Raptor, RX7 and Supra renderers are unchanged. No audio downloads or extra hosting service are added.

## Four-car listening revision

The remaining Fairlady 300ZX, R35 and 930 voices now have distinct grouped manifold pulses, stronger low body, reduced upper edge and quieter secondary banks. The E30 now routes to its own pressure-exhaust voice instead of the historical grumpy combustion preset. Historical preview presets remain available; the other thirteen fitted voices remain unchanged from Alpha 0.50. These four revisions still need listening approval. No new assets or services.
