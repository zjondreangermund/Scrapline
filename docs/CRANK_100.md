# CRANK Alpha 1.00

The owner-supplied BMW, purple sports car and blue Bugatti graffiti are now shared game assets (`mural-1.jpg` through `mural-3.jpg`). Previously only device-imported copies existed, so clean clients displayed temporary procedural artwork. Published murals now take priority over stale local imports. Meet walls refresh if the shared images finish loading after entry, and remove their garage listeners on close.

The Android app panel now offers a direct signed APK download instead of an Add to Home Screen flow. The APK opens the current online game in fullscreen landscape with local save storage and file import support. Game deployments appear on the next cold launch; native APK updates still require Android approval. See `android/README.md` for build instructions, storage limitations and validation.
