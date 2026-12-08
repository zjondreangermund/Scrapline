# Private factory restoration audit

Target: every car starts in its verified factory trim; existing aftermarket parts must remain optional catalogue entries. Full factory verification: **0/43**. E36 standard exterior is merged in PR #148 and Railway deployment 82ea5eb5-f9e7-4dc5-a27b-7b5b5cafd59c succeeded; live visual confirmation and remaining details are outstanding. E92 and five additional BMWs have selectable private factory-reference wheel fit trials awaiting CI and live inspection; original remains the default except the already deployed E36. No public gameplay or save changes are authorized.

## Manufacturer queue (43 cars)

| Manufacturer | Vehicles | Fully verified |
| --- | ---: | ---: |
| BMW | 7 | 0 |
| Volkswagen | 8 | 0 |
| Toyota | 4 | 0 |
| Nissan | 3 | 0 |
| Porsche | 2 | 0 |
| Mazda | 1 | 0 |
| Ford | 3 | 0 |
| Chevrolet | 1 | 0 |
| Honda | 7 | 0 |
| Audi | 5 | 0 |
| Mercedes-Benz | 2 | 0 |
| Total | 43 | 0 |

## Vehicle and component checklist

Legend: P = pending inspection or conversion; R = replacement built, visual verification pending; Ref = reference research started, no geometry change. Body includes bumpers, sills, panels and spoiler; lights includes front and rear. No vehicle is complete until all components and runtime checks pass.

| Manufacturer | Vehicle | Stage | Modified source | Body | Lights | Wheels | Trim | Suspension | Interior | Runtime verification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BMW | BMW M3 E92 | Matching subpanel finish and corrected staggered wheel trial | Yes | R (finish only) | Ref | Prototype | Ref | Ref | Ref | R (garage) |
| BMW | BMW E39 | Wheel trial authored; body conversion pending | Not yet verified | P | P | Prototype | P | P | P | P |
| BMW | BMW M4 F82 | Wheel trial authored; body conversion pending | Not yet verified | P | P | Prototype | P | P | P | P |
| BMW | BMW E36 | Exterior merged, review pending | Yes | R (bumpers/sills/wing) | R (front only) | R | P | R (stance only) | P | P (live) |
| BMW | BMW M3 E30 | Wheel trial authored; body conversion pending | Not yet verified | P | P | Prototype | P | P | P | P |
| BMW | BMW M3 GTR E46 | Wheel trial authored; body conversion pending | Yes | P | P | Prototype | P | P | P | P |
| BMW | 2011 BMW Z4 sDrive35is | Wheel trial authored; body conversion pending | Not yet verified | P | P | Prototype | P | P | P | P |
| Volkswagen | Golf Mk1 | Factory conversion pending | Yes | P | P | P | P | P | P | P |
| Volkswagen | Volkswagen Golf GTI Mk7 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Volkswagen | 2025 Volkswagen Golf R | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Volkswagen | 1992 Volkswagen Golf GTI Mk2 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Volkswagen | 2016 Volkswagen Golf GTI Clubsport Mk7 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Volkswagen | 1976 Volkswagen Golf GTI Mk1 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Volkswagen | 2002 Volkswagen Golf R32 Mk4 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Volkswagen | Volkswagen Golf 5 Gti | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Toyota | Toyota Supra Mk4 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Toyota | Toyota AE86 Sprinter Trueno | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Toyota | 2022 Toyota Hilux | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Toyota | 2001 Toyota Corolla RunX | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Nissan | Nissan Skyline GT-R R33 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Nissan | Nissan GT-R R35 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Nissan | Nissan Fairlady 300ZX Z32 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Porsche | Porsche 911 GT3 RS | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Porsche | Porsche 911 930 Turbo | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Mazda | Mazda RX-7 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Ford | Ford F-150 Raptor | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Ford | 2006 Ford Focus ST | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Ford | 2014 Ford Fiesta ST | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Chevrolet | 1967 Chevrolet Camaro SS Drag Car | Factory conversion pending | Yes | P | P | P | P | P | P | P |
| Honda | 2001 Honda Integra Type-R (DC5) | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Honda | 2000 Honda Civic Type R EK9 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Honda | 1999 Honda Civic Si | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Honda | Honda Civic Type R -98 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Honda | Honda Integra Type-R DB8 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Honda | 2018 Honda S2000 Pandem Widebody Kit | Factory conversion pending | Yes | P | P | P | P | P | P | P |
| Honda | 2018 Honda Civic Type R | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Audi | 2008 Audi RS4 | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Audi | 2011 Audi R8 GT | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Audi | 2022 ABT Audi RS7-R | Factory conversion pending | Yes | P | P | P | P | P | P | P |
| Audi | 2018 Audi RS3 Sportback | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Audi | 2010 Audi TT RS | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Mercedes-Benz | Mercedes-Benz G63 AMG | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |
| Mercedes-Benz | 2018 Mercedes-Benz A45 AMG | Factory conversion pending | Not yet verified | P | P | P | P | P | P | P |

## BMW batch: next model — M3 E92

Proposed baseline: standard 2007 launch-spec production M3 coupe, not a lowered aftermarket or competition build. Inspect the imported asset before changing geometry; confirm lamp/body model year and preserve the source as an optional modification.

- BMW lists 18-inch double-spoke wheels as standard. Use 260M or 219M after matching the trim reference; proposed baseline 260M. Front 8.5J x 18 ET29 with 245/40 ZR18; rear 9.5J x 18 ET23 with 265/40 ZR18. Optional OEM 220M 19-inch wheels remain a separate choice. Fit actual hubs, brakes, tyre contact and arch clearance, not a generic scaled wheel.
- Retain genuine M3 production bumpers, bonnet, mirrors, side vents, carbon roof and quad exhaust; remove only verified aftermarket additions. Inspect lamp lenses, trim, stock stance, cabin seats and dashboard against the reference. Do not assume the source already matches.
- Preserve the stanced source wheel/suspension/body options as reversible catalogue choices. Do not enable a factory selection before geometry is built and reviewed.

Manufacturer references:
- https://www.press.bmwgroup.com/united-kingdom/article/detail/T0019214EN_GB/the-new-bmw-m3-coup%C3%A9
- https://myair-bdr.bmwgroup.com/static/manual/RadReif/RadReif/00/M-GmbH/MJ2008/e92_m3_2008.htm
- https://www.bmw-m.com/en/topics/magazine-article-pool/bmw-m3-e92-e90-and-e93.html

The standalone Style 260M prototype in `web/track-test/customs/e92Style260M.js` uses a ten-pair cast spoke layout, five recessed lug positions and distinct front/rear wheel and tyre dimensions. Factory rim and tyre geometry is authored from the BMW reference; hub placement, offset application on the actual vehicle, suspension stance, clearance, cap artwork, reversible source swaps and visual inspection remain pending. The private garage and private world now offer an E92-only wheel fit preview, preserving the original imported wheels as the default and a reversible choice. Public runtime is unchanged. Geometry assertions are part of `tests/private_factory_selection.mjs`. Do not make it the factory default until arches, brake alignment, stance and visual appearance are verified.

## All seven BMWs: asset-based fitment batch

A non-runtime audit in `tests/bmw_factory_asset_audit.mjs` loads the actual seven catalogued GLBs, measures the source body and wheel rig, inventories candidate body/light/trim/interior/suspension meshes and logs fitment evidence. It also temporarily mounts the E92 wheel prototype in the test scene to report candidate envelopes. It does not change assets, player settings, the private runtime or public gameplay. Candidate names and bounds are not evidence of OEM authenticity or clearance. Await CI output and visual review before using these measurements for replacements.

| Model | Factory target (proposed unless already approved) | Specific restoration requirement |
| --- | --- | --- |
| E36 | Approved plain standard coupe | Inspect deployed front/rear views, retained rear lamps, cabin, trim and suspension; do not substitute M3 parts. |
| E92 | 2007 M3 coupe, Style 260M | Fit staggered wheel prototype to measured hubs and brakes; restore ride height and retain stanced wheel package. |
| E30 | Early production M3 road car, not DTM or Sport Evolution | Keep correct box flares and factory wing; compare basketweave alloys, bumpers, lamps, seats and cabin against production reference. |
| E46 | M3 GTR Strassenversion, as catalog names GTR | Keep genuine homologation body and wing, not ordinary M3 or aftermarket AC Schnitzer parts; model-specific trim and wheel measurements required. |
| E39 | Production 5 Series sedan, exact trim and facelift year not identified | Match source lamp/grille/body clues before choosing OEM bumper and wheel design; do not silently turn it into an M5. |
| M4 F82 | 2014 production non-Competition M4 | 513M 18-inch wheels, 9J/255-40 front and 10J/275-40 rear; preserve genuine M aerodynamic and carbon-roof elements. |
| Z4 | 2011 sDrive35is | Standard model-specific M Sport body, five-spoke 18-inch staggered wheels, sports seats, steering wheel and hardtop detail; do not substitute later facelift trim. |

References for the remaining BMWs:
- E30: https://www.bmw-m.com/en/topics/magazine-article-pool/bmw-m3-e30-portraet.html
- E46 GTR: https://www.bmw-m.com/en/topics/magazine-article-pool/bmw-m3-gtr-strassenversion.html
- E39: https://www.bmwgroup-classic.com/en/models/bmw-classics/product-description-page.ad-523-1.bmw-5-series-sedan-e39.html
- M4: https://www.press.bmwgroup.com/south-africa/article/attachment/T0187882EN/275204
- Z4: https://www.press.bmwgroup.com/usa/article/detail/T0076414EN_US/bmw%E2%80%99s-roadster-gets-higher-performance-model-for-2011

### Confirmed asset measurements (PR #150 smoke run 47753510210)

All seven GLBs loaded successfully and each had four rigged wheels. Dimensions are measured source geometry, not manufacturer values.

| BMW | Source envelope W × H × L (m) | Wheel radius (m) | Source findings |
| --- | --- | --- | --- |
| E36 | 1.795 × 1.228 × 4.230 | 0.2874 | Original import cambered; deployed replacement work is separate. |
| E92 | 2.008 × 1.336 × 4.617 | 0.3324 | Approximately 5.7° camber, source tyres about 0.336 m overall assembly width; front hubs at z=1.334, rear at z=-1.427. |
| E39 | 1.999 × 1.432 × 4.770 | 0.3346 | Straight wheel axes; exact trim remains unknown. |
| M4 | 2.034 × 1.425 × 4.703 | 0.3606 | Source tyre size and toe need review. |
| E30 | 1.744 × 1.351 × 4.362 | 0.3116 | Source body merged into paint mesh; Brembo-labelled caliper; interior candidate names absent, inspect cabin. |
| E46 | 2.032 × 1.348 × 4.663 | 0.3204 | AC Schnitzer and Akrapovic materials confirmed; retain as modification options. |
| Z4 | 1.926 × 1.290 × 4.239 | 0.3161 | Straight wheel axes; inspect interior and factory trim. |

E92 candidate tyre envelopes were calculated on all four source hubs. The new test adds reversible visibility and spin checks on the actual model, preserving source brake meshes and all original wheel settings; it is not runtime integration and does not establish arch clearance. Latest main's E36 surface cleanup and moulding options are preserved. See the [latest private workshop notes](PRIVATE_WORLD_CUSTOMS.md).

## Release gates for every car

1. Confirm exact year, body and factory trim against manufacturer imagery; document ambiguous trims rather than guessing.
2. Measure the original asset's mesh joins and wheel hubs. Fit realistic 3D geometry with correct materials, lighting and panel gaps; avoid generic blocks or overlapping shells.
3. Capture front, rear, side, three-quarter, cabin and underside/stance views; compare to reference. Inspect lights on/off and wheel clearance during steering/suspension travel.
4. Verify each aftermarket part remains independently selectable and reset restores the verified factory part. Test repeated swaps, paint, livery and explosion with no geometry leaks.
5. Test private save/reload, private two-client synchronization, correct sounds, driving, race behavior, mobile rendering/draw calls and public-route/cookie/save isolation.
6. Require passing CI, successful Railway deployment and live private visual review. Record evidence and commit for each completed component. No public release until owner approval.

E36 outstanding: inspect the deployed live build, rear light clusters, body/trim, cabin and suspension details; compare against the standard coupe reference. E36 remaining imported items are not certified OEM. Keep the public gameplay and saves unchanged throughout.


E36 bumper surface and arch-return improvements from PR #154 are deployed and retained unchanged. Visual inspection remains required.

### Private wheel trial batch

New model-specific curved 3D wheels and tyres for the E30 (Style 5, 15 inch), E46 GTR road version (19 inch paired-spoke, offset unverified), E39 (Style 33 16 inch as a candidate for 525i trim only), M4 F82 (513M 18 inch) and Z4 sDrive35is (Style 295 18 inch, not 325M). Geometry uses separate barrel, curved cast face, cap and tyre, with model-specific cross-spoke, radial, V or star patterns. The original import is reversible; tests exercise actual GLBs, dimensions, finite geometry, wheel swaps and private selection isolation. Bumper, arch clearance, brake mounting, source offset and interior inspection remain outstanding. E39 trim remains unresolved. Do not call these full factory restorations.

References: https://myair-bdr.bmwgroup.com/static/manual/RadReif/RadReif/00/mj2003/e39lim_2003.htm ; https://www.bmw-m.com/en/topics/magazine-article-pool/bmw-m3-gtr-strassenversion.html ; https://e30empire.com/guides/bmw-e30-wheel-reference ; https://bimmertips.com/oem-bmw-f82-m4-wheel-style-specs/ ; https://www.press.bmwgroup.com/usa/article/detail/T0076414EN_US/bmw%E2%80%99s-roadster-gets-higher-performance-model-for-2011 ; https://bimmerref.com/en/wheels/295 .

### Integrated private BMW batch

The previously passing wheel trials (#156) and the modified E36 bumpers (#158) have been reconciled with main after the public R8 audio deployment (#159). Only private geometry and selection code is included; public audio and player saves are left alone. The audit records real BodyPaint vertex sections around each wheel centre and verifies that repeated wheel swaps do not move or replace connected painted panels. The measurements are static hints for fitted replacements, not evidence of full tyre clearance or final visual quality. E36 Aero and Deep Sport retain the measured front and rear mounting profiles with a clearance correction for the lower front return. Factory reset is retained. No other BMW body is declared restored; the 43-car completion count remains zero fully verified.

## Continuation on current main — 8 December 2026

Recovered the unmerged #160 private integration onto the current tune-export/voice/audio release, without reverting those public fixes. Garage screenshots were inspected for all seven BMWs (front, side and rear); private wheel selection, restoration and save/reload passed for each. This establishes a testable private batch, not a factory-complete fleet.

- E36: retain the plain standard coupe restoration and fitted Aero/Deep Sport alternatives. Rear arch mounting and front return profiles remain shared with the factory join, rather than stacking an extra shell. Cabin and remaining detail certification is outstanding.
- E30: replace only the two curved rear lens islands and their underlying checker reflectors. The red centre, white inner reversing strip and amber outer indicator follow BMW's rear production-car photograph: https://www.bmw-m.com/content/dam/bmw/marketBMW_M/www_bmw-m_com/topics/magazine-article-pool/2018/bmw-m3-e30/bmw-m3-e30-article-image-01.jpg . Front lamps, fenders, bumper, original attributes and source files remain untouched. Lights offers the imported lenses, red and smoke finishes. The two real curved lamp assemblies separate in exploded view and return exactly. Brakes and cabin remain pending.
- E92: apply the selected body paint consistently to the two authored e92_paint.001 subpanel meshes, including bonnet and rear/side details, without moving any body vertices. The source BodyPaint also has a white/magenta baked vertex-colour mask. Factory finish disables that mask and uses uniform paint; the original attribute buffer stays intact. Body kits → Panel finish restores the imported finish and its colour mask as a reversible option. Replacement subpanel materials disable vertex colours because those meshes have no colour attribute. The visual follow-up still shows red source seams around the screen, bonnet edge and intake: the finish option is not a completed mesh repair. Further panel, stance, interior and lamp inspection remains.
- Corrected front/rear tyre assignment: prepared BMW lamp/bonnet geometry faces +Z. The old ascending-Z rule put rear dimensions at the front of staggered wheel sets. Runtime and real-asset assertions now agree on the axle direction for E92, M4 and Z4. Wheel/brake mounting and dynamic clearance are still separate review items.
- Added CAR TO RESTORE in the private workshop, listing all 43 actual models, so the next car is accessible without leaving customization. This control is only in the protected app override.

Run npm run test:private-customs, npm run test:private-bmw and npm run test:private-bmw:browser. Browser tools are optional as with the existing visual tests; CRANK_BMW_IDS can restrict a follow-up run to changed models. Screenshot/draw-call evidence goes to ignored builds/bmw-factory. Public-route access and public-cookie/save isolation remain mandatory.
