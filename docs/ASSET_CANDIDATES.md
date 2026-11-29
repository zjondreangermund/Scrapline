# Installed Golf Mk1 tuning

- Volkswagen Golf mk1 [Tuning] by Black Snow / BlackSnow02.
- Source: https://sketchfab.com/3d-models/volkswagen-golf-mk1-tuning-191d4905f1274cee8539a39a0a672fd9
- License: Creative Commons Attribution 4.0, https://creativecommons.org/licenses/by/4.0/
- Authorized GLB supplied by the user on 2026-11-29. Public metadata/license checked 2026-11-29.
- Attribution appears in the garage. No endorsement by the artist or Volkswagen is implied.
- Modifications: geometry decimation (249,891 to 95,426 triangles), grouped by material (61 meshes), textures capped at 1024px, JPEG conversion, clearcoat, named paint/rim materials, separate wheel assemblies with fixed calipers, hinged bonnet.
- Reproduce: `blender -b --python tools/prepare_golf.py -- source.glb game/assets/golf_mk1_black_snow.glb`, then gzip level 9. The server supplies the compressed GLB with Content-Encoding gzip. Source upload is retained outside the git tree.
- Device-local uploads are preserved and accessible using RESTORE SAVED MODEL. Existing installations migrate to the optimized default unless they explicitly upload/select a custom model after this update.
- Source is a lowered tuning model. Runtime grounds the tyre contact patches; it does not simulate suspension travel.

# Tyre recording

- Screeching Tires #1, Dorian CLAIR, BigSoundBank #2368.
- Source: https://bigsoundbank.com/screeching-tires-1-s2368.html
- Download: https://bigsoundbank.com/UPLOAD/mp3/2368.mp3
- CC0 (public domain), https://creativecommons.org/publicdomain/zero/1.0/
- Retrieved 2026-11-29. Cropped to 1.65 seconds, high-pass 180 Hz, low-pass 6500 Hz, soft fades, 24 kHz mono PCM16. Runtime uses natural playback rate with event-duration gain envelopes. No swept sine or vibrato.
- This is a real tyre recording, not a Golf-specific engine recording. Slow/offline loading uses a quiet broadband friction fallback. Engine audio is unchanged.
