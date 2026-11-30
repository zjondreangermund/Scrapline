# Alpha 0.30 — revs and shifts from the supplied reference

The reference videos show the target as engine acceleration, a brief unload and
RPM fall, then an exhaust catch when the next gear engages. This release uses
original synthesis and procedural effects; it does not extract game audio from
the phone recordings. There is no sustained nitrous/NOS effect.

## Production audio

- Preserve the restored `combustionCore.js`, every vehicle's engine preset and
  original engine/recording paths. No extra continuous player engine or loop.
- Process shift timing inside the existing combustion AudioWorklet. The 170 ms
  manual / 75 ms PDK unload, rev fall, engagement and recovery run independently
  of render frames and WebSocket snapshot timing.
- Mix a short, destination-RPM/cylinder-dependent exhaust catch over a quieter
  selector thunk. This replaces the prominent standalone mechanical click.
- Turbo cars receive a short lift-off release, ending within 200 ms. Naturally
  aspirated cars receive none. No looping hiss, echo or frequency wobble.
- Apply the same shift control to the existing quieter shared-context rival
  voice. Preserve mute, page ownership, disposal and one-shot overlap guards.
- Keep recorded comparison previews on their existing controller envelope.

## Higher gears

The pending full-gear fix from PR #32 is included in this release. The former
quadratic drag and early limiter torque taper prevented higher gears from
reaching their perfect bands. Its speed-dependent drag coefficient preserves
low-speed resistance and transitions to 0.00035 at high speed; torque tapers
within the final 100 RPM before the limiter. All eight cars can reach every
shift band in a long-straight simulation without exceeding their speed cap.
Quarter-mile and 800 m times remain distance-based and server authoritative.
Elapsed times change with these gameplay physics adjustments.

## Quick sound check

`/drive-check.html` plays a 20-second staging/launch/gear sequence using the real
RaceAudio controller, vehicle profiles and physics. It requires no WebGL or
recording download. Playback starts from a user gesture; Stop, selection changes
and page hiding cancel playback. The existing `/sound-check.html` is preserved.

## Validation

`tests/drive_shift.mjs` exercises the real worklet with no render updates during
an entire shift; checks cut, RPM fall and torque recovery; checks per-gear effect
variation, finite/faded PCM and the absence of a sustained turbo/NOS layer; and
confirms every supported car can reach every gear's perfect band. The full 31-suite regression run
also checks low-FPS timing equivalence, delayed-network prediction, real SDK
clients, authoritative results, reconnections, replay, steering and cleanup.

Automated checks verify implementation and audio signal behavior. Matching the
reference's subjective character still depends on listening on the user's phone.
