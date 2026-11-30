# Alpha 0.32 — street, drone camera and Meadow Market starter

Remove on-screen left/right steering and keyboard steering handlers. Current
friend clients send zero steering; retain the bounded protocol fields for older
clients. Throttle, launch, manual shifts, wheel cosmetics and audio are unchanged.

The default drone camera continuously orbits and gently changes height, distance
and FOV. Its focus blends toward the rival when the two cars are close. Follow
translation is applied immediately, smoothing only the orbit offset, so speed
and slow display frames do not leave the camera behind. The aerial corridor is
at least 8.2 m high and within 11 m of the road centre, above track furniture and
outside house facades. There are no scene raycasts or collision scans per frame.
Finger rotation/chase, camera lock and zoom remain available.

Remove the asphalt's negative polygon offset that could cover road paint. Wider
white paint is above the asphalt and the race camera uses a 0.12 m near plane
for improved depth precision. Start/finish markings remain at the selected
402.336 m or 800 m distance.

Auto lighting follows UTC+2/Namibia time, blending dawn/day/dusk/night. The LIGHT
button offers Auto, Day and Night review modes. Street lamps have emissive heads,
instanced soft road pools and only two nearby unshadowed point lights; windows
illuminate at night. Sun/hemisphere light and sky/fog/environment change together.
Garage lighting and clipping are restored on exit.

Add 28 residential houses with pitched roofs, ridges, chimneys, gutters, framed
windows, porches, steps, garden boxes, fences and footpaths. These are original
static geometry and shared materials. All houses and lamp geometry are batched:
1,525 meshes become 42 drawables in the isolated scenery test; the full strip
remains below its existing 150-drawable budget (116 before the starter loads).
This is a geometry budget, not a claim of measured Android frame rate.

The starter is the exact `farmer-woman.glb` used in Meadow Market, bundled and
gzip-compressed (363,719 bytes). Reuse her female workwear material treatment and
original Idle_Neutral, Wave and Run clips. She waves during staging, clears the
road at green and is hidden after two seconds; animation cannot gate or change
race timing. Solo and friend countdowns drive the same presentation. No model or
animation subscription was purchased; the source project's CC0 credits accompany
the asset. The original farm model remains unchanged.

`tests/street_scene.mjs` checks camera clearance/follow invariance, Namibia
lighting, lighting limits, house count and batching, the bundled skeleton/clips,
starter staging/clearance and removal of steering controls. Existing audio,
physics, wheel cosmetics, multiplayer, reconnection and finish tests still run.
