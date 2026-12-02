# Recovered fleet handoff (base Alpha 0.74)

The prior Work session did not push its final vehicle expansion. All nine user-uploaded original GLBs were located and their embedded glTF asset extras inspected. **This is a staging inventory, not an active catalog.** Do not add entries pointing at unavailable binary files or overwrite the existing Raptor until the replacement has been prepared and tested.

| Original filename | Suggested catalog ID | Author | Embedded licence | Raw mesh triangles |
|---|---|---|---|---:|
| mersedes-benz_g63_amg.glb | mercedes-g63 | Black Snow | CC BY 4.0 | 445907 |
| mercedes-benz_g63_amg_brabus_g700__the_rocket.glb | brabus-g700 | Echoo | CC BY-NC-ND 4.0 | 545790 |
| mercedes-benz_a45_amg_2018.glb | mercedes-a45-2018 | Lexyc16 | CC BY-NC 4.0 | 367949 |
| 2011_bmw_z4_sdrive35is.glb | bmw-z4-2011 | OUTPISTON | CC BY-NC-SA 4.0 | 175025 |
| jeep_wrangler_adventure_rubicon__www.vecarz.com.glb | jeep-wrangler | vecarz | CC BY-NC-SA 4.0 | 342331 |
| 2006_ford_focus_st.glb | ford-focus-st-2006 | Ddiaz Design | CC BY-NC-SA 4.0 | 32943 |
| 2014_ford_fiesta_st.glb | ford-fiesta-st-2014 | Ddiaz Design | CC BY-NC-SA 4.0 | 136778 |
| ford_f150_raptor (1).glb | ford-raptor (existing ID) | Outlaw Games | CC BY-NC 4.0 | 479053 |
| racer_bikecar.glb | shared driver asset | Subhash5922j | CC BY 4.0 | 49867 |

The original library upload is not a prepared game asset. Keep all attribution and source metadata; verify permissions for modified distribution and commercial use. In particular, do not distribute modified Brabus geometry under the embedded ND licence without permission. Seven vehicle uploads have NC terms; obtain appropriate permissions or source commercially licensed alternatives before monetizing. Verify vehicle/trademark and sound rights separately.

Integration checklist:
1. Prepare low-draw-call mobile geometry, orient +Z forward, ground tyres, preserve named independent wheels and body parts; verify GLTFLoader material extension support. Preserve source attribution.
2. Measure each steering-wheel center from the actual cabin, not brand or presumed left/right drive. Fit and pose the uploaded rider to steering and pedals; preserve the procedural fallback if loading fails. Exclude racer descendants from paint, tint, wheel rigging and vehicle part mutation.
3. Preserve the Raptor ID, engine audio, gearbox and physics; use a versioned replacement asset path so browser caches cannot return the old model.
4. Set up distinct engine voice profiles: G63/Brabus V8 biturbo, A45 turbo four, Z4 turbo six, Jeep trim-dependent engine, Focus ST turbo five, Fiesta ST turbo four. Confirm trim/year and recording rights; never label synthesized approximations as real recordings.
5. Register new catalog entries only once their prepared binaries exist; run npm test and two-client racing, plus real phone checks. Verify current engine condition and workshop changes remain intact.
