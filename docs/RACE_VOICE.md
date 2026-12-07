# Race voice chat

Voice starts OFF for every race. Each human racer taps VOICE OFF and grants microphone access to enable their own microphone and opponent playback. Both racers must opt in. Tap VOICE ON to stop the microphone and opponent playback. This is available in friend/challenge races; solo AI, career and spectators have no voice channel.

Leaving, backgrounding, losing the opponent or a connection drop stops all microphone tracks, queued playback and the voice AudioContext. Returning or reconnecting never reopens a microphone. Permission responses arriving after cancellation are discarded and their tracks stopped.

The existing race WebSocket relays independent 40 ms mono 16 kHz IMA ADPCM packets only to the other opted-in racer in that room. Audio is not recorded, saved, included in race snapshots or sent to spectators. A 324-byte packet at 25 packets/second costs about 8.1 KB/second per active speaker before transport overhead. Silence suppression, a 28 packets/second server limit, 4 KB transport backpressure and bounded playback scheduling prevent unbounded voice queues. There is no additional voice service or credential setup.

Microphone capture uses AudioWorklet, with ScriptProcessor compatibility fallback, echo cancellation, noise suppression and automatic gain control when supported. HTTPS and browser microphone permission are required. Android APK 1.0.3 includes RECORD_AUDIO and MODIFY_AUDIO_SETTINGS support, requested only after the racer taps the voice toggle. The app panel offers an update to users on 1.0.0–1.0.2. Install the signed APK over the existing app to preserve its data. Native pause/stop events release microphone tracks; older APKs must update or use Chrome.

Validation: `npm run test:race-voice` checks codec quality, opt-in/acknowledgement, lifecycle cleanup, real two-player relay while moving, rate limits, room/spectator isolation and reconnect defaults. `npm run test:race-voice:browser` uses Playwright and Chromium (set CRANK_BROWSER_TOOLS to a package.json resolving playwright-core and @sparticuz/chromium) to exercise the real game with synthetic MediaStreams, measure opponent audio, force the compatibility fallback, check portrait/landscape controls, mute, permission denial and automatic reconnect. Physical microphone quality and echo still need two-device testing.

Microphone device-start errors (NotReadableError/AbortError) and unsupported constraints get one bounded retry without echo cancellation, noise suppression, gain control or channel-count preferences. Permission denial is never retried automatically. Compatibility mode recommends headphones. Race reconnect messages explain that voice remains off until both racers opt in again.

Android routing reference: https://chromium.googlesource.com/chromium/src/media/+/master/audio/android/audio_manager_android.cc (GetCommunicationDeviceNames and MakeLowLatencyInputStream). The packaged app must retain MODIFY_AUDIO_SETTINGS as well as RECORD_AUDIO.

Voice availability depends on the two actual race connections, not the race simulation's paused/restoring flags. Input-lag recovery can pause the cars while the opted-in voice channel stays active. Actual disconnects, leaving and backgrounding still release microphones and require a fresh opt-in.
