# Private engine swaps and named parts

The protected `/track-test/<capability>/garage/` route has twelve engine choices across thirty eligible recipient vehicles. Public workshop code, public racing balance, save keys and public engine selection are unchanged. The protected world imports the same private powertrain modules; its server validates private build IDs before echoing them to peers. Public friend races continue rejecting development-only swaps.

The catalogue includes the original VW 2.0T, VR6, K20 and 2JZ, plus BMW S54/S65, Nissan RB26/VR38, Honda F20C, Audi turbo-five, Mazda rotary and Chevrolet pushrod V8 conversions. Recipient lists describe custom development conversions, not certified real-world fitments. Driven axles are retained. The legacy Golf 2JZ conversion remains supported.

All 43 public vehicle IDs have estimated running and original-engine masses. Installed swap mass replaces the original engine mass and adds 20 kg of conversion hardware. Installed part deltas also affect running mass. These are explicit simulation estimates, not manufacturer weights. The private integrator scales drive acceleration by mass while retaining actual recipient gearing and selected gearbox behavior. Existing donor game voices are reused; no newly licensed or verified engine recordings are claimed.

The sixteen engine-part categories each have three named options and distinct descriptions (48 total). Legacy `stock`, `sport`, `race` IDs remain stable. Intake/exhaust/cams affect the delivery curve; ECU maps affect output and heat; cooling affects temperature rather than horsepower; flywheel/clutch affect rev response and shifts; forged/support components affect wear. Legacy rebuild packages remain alternatives to constituent internal upgrades. Engine-specific wear histories stay separate.

Physical replacement is supported on the original Golf and three additional authored bays: Supra, E92 and F82. Only exact named engine meshes are extracted. Stock assemblies are retained for restoration; no duplicate replacement is stacked on top. New procedural engines are representative reference geometry, not OEM CAD. Other eligible cars support performance and dyno conversions while retaining their original visible engine geometry; the UI states that their physical bay preparation remains pending.

Validation:

- `npm run test:private-powertrain`: catalogue, bounded inputs, masses, distinct descriptions, private-route access, public isolation, separate service histories, two real multiplayer clients.
- `CRANK_BROWSER_TOOLS=<browser-tools>/package.json npm run test:private-powertrain:browser`: phone-sized UI, save/reload, acceleration/mass, cooling and wear comparisons, three real authored bays, private world build parity, no public writes.
- `npm test`: existing repository regression suite, with private catalogue/network tests included.

Runtime changes are entirely in the protected garage/world path and PrivateWorldRoom. Public accounts and public saved tunes are not migrated or reset.
