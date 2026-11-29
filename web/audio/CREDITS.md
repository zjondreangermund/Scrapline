# Engine recording

`golf-gti-loop.wav` is an edited loop from **VW Golf GTI Pull Away (Zoom H2n M&S).wav** by **EverydaySounds**, published 30 March 2015.

- Source: https://freesound.org/people/EverydaySounds/sounds/268623/
- Public preview: https://cdn.freesound.org/previews/268/268623_2273054-hq.mp3
- License: CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/
- Changes: extract 3.4–4.0 seconds, mono 22.05 kHz, high/low-pass filtering, 25 ms loop-boundary crossfade and peak normalization. Playback pitch follows RPM with gear-change volume interruption.

The source identifies a VW Golf GTI, **not a verified Mk1**. The loop is a provisional real Golf recording, not an authenticated Mk1 engine sample set. The 3000 RPM playback reference is tuned by the game and is not calibrated telemetry from the recording. Replace the profile audio URL with licensed, RPM-labelled Mk1 recordings when available.

## v0.8 default

The short pass-by loop produced an unwanted hollow repeating sound. It is retained as an optional licensed source but is no longer the default. The Golf now uses original dry inline-four synthesis (`web/engineWave.js`), with no reverb or pass-by ambience. This is not an authentic Mk1 recording.
