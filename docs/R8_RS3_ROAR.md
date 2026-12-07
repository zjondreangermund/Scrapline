# Live R8 roar and Android voice update

The R8 now uses an original RS3-inspired performance exhaust profile, replacing its active recording bank. The RS3 preset is unchanged. The R8 has ten-cylinder firing, a lower exhaust body, stronger load bark, its own bank balance and no turbo whistle. This is game sound design, not a verified factory R8 recording. The previous recording files and their attribution remain archived.

AudioWorklet and the WebView compatibility renderer run the same EngineSoundPreview R8 voice, including limiter and shift envelopes. The compatibility path generates audio directly and does not download or repitch the previous R8 loops. Ignition and online opponent audio use the same selected vehicle profile. Disposal stops the compatibility processor when cars or engines change. Engine swaps retain the donor's sound.

Validation: three sample rates, idle through redline, startup, limiter, distinct RS3/R8 output, unchanged RS3 configuration, worklet rejection and compatibility PCM equivalence, shift/stop/disposal, real Chromium audio output in both modes, and the complete web regression suite. Native APK details and device-test limits are in android/README.md.
