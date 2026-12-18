# A Mac desktop app (.dmg)

**Status:** browser install (A) is built (2026-12-17). A downloadable .dmg is for later.

## Three ways to put the app on the desktop

| | A. Install from the browser | B. Tauri app (.dmg) | C. Electron app (.dmg) |
|---|---|---|---|
| How people get it | Safari "Add to Dock" (macOS Sonoma+) or Chrome "Install" | Download a .dmg, drag to Applications | Download a .dmg, drag to Applications |
| Size | Nothing to download | Small (roughly 10–20 MB) | Large (roughly 100–200 MB), because it ships its own Chromium |
| Engine | Safari or Chrome | The Mac's own WebKit (same as Safari) | Chromium (same as Chrome) |
| Reminders | Web push (see `push-reminders-plan.md`) | Native notifications from the app itself; it can live in the menu bar and open at login, so no push server is needed | Same as Tauri |
| Apple developer account | No | Yes | Yes |
| Extra work | Smallest: comes with the installable-app work | Medium | Medium |

**Recommendation:** start with **A**, since it's mostly free once the app is installable. If you want a real downloadable Mac app, build **B (Tauri)**: it's small, feels native, and gives reminders without a push server. Choose **C (Electron)** only if the app must behave exactly as it does in Chrome. Everything is currently tested in Chrome, and Tauri uses Safari's engine, so the app should first be checked in Safari.

## What every downloadable Mac app needs

1. **Apple Developer Program:** $99 a year.
   - An individual account shows your name as the developer.
   - An organization account needs a D-U-N-S number.
2. **Developer ID Application certificate:** signs the app.
3. **Notarization:** Apple scans each build. Without it, macOS blocks the app ("Apple could not verify…").
4. **A .dmg:** both Tauri and Electron produce one. It should be built for both Apple Silicon and Intel Macs.
5. **Auto-updates:**
   - Tauri's updater, or electron-updater, checks a release feed such as GitHub Releases.
   - Updates are signed with an update key.
6. **Build pipeline:**
   - A GitHub Actions macOS runner builds, signs and notarizes each release.
   - The certificate and passwords are stored as GitHub secrets, by you.

## Changes the app itself needs

- **Google sign-in:**
  - Today it returns to the web address it was opened from (`window.location.origin`), which a desktop app doesn't have.
  - Desktop sign-in should open the system browser and come back through a link that opens the app (for example `appname://auth`), using Supabase's PKCE flow.
  - Email sign-in works as is.
- **Voice input:**
  - Dictation uses the browser's built-in speech recognition. That doesn't work in Electron and isn't dependable in the Mac's built-in web view.
  - Move dictation to server transcription (we already use `gpt-transcribe` for Sophia's listen-back). This improves the web app too.
- **Microphone permission:** the app has to tell macOS why it needs the mic (for talking with Sophia).
- **Keys inside the app:**
  - Anything in the app bundle can be read by anyone who downloads it.
  - `VITE_ELEVENLABS_API_KEY` must move behind the server first (already on the pre-launch list).
  - Supabase's public key is fine to ship.
- **Links:** links to outside sites should open in the browser, not inside the app window.
- **Mac touches:**
  - An app icon set.
  - Window size and position remembered between launches.
  - A standard menu bar (Edit menu for copy and paste).
  - Optionally a menu bar icon showing today's rhythm.
- **Licences:** the ESV API licence is non-commercial, so a paid desktop app has the same Crossway issue as the web app.

## Decisions (2026-12-17)

1. **Browser install first (A).** It's built: a web app manifest (`public/manifest.webmanifest`), app icons (`public/icons/`), a service worker that caches nothing (`public/sw.js`), and "Get the app" in Settings (`src/lib/app/install.ts`).
2. **Apple developer account:** decide later, when a .dmg is wanted.
3. **Name:** Wholelicity. The identifier and icon will be settled with the .dmg; the browser install already uses the WL mark on deep olive.
4. **Platform:** Mac only.

## Order of work (for B, Tauri)

1. Make the web app installable (shared with the reminders plan).
2. Check the whole app in Safari and fix any WebKit differences.
3. Move voice dictation to the server, and move the ElevenLabs key behind the server.
4. Tauri shell: bundle the built app, external links, window state, microphone permission string, menu.
5. Desktop sign-in with a link back into the app.
6. Native reminders: menu bar, open at login, notifications at their times.
7. Signing, notarization, .dmg and auto-updates in GitHub Actions. This needs your Apple account and certificates.
8. Test an unsigned build on Apple Silicon and Intel, then a signed and notarized one.
