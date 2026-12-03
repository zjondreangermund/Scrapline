# CRANK Android app

`web/downloads/crank.apk` is the signed, installable Android release (package `com.prism.crank`, version 1.0.1, min Android 8 / API 26, target API 35). It loads the same HTTPS production game and multiplayer server as the website in an accelerated Android WebView, with the CRANK graffiti/Golf icon, fullscreen landscape, file imports and shared online garage saves.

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
