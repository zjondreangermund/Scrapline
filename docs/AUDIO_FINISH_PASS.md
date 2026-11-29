# Recorded engine banks and restrained finishes — Alpha 0.14

## Live inspection

Opened https://scrapline-web-production.up.railway.app/ in the connected Chrome browser on 2026-11-29. Alpha 0.13 loaded, but the browser has WebGL disabled (`GL_VENDOR = Disabled`, `GL_RENDERER = Disabled`) and the page correctly displayed its unsupported-graphics notice. This prevented a live 3D drive/visual/audio audition. No phone FPS or subjective listening result is claimed.

Code inspection found that the three new cars used a single approximately 245 ms recording over their full RPM ranges; the Golf still used synthesis. Prepared assets skipped finish tuning and retained highly polished material values. The garage also used strong environment reflections and a relatively smooth metallic floor.

## Audio changes

- All four cars now use four recorded RPM layers (idle/low/mid/high), blended continuously in logarithmic RPM space. Only adjacent layers contribute. Pitch changes stay closer to each sample's playback reference instead of stretching one tiny loop across idle and redline.
- Throttle controls exhaust/intake brightness as well as volume. Lifting closes the filter and quietens the engine.
- Manual shifts use a 140 ms clutch/torque interruption with RPM dropping from the actual pre-shift RPM to the new gear's RPM. PDK uses a shorter 65 ms interruption. The normal engine load returns smoothly as the next gear engages. There is no fake cracker/backfire or mandatory mechanical chirp.
- Sample loading is deduplicated; old voices/nodes are released on profile changes. A failed range uses the labeled cylinder-specific synthesized fallback. Existing tyre recording/grip events are preserved.
- Banks are 24 kHz mono PCM16, about 0.5 MB for all 16 files combined; only the selected car's four ranges are loaded. `tools/prepare_engine_banks.py` reproduces cropping, band-pass filtering, approximate RPM calibration, overlap seams and level matching. Reference RPMs are tuned estimates, not measured telemetry.

### Recording provenance

| Car | Recording | License | Primary source |
| --- | --- | --- | --- |
| Golf | VW Golf GTI Pull Away (Zoom H2n M&S).wav — EverydaySounds | CC0 | https://freesound.org/people/EverydaySounds/sounds/268623/ |
| Supra | Import car revs on Chassis Dyno with Turbo.wav — editboy23 | CC0 | https://freesound.org/people/editboy23/sounds/496171/ |
| BMW | BMWM3_01.wav — ikbenraar | CC BY 4.0 | https://freesound.org/people/ikbenraar/sounds/415276/ |
| Porsche idle/low/mid | vehicle car porsche 911 revving engine motor boxer — jerry.berumen | CC BY 4.0 | https://freesound.org/people/jerry.berumen/sounds/772802/ |
| Porsche high | Previously shipped Porsche recording — mmplisskin | CC0 | https://freesound.org/people/mmplisskin/sounds/90404/ |

License pages: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ ; CC0 https://creativecommons.org/publicdomain/zero/1.0/ . The source/license pages were checked on 2026-11-29. Credits, source links, modification notices and a BY license link appear in the customization panel. Exact Golf Mk1, E92 and 992 GT3 RS generation matches are unverified and remain labeled as such.

Public preview URLs resolved from source-page HTML:

- Golf: https://cdn.freesound.org/previews/268/268623_2273054-hq.mp3
- Supra: https://cdn.freesound.org/previews/496/496171_1784475-hq.mp3
- BMW: https://cdn.freesound.org/previews/415/415276_754558-hq.mp3
- 911: https://cdn.freesound.org/previews/772/772802_6753194-hq.mp3

An attempted fresh read of mmplisskin's page returned HTTP 403. No alternate request was used to bypass it: the already licensed, previously shipped `game/assets/audio/porsche-engine.wav` supplies the high layer. That clip keeps its existing seamless boundary.

## Finish changes

`web/materialFinish.js` tunes the existing runtime materials without changing geometry, UVs, authored maps, normal maps, colours or opacity:

- Paint: roughness at least 0.34, metalness at most 0.2, clearcoat 0.32 / coat roughness 0.22, environment intensity 0.55.
- Tyres/rubber: roughness 0.94, metalness zero, weak environment response.
- Glass: softer highlights and reduced metallic/environment response; original tint/alpha retained.
- Carbon and interiors: material-specific roughness instead of paint-like gloss.
- Garage: lower environment/rim lighting, more ambient fill and a rough low-metal floor. Roadside building glass is less metallic.

Geometry/textures and car customization remain intact. Existing source GLBs do not need downloading again.

## Verification and limits

All 13 test suites pass. New tests inspect all 16 shipped PCM clips for signal level, non-clipping and seams; check continuous RPM mixing, manual/PDK envelopes and pitch drop; and load all four actual car assets to verify material limits while preserving maps/alpha/colour.

Offline Web Audio race renders use the real RaceAudio class and shipped banks, including staging, launch, gear changes and lift-off. Full-mix peaks: Golf 0.287, Supra 0.284, BMW 0.265, Porsche 0.249 (full scale = 1). Measured shift RMS falls and recovers: Golf 0.062 / 0.020 / 0.059; Supra 0.088 / 0.024 / 0.085; BMW 0.076 / 0.028 / 0.077; Porsche 0.078 / 0.044 / 0.081. These are signal checks, not listening scores. CPU before/after Golf renders inspect the finish change; they are not screenshots from the live WebGL renderer.
