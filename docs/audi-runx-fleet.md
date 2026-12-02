# Audi and RunX fleet — Alpha 0.71

The six supplied GLBs are registered for garage selection, single-player, online races and spectators. Attribution and original model links are retained in the catalog and optimized assets. Assets are loaded on selection, not all at startup. Preparation removes unused preview spheres, reduces meshes and textures, and exports four centered wheel anchors with fixed spin axes. Rebuild with Blender 4.3: `blender -b --python tools/prepare_audi_runx.py -- tools/audi_runx_manifest.json` with original uploads in `../upload/`.

| Vehicle | Sound design | Transmission in game |
| --- | --- | --- |
| 2008 Audi RS4 | 4.2 naturally aspirated cross-plane V8 | Six-speed manual |
| 2011 Audi R8 GT | Recorded Audi R8 sound (exact trim unverified), V10 synthesis fallback | Six-speed automatic (R-tronic) |
| 2022 ABT Audi RS7-R | 4.0 twin-turbo V8 | Eight-speed automatic |
| 2018 Audi RS3 Sportback | 2.5 turbo inline-five | Seven-speed dual clutch |
| 2001 Toyota Corolla RunX | Optional 1.8 2ZZ-GE VVTL-i setup, lift crossover | Six-speed manual |
| 2010 Audi TT RS | 2.5 turbo inline-five, separate exhaust tuning | Six-speed manual |

Sound provenance (updated in Alpha 0.72): the R8 now uses CC BY 4.0 field-recorded audio by Jonas Jocys, trimmed into eight recording-derived loops. Source, license, modifications, checksums and approximate RPM calibration are in `game/assets/audio/r8-recorded/provenance.json`. The recorder does not verify the exact model year or engine trim. Other cars use original procedural sound design in `web/audiRunxSounds.js`, not factory recordings. Each voice is used for startup, idle, driving, opponents and spectators through the shared audio routing. No audio from other games is redistributed. Model filename alone does not identify the RunX engine; the optional 2ZZ setup is a gameplay assumption. Performance values and gear speed limits are game balancing rather than claimed factory measurements.

The shared exhaust generator now accepts per-cylinder strengths and optional firing intervals, preventing undefined V10 pulse strengths while retaining existing voices' default rendering.
