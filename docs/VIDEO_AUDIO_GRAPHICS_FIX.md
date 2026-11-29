# Alpha 0.15 — video review, steadier engine loops and sharp graphics

## Evidence from the supplied recording

The user's 47.37-second MP4 contains an AAC track, but decoding it produces digital silence throughout: peak/RMS negative infinity, no nonzero PCM samples. It cannot establish what the user heard. Extracted race frames show the Porsche racing with functioning gear/instrument updates. The screenshots show stepped edges and a BMW with mismatched white and grey exterior panels. Private phone notifications from the video are not copied into the repository.

The game capped mobile rendering at device pixel ratio 1 and could reduce it to 0.75 after slow frames. On a higher-density phone this enlarged a substantially smaller 3D buffer behind sharp HTML controls. Phone performance can influence the adaptive setting, but the aggressive resolution policy was ours. Building silhouettes are also simple procedural models, independent of phone pixel density.

The BMW GLB has additional materials named `e92_paint.001`. Only `BodyPaint` was being tinted by customization. Doors and bonnet therefore kept their original grey/brown colour while other panels became white.

## Graphics changes

- Auto: garage up to 1.75x, race starts at 1.25x and adapts within 1–1.5x; never below normal CSS resolution. Sharp: native density up to 2x. Smooth: 1x. Setting is saved under CUSTOMIZE > GRAPHICS.
- Render the garage only when camera, model, paint, bonnet, size, context or quality changes. This preserves a sharper still image without continuously spending GPU time on an idle garage. Race rendering remains continuous. Resets timing samples on phase transitions.
- Convert BMW exterior paint aliases into physical `BodyPaintSecondary` materials before finishing/customization. This applies the same paint and finish to bonnet, doors and body while preserving texture/normal/alpha data. Interior paintable materials are excluded.

## Sound changes

The prior bank clips contained captured pitch ramps and source-volume swells. Repeating those ramps can produce warble even when the game RPM is steady. `tools/stabilize_engine_banks.py` now estimates the firing-period clock around each calibrated RPM, time-warps the recorded waveform to a steady clock, reduces pass-by volume swells, aligns the firing harmonic and repairs the loop seam. Runtime voices start together instead of at random offsets, so RPM-range blending does not introduce two detuned engine notes.

All 16 clips were rebuilt. The low BMW range now uses a steadier portion of its existing licensed M3 source. The recordings and licenses are the same as documented in AUDIO_FINISH_PASS.md; no new Sonniss audio is incorporated. Exact car-generation matches and reference RPMs remain unverified/tuned estimates. No subjective assessment of the silent user recording is claimed.

## Validation

All 14 npm test suites pass. Added graphics policy and actual BMW-asset tests. DOM integration with a substituted renderer checks idle render suppression, bonnet/paint/resize redraws, saved quality selection, uniform BMW paint, continuous race rendering and return to a static garage. This does not measure phone FPS.

A constrained firing-period stability comparison over the 16 shipped clips reduced median coefficient of variation from about 0.039 to about 0.008; this is a signal metric, not a listening score. Offline Web Audio race renders using the runtime class remain unclipped. Tests cover PCM seams, material/texture preservation and existing manual/PDK/traction behaviour. The cloud browser's WebGL limitation from the previous inspection still prevents a live phone-equivalent GPU/audio audition.
