# Private Motorsport World motorcycles

Release targets: the existing protected world on Railway `scrapline-web` (`main`), and the isolated `crank-motorshow-dev` (`world-motorcycle-motorshow`). Motorcycle selection remains restricted to the private world; public racing and garage vehicle catalogues exclude bikes. PR #135 originally deployed only to the isolated service, so the existing private world link still lacked all six binary assets until this promotion.

All six supplied GLBs are served at their existing catalogue filenames under the private `/track-test/<invite>/motorcycles/` path. The checked-in `.glb.gz` files are transparently served as `model/gltf-binary` with gzip content encoding. Together they download in about 32 MB instead of about 130 MB. Draco preserves topology with 16-bit position, 12-bit normal and 14-bit UV quantization. Yamaha textures are capped at 512 px; the other models at 1024 px. Creator credits, licences and original/hosted hashes are in `motorcycles/provenance.json`. Visual checks were made in headless Chromium, not a physical phone.

The supplied `racer_bikecar` asset is unchanged. Its original legacy material is adapted at load time for the current Three renderer. Per-bike seat, hand and foot contacts use the actual skeleton with two-bone limb IK. Hands follow steering; rider arms and torso adjust at full lock. The Yamaha stands are removed and both tyres grounded. Actual uploaded tyre/rim geometry rotates, including all four Banshee wheels; the Banshee stays upright while the motorcycles lean into turns. Light positions are calibrated separately from cars. Online peers use the same loader, contact calibration and steering/lean functions, and dispose their resources when leaving.

## Audio limitation

| Model | Installed world audio |
| --- | --- |
| Suzuki Hayabusa | Real CC0 Hayabusa startup and engine-loop excerpts; exact year/exhaust unverified |
| Yamaha YZF-R6 2015 | Real CC0 Yamaha R6 startup and engine-loop excerpts; exact year/exhaust unverified |
| Yamaha YZF-R6 Race | Same real R6 family recording; race exhaust unverified |
| Suzuki GSX-R750 | Generated inline-four preview; verified recording still required |
| Yamaha YZF-R1 Race | Generated inline-four preview; verified recording and crank layout still required |
| Yamaha Banshee 350 | Generated two-stroke twin preview with two firing pulses per revolution; **not an authentic Banshee recording** |

These previews are labelled in the private world. Authentic audio for all six is not complete. Source licences and transformations for installed excerpts are recorded in `motorcycles/world-audio-provenance.json`. No existing car audio sources or controllers are modified.

## Validation

- `npm run test:world-bikes`: six valid GLBs, protected hosted assets, local Draco decoder, audio assets, private allowlist and public race exclusion.
- `npm run test:motorshow`: all uploaded models Draco-decode, hashes match, one catalogue includes existing cars, WebGL failure fallback.
- `npm run test:world-bikes:browser`: actual hosted Draco GLBs and supplied rider, two/four rotating wheels, full-lock hand/foot contact error under 12 mm, lean direction, then two independent online clients rendering each other's bike and rider. Uses optional `playwright-core` and `@sparticuz/chromium`; set `CRANK_BROWSER_TOOLS` to an absolute package.json outside the game dependency tree if installed separately. No browser tools ship in the production image.
- Existing private-access, garage onboarding, original car audio baseline, shared asset audit and build checks also pass.

Only the private development world exposes motorcycles. No model import, IndexedDB asset or device-only file is required. Existing showroom, landscaping, cars, DJ/radio, networking and world controls are retained. The full historical suite has a pre-existing `single_voice_performance` assertion expecting renderScale 2 while the current baseline caps it at 1.35; this release does not change that unrelated rendering policy.

To repeat the complete browser check against a deployed server, set `CRANK_WORLD_URL` to the full private `world.html` URL and `BIKE_TEST_ALL_WORLD=1`. The test intercepts an inspection fixture only in its own browser; all game modules, six motorcycle models, rider, decoder, audio and online connections use the target server. No invite is committed.
