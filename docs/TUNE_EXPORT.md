# Tune file export

In Customize → Engine → Tune, export a selected saved preset or the current locked tune. Export opens a `.crank-tune.json` download and shows a DOWNLOAD TUNE FILE link to retry. Share the downloaded file as a document. Import requires the same car and gearbox; the imported values remain a preview until SAVE & LOCK.

The Android wrapper sends downloads to an external browser, which cannot read the game's `blob:` URLs or garage cookie. Exports now use `/downloads/tunes/<sanitized-name>.crank-tune.json?tune=<encoded-tune>`, returning an HTTPS JSON attachment. Existing APKs can use this without reinstalling.

The route is stateless and cookie independent. Both client and server reconstruct the versioned tune schema, excluding player profiles, recovery codes and unrelated fields. Car, gearbox, numeric ranges, filename and request size are validated. Responses are not cached. Export reads the selected tune and never creates, replaces or migrates a garage or writes active settings. The URL contains only the tune the player explicitly chose to share; it may appear in browser history.

Run `npm run test:tune-export` for HTTP validation and export handler checks. `npm run test:tune-export:browser` uses the existing optional Playwright/Chromium tools (`CRANK_BROWSER_TOOLS` can point to their package.json) to check actual game downloads, the retry link, cookie-free handoff, import previews and unchanged player saves in desktop and APK user agents. This does not replace physical Android testing.
