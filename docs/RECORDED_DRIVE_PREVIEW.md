# Recorded Golf and M4 driving comparison

The user accepted the real recording character and asked to proceed with a playable Golf/M4 comparison before extending the approach to the other cars. `/recorded-drive.html` is that comparison. Race vehicle profiles and the other six cars retain their existing configurations; the comparison creates isolated audio-profile overrides.

## Source preservation

The uploaded Golf MP3 is byte-identical to the repository source. The uploaded M4 MP3 is byte-identical to the first 2,646,016 bytes of the complete Freesound public preview, but that earlier transfer was truncated before the final revs. The complete 4,740,576-byte file has been recovered from the same exact source URL and fully decoded to 203.818 seconds. The original uploads have not been modified. The source comparison page now serves the complete M4 recording. Source URLs, authors and CC0 licensing remain in REAL_RECORDING_CANDIDATES.md and visible on the comparison page.

`tools/prepare_recorded_preview.py` builds four Golf and seven M4 ranges from these sources. Processing consists of trimming, wind/DC and upper-band filtering, selecting a similar waveform phase for the seam, a 12 ms seam overlap, and constant per-clip gain. Golf retains its approved PCM unchanged. M4 receives the separate drift/pitch processing described below; neither engine uses an oscillator replacement. Source offsets, hashes, gain, seam correlation and exact output lengths are recorded in `game/assets/audio/recorded-preview/provenance.json`.

The references are field/startup/rev recordings, not measured onboard RPM sweeps. RPM calibration is approximate and requires listening review. Golf generation is unverified; M4 generation is not independently established. No exact OEM match is claimed.

## Playback

`RecordedEngine` plays the real PCM on the audio thread. It selects the closest recorded range with hysteresis, tracks RPM continuously, and allows at most a brief 25 ms crossfade at a range change. A held RPM settles to one bank. There is no sustained two-recording blend, delay/reverb or new synthesized engine voice. Throttle controls level and outlet filtering; existing shift-envelope timing controls the pitch dip and torque cut. Lift-off eases the revs and softens the recording. Sample rate follows the decoded buffer rather than assuming device output rate. A 32-tap, phase-interpolated windowed-sinc sampler band-limits the source before high-rate playback, suppressing aliases at high revs. Source preparation preserves frequencies through 10 kHz. A 65 Hz high-pass, small 280 Hz cut and 2.5 dB presence shelf reduce rumble and mud; the outlet filter opens from 5 kHz with load. Playback supports the estimated RPM range up to 4x. These changes are confined to recorded playback.

Recorded test 2 includes a latched FULL REVS button and faster throttle rise. Both held throttle and FULL REVS reach the profile limit: Golf 6,500 RPM and M4 7,600 RPM. Stop and page hiding reset the target to idle.

The preview uses the same RaceAudio controller as the race. It requires AudioWorklet and reports an unavailable preview rather than silently substituting the rejected drone-like synthesis. Stale async loads obey the existing generation lease; switching cars disposes the old processor. The prior sound-check page remains available, and the original recording page links directly to this playable comparison.

## Validation and limits

`npm test` runs 23 suites. The new test parses the actual eleven WAVs, renders both sets through rev ramps/gear-RPM drops and stop, checks finite bounded output, verifies held-RPM single-bank operation and top-RPM playback range, executes the actual worklet processor on variable block sizes, and covers real-recording node wiring, module reuse, car-switch disposal, shift/stop and A → B → A load cancellation. It asserts that the M4 reference is complete and checks high-rate alias suppression and the tone filter response. Preview engine render peaks are 0.313 Golf and 0.329 M4 at the current game level; these are signal checks, not listening scores.

Existing physics, materials, fleet and other audio tests remain. Final phone sound/touch response and the subjective naturalness of range changes remain to be reviewed. The recorded test is not a claim that the full eight-car audio goal is complete. No purchases or newly unlicensed recordings are included.

## Recorded test 3: gear sweep

The comparison now uses a linear, gear-dependent RPM climb rather than snapping back toward the target with the same exponential rate in every gear. RPM drops use the game's adjacent gear-top ratios, relative to idle. Higher gears take progressively longer to climb under load, and the target climb pauses through the shift cut. M4 uses its six game gears; Golf uses the game's default five. These are game calibrations, not measured OEM ratios or a full road simulation. The engine recording remains continuous and the same engine can sound similar at the same RPM/load across gears. Top gear no longer wraps to first; RESET TO 1ST resets the comparison explicitly. FULL THROTTLE latches the pedal while manual shifts change the sweep. Race physics and the other comparison retain their current behavior.

## Recorded test 4: Golf gear click and M4 rebuild

Golf's four engine WAVs and runtime engine tone are unchanged. Its comparison profile opts into a 65 ms, dry deterministic gear-detent double click, timed at 60% of the shift cut. This is a modeled mechanical sound, not a claimed OEM recording. One-shot click voices are capped at one, suppressed while muted/backgrounded, and stopped on reset, stop or profile changes. Engine pitch does not affect the click. Other profiles do not opt in.

The M4 load clips previously looped sections of falling revs and required up to 3.2x playback. The M4-only preparation script now derives load banks from 184.20–184.62 seconds of the same CC0 source. Local periodicity estimates fit a smooth firing-frequency trajectory (approximately 129 down to 103 Hz). Phase remapping removes that recorded fall around an estimated 2,400 RPM reference. Offline Rubber Band pitch shifts preserve the spectral envelope when building 1,600/2,400/3,400/4,600/6,000/7,600 RPM banks. Settled interiors are trimmed with matched seams and constant gain. The original idle clip is retained. This is pitch-processed recorded audio, not new measured RPM recordings; calibration and the listening result still need user review. Source hashes and transformations are in provenance.json.
