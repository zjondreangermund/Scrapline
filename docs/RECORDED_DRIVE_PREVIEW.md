# Recorded Golf and M4 driving comparison

The user accepted the real recording character and asked to proceed with a playable Golf/M4 comparison before extending the approach to the other cars. `/recorded-drive.html` is that comparison. Race vehicle profiles and the other six cars retain their existing configurations; the comparison creates isolated audio-profile overrides.

## Source preservation

The uploaded Golf MP3 is byte-identical to the repository source. The uploaded M4 MP3 is byte-identical to the first 2,646,016 bytes of the complete Freesound public preview, but that earlier transfer was truncated before the final revs. The complete 4,740,576-byte file has been recovered from the same exact source URL and fully decoded to 203.818 seconds. The original uploads have not been modified. The source comparison page now serves the complete M4 recording. Source URLs, authors and CC0 licensing remain in REAL_RECORDING_CANDIDATES.md and visible on the comparison page.

`tools/prepare_recorded_preview.py` builds four Golf and three M4 ranges from these sources. Processing consists of trimming, wind/DC and upper-band filtering, selecting a similar waveform phase for the seam, a 12 ms seam overlap, and constant per-clip gain. There is no harmonic averaging, oscillator replacement, spectral resynthesis or time-varying pitch correction. Source offsets, hashes, gain, seam correlation and exact output lengths are recorded in `game/assets/audio/recorded-preview/provenance.json`.

The references are field/startup/rev recordings, not measured onboard RPM sweeps. RPM calibration is approximate and requires listening review. Golf generation is unverified; M4 generation is not independently established. No exact OEM match is claimed.

## Playback

`RecordedEngine` plays the real PCM on the audio thread. It selects the closest recorded range with hysteresis, tracks RPM continuously, and allows at most a brief 25 ms crossfade at a range change. A held RPM settles to one bank. There is no sustained two-recording blend, delay/reverb or new synthesized engine voice. Throttle controls level and outlet filtering; existing shift-envelope timing controls the pitch dip and torque cut. Lift-off eases the revs and softens the recording. Sample rate follows the decoded buffer rather than assuming device output rate. PCM interpolation supports the source's estimated RPM range up to 4x playback, with upper-band source filtering to limit aliased high-frequency noise.

The preview uses the same RaceAudio controller as the race. It requires AudioWorklet and reports an unavailable preview rather than silently substituting the rejected drone-like synthesis. Stale async loads obey the existing generation lease; switching cars disposes the old processor. The prior sound-check page remains available, and the original recording page links directly to this playable comparison.

## Validation and limits

`npm test` runs 21 suites. The new test parses the actual seven WAVs, renders both sets through rev ramps/gear-RPM drops and stop, checks finite bounded output, verifies held-RPM single-bank operation and top-RPM playback range, executes the actual worklet processor on variable block sizes, and covers real-recording node wiring, module reuse, car-switch disposal, shift/stop and A → B → A load cancellation. It asserts that the M4 reference is complete. Preview engine render peaks are 0.314 Golf and 0.290 M4 at the current game level; these are signal checks, not listening scores.

Existing physics, materials, fleet and other audio tests remain. Final phone sound/touch response and the subjective naturalness of range changes remain to be reviewed. The recorded test is not a claim that the full eight-car audio goal is complete. No purchases or newly unlicensed recordings are included.
