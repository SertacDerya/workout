# Workout

A web version of the native iOS Workout app, built to look and behave like an iPhone app: large titles, inset grouped lists, a blurred tab bar, push navigation with swipe-back, sheets, action sheets, haptics, dark mode and a floating rest timer.

Add it to the Home Screen and it opens full-screen like a native app. It works offline and never needs re-signing.

There is no build step. Preact + htm are vendored in `vendor/`, so the app has no runtime dependencies.

## Publish on GitHub Pages

1. Create an empty GitHub repo named `workout`.
2. Push this folder:
   ```sh
   git remote add origin https://github.com/SertacDerya/workout.git
   git push -u origin main
   ```
3. In the repo, open **Settings → Pages**, set **Source: Deploy from a branch**, then **main / (root)**.
4. A minute later it is live at `https://sertacderya.github.io/workout/`.

## Install on the iPhone

Open the URL in **Safari**, tap **Share**, then **Add to Home Screen**. Always launch it from that icon: the Home Screen app keeps its own storage, separate from Safari.

## Move your data over from the native app

1. In the native app, go to **Plan → Data → Export backup (.json)** and choose **Save to Files**.
   If the app has already expired, rebuild it once from Xcode to get this export.
2. In the web app, go to **Plan → Import backup → Choose .json file**.

The first import also carries over your program week. Importing the same file twice is safe because duplicates are skipped. The old web app's export (History → Copy workout data) can be imported too.

Exports from this app use the same `workout-ios-backup` format, so they can also be imported back into the native app.

## Things a web app can't do on iOS

- **No rest alert while the phone is locked.** iOS web apps can't schedule local notifications. Leave **Keep screen on during workout** enabled (Plan → Settings) and the screen stays awake, so the rest timer can beep and buzz in the open app. The timer counts down from a fixed end time, so it stays correct if you leave the app and come back.
- **Data lives on the device.** Deleting the Home Screen icon deletes the data, so use **Export backup** now and then.

## Files

| Path | What it is |
|---|---|
| `index.html`, `manifest.webmanifest`, `sw.js` | App shell, install metadata, offline cache (network-first, so updates arrive on next launch) |
| `css/app.css` | iOS system colours, type ramp, lists, bars, sheets, animations |
| `js/program.js` | The A·B·C program, 10-week cycle, swap library |
| `js/model.js` | Dates, formatting, week info, double-progression suggestions |
| `js/store.js` | State, persistence (localStorage), import/export, rest timer |
| `js/ui.js` | Navigation stacks, pages, controls, sheets, number fields, swipe rows, haptics |
| `js/views/*.js` | Today, live session, History, Progress (charts), Plan |

To change the program, edit `js/program.js`. After changing files, bump `CACHE` in `sw.js` so installed copies drop the old cache.
