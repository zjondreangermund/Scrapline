# CRANK unified motorshow development

Branch: `world-motorcycle-motorshow` (existing branch name retained). There is one `motorshow.html` entrance in the private world. The viewer lists all 43 existing cars and six uploaded additions together, with optional vehicle-type filters. No separate bike motorshow remains. New additions are development inventory only; they are not registered in the racing catalogue.

All six models are hosted, with creator/source/license information exposed in the viewer and `web/track-test/motorcycles/provenance.json`. The three texture-heavy Yamaha models have textures capped at 512 pixels (about 42 MiB before mipmaps rather than about 168 MiB); other models retain up to 1024 pixels. Original topology, rig, materials and animations are retained; mesh attributes use Draco quantization (position 16 bits, normals 12, UVs 14). Only the selected vehicle loads. Requests cancel when selection changes, stale models are disposed, rendering pauses when hidden, and the showroom renders at 30 FPS with DPR capped at 1.25.

## Audio state

| Vehicle | Installed sound |
| --- | --- |
| Suzuki Hayabusa | Real GSX1300 startup/departure recording by Heigh-hoo, CC0. Model year/exhaust not confirmed. |
| Yamaha R6 Race | Real Yamaha R6 recording by bodhistone, CC0; engine loop excerpt from the running-engine section. Exact race exhaust/year not confirmed. |
| 2015 Yamaha R6 | Same Yamaha R6 family recording; exact 2015 variant not confirmed. |
| Suzuki GSX-R750 | Matching distributable recording still required. No substitute. |
| Yamaha R1 Race | Matching distributable recording still required. Confirm model year/crank layout. No substitute. |
| Yamaha Banshee 350 | Matching two-stroke twin recording still required. No substitute. |
| Existing cars | Current game recordings and their existing identity/substitute labels. |

Audio is manually played, stops when selection changes or the page is hidden, and uses default volume 35%. Installed recordings and transformations are documented with hashes in `audio-provenance.json`. The viewer offers a session-only recording audition for development. Auditions are not saved or presented as verified recordings. None of these are calibrated idle/load RPM banks yet.

## Rebuild and verification

1. Install the development dependencies with `npm ci --include=dev`, and Python Pillow.
2. Run `python tools/prepare_motorshow.py /path/to/uploads`.
3. Run `node tools/compress_motorshow.mjs web/track-test/motorcycles`.
4. Recordings: Hayabusa public MP3 preview unchanged; Yamaha R6 world/viewer loop now uses the running-engine excerpt, not the mostly silent first 90 seconds. See `world-audio-provenance.json` for the downloaded byte range, trimmed offsets and hashes. Sources are in `audio-provenance.json`.
5. Run `npm run test:motorshow`, `node tests/track_preview_access.mjs`, and `npm run test:shared-assets`.

`three` is a production dependency because the viewer serves its modules and Draco decoders locally. Routes remain protected by the preview capability. The isolated development service may set `CRANK_WORLD_PREVIEW_HASH` (SHA-256 of a new 32-character invite), used consistently by preview pages, world multiplayer and DJ routes. Existing production preview capabilities continue to work when that variable is absent.

Develop and test this branch before any promotion into the original game.
