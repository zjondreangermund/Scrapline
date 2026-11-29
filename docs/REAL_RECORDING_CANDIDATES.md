# Real recording candidates — 2026-11-29

The user rejected the Alpha 0.21 synthesized engines as drone-like. Do not call those sounds approved or claim a finished fix. This change adds a native-player comparison page at `/recording-check.html`; it deliberately does not change race playback pending a usable tonal reference or feedback on the source candidates.

Two real recordings have now been acquired from the exact public preview URLs in their authors' pages. Both primary source pages were read on 2026-11-29 and explicitly show CC0. No login or paid purchase was needed for the public MP3 previews. These files are copied byte-for-byte; no resynthesis, loop processing or pitch correction is applied on the comparison page. They contain the original recorded environment, and are not claimed to be isolated onboard steady-RPM banks.

| Local file | Author / title | Source | Download |
| --- | --- | --- | --- |
| game/assets/audio/references/golf-original.mp3 | EverydaySounds / VW Golf GTI Pull Away (Zoom H2n M&S).wav | https://freesound.org/people/EverydaySounds/sounds/268623/ | https://cdn.freesound.org/previews/268/268623_2273054-hq.mp3 |
| game/assets/audio/references/m4-original.mp3 | Andreabarata / AUDIO M4 WAV.wav | https://freesound.org/people/Andreabarata/sounds/335345/ | https://cdn.freesound.org/previews/335/335345_3157579-hq.mp3 |

The source pages identify Golf GTI and BMW M4 respectively. The Golf is not verified as Mk1; the M4 generation is not independently verified. The M4 page describes startup and revving near the end, so its player initially points to 170 seconds. Original WAV download availability is separate from these MP3 previews. CC0: https://creativecommons.org/publicdomain/zero/1.0/ . Credits and limitations appear on the page.

FFprobe decodes both candidates: Golf 53.088 seconds / 1,224,576 bytes; M4 203.818 decoded seconds / 4,740,576 bytes. Signal measurements or browser playback checks do not establish subjective approval. The next sound implementation should preserve the accepted real recording character and avoid claiming authenticity where model generation is unknown.


## M4 source recovery

The first M4 transfer was incomplete at 2,646,016 bytes. Its MP3 header reported the full duration, but a complete decode stopped at 114.31 seconds. The full public preview has now been recovered and validated at 4,740,576 bytes and 203.818 decoded seconds. Its initial bytes exactly match the previously supplied/approved upload. User-uploaded files remain untouched. The actual final revs are now available for the recorded preview. Do not use header duration alone as a completeness check.
