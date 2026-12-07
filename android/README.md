# CRANK Android app

`web/downloads/crank.apk` is the signed, installable Android release (package `com.prism.crank`, version 1.0.3, min Android 8 / API 26, target API 35). It loads the same HTTPS production game and multiplayer server as the website in an accelerated Android WebView, with the CRANK graffiti/Golf icon, fullscreen landscape, file imports and shared online garage saves.

## Updates and saved data

Game JS, styles and murals revalidate against the live server. A cold app launch loads the current website, so normal game deployments do not require a new APK. No reload is forced during a race or on return from Android's file picker. Internet is required. This is an Android shell for the existing Three.js game, not a new offline/native graphics engine.

The APK has a separate sign-in cookie from Chrome/PWA. Open the same online garage using its private recovery code to restore cars, builds and tunes across the website and APK. Compatible signed APK updates keep the app data and sign-in; clearing app data or uninstalling requires the code to reconnect. Authoritative saves remain on the server. Browser notifications are unavailable in Android WebView; connected in-game chat remains available. Background push is not implemented.

Changes to native permissions, package code or launcher icon require a newly signed APK with an increased `versionCode`. Direct APK distribution requires Android installation approval; this release does not silently replace its own APK. Play Store native automatic updates require a separately configured Play distribution.

## Rebuild

Install JDK 17+ and Android SDK `platforms;android-35` and `build-tools;35.0.0`. Run `npm ci && npm run build` to generate the launcher artwork. Set `ANDROID_SDK_ROOT`, `CRANK_KEYSTORE` and `CRANK_KEYSTORE_PASSWORD_FILE`, then run `./android/build.sh`. The script packages, aligns, signs and verifies the APK. Preserve the original release signing key so future versions install over this release; never commit a keystore or its password to this public repo. The private backup is named `CRANK_Android_Signing_Backup.zip`.

## Validation

Release compiled and APK v2/v3 signatures verified with Android SDK tools. `aapt dump badging` confirms package, launch activity and supported Android levels. Web tests verify shared mural precedence, late car-meet texture loading/disposal, APK download UI and native-app UI detection. HTTP tests verify all shared mural files and the downloadable APK response headers. Physical Android performance, WebGL rendering, picker behavior and audio still require device testing.

## Graffiti icon update (1.0.1)

The launcher, install, browser and loading icons now use the original neon graffiti CRANK lettering above the unchanged Golf artwork. Version code 2 is signed by the original release certificate, so it installs over 1.0.0. Existing players need this one native APK update to change the launcher icon; later hosted game updates continue to load automatically.

## Race voice chat update (1.0.2)

Version code 3 adds optional microphone support. Install it over the existing CRANK app; do not uninstall first. The release certificate SHA-256 remains `099527655ab0315514ea641acfe73fcc22923edcee5626e5cf182d6280a85893`, matching 1.0.0/1.0.1. Older apps now display UPDATE FOR VOICE CHAT in the app panel.

Race voice remains OFF until the racer taps the voice toggle. WebView capture requests are restricted to the HTTPS production origin and audio only. Android RECORD_AUDIO permission is requested at that point; camera and other capture resources are denied. A cancelled request, page navigation or backgrounding cannot grant a delayed capture request. Backgrounding dispatches the same microphone-stop event handled by the website. A native permission dialog is allowed to finish the initial opt-in instead of cancelling itself.

The APK loads the live game, including the new RS3-inspired R8 roar. APK v2/v3 signatures, matching release certificate, version/package, optional microphone feature, minimum/target Android levels and compilation against Android 35 were verified. Browser tests cover both R8 audio paths and the native background microphone-stop event. Android permission-dialog behavior and microphone quality still require physical-device testing.

## Microphone routing correction (1.0.3)

Version code 4 adds MODIFY_AUDIO_SETTINGS alongside RECORD_AUDIO. Chromium WebView needs audio-route access to start its communication capture device; omitting this normal permission in 1.0.2 could cause “Could not start audio source” after the microphone was allowed. WebView continues to control its own routing; the app does not force a global communication mode or speaker selection. The release is signed with the same certificate. Versions 1.0.0–1.0.2 now offer an update.

The hosted voice client retries a failed device start once with optional audio processing disabled, never after permission denial or cancellation. This compatibility mode recommends headphones. Startup errors now explain recovery steps. A dropped connection closes the microphone and explicitly asks both racers to turn voice back on after the race reconnects. Physical phone confirmation is still required for hardware routing and voice quality.

An input-lag pause no longer disables race voice when both WebSocket connections remain alive. The actual disconnect and background microphone-stop rules are unchanged.

## Update prompts for existing players

The hosted install module compares the APK user-agent version with the published release in web/androidRelease.js. Older apps show an UPDATE NOW / LATER dialog on launch or when returning to the garage. UPDATE NOW downloads the same signed APK through the normal Android installation flow. It never downloads automatically, interrupts a race, clears garage storage or prompts browsers/iPhones/current/newer APKs. LATER suppresses the reminder for that app session; the menu update action remains available. Publishing a new native version also requires updating ANDROID_RELEASE. Players with an already-loaded older page receive the prompt on their next full game launch/reload.
