# CRANK motorcycle motorshow staging

Development only. No changes to main race catalog, multiplayer protocol, race physics, or approved car audio. This branch adds a protected world link and a one-model-at-a-time orbit viewer with per-vehicle local audio audition.

Place the six original .glb files in web/track-test/motorcycles/ with the exact names in the viewer. No binary model or recording has been uploaded by this commit. Local file selection is available for inspection once the branch is deployed. Host recordings with matching .mp3 or .wav filenames only after permission and identity are confirmed. Do not use one generic bike sound or treat raw reference audio as RPM-calibrated loops.

CC0 reference recordings: Heigh-hoo's Hayabusa startup (https://freesound.org/people/Heigh-hoo/sounds/49326/); bodhistone's R6 start/ride/stop (https://freesound.org/people/bodhistone/sounds/855305/). Both are references only, not embedded or downloaded. Confirm the race exhaust and exact model variant before approval. R1 model year determines whether conventional or crossplane crank is appropriate; Banshee requires two-stroke twin recordings. GSX-R750, R1 and Banshee need verified samples.

Before production: verify rights to distribute models and audio, optimize heavy textures with visual comparison, prepare individual idle/load/overrun/start/stop banks, validate mobile GPU memory, and test the six models and sounds on the private preview. Do not merge into production until approved.
