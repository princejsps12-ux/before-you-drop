# Browser extension

Pauses the Drop button on the demo portal and first shows what the drop could cost. Manifest V3, for Chrome and Edge. Tested in Chrome 159 and Edge 158 on a Mac.

## Install it for the live demo

1. Download `before-you-drop-extension.zip` from the [latest release](https://github.com/princejsps12-ux/before-you-drop/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder.
4. Open the [live demo](https://before-you-drop.vercel.app), pick a student and click **Drop**. The page says "The browser extension is on."

You do not need the extension to try the project. The portal has a "Try without installing" switch that runs the same code.

## Build it yourself

- `npm run build` makes `apps/extension/dist`, which runs only on `http://localhost:3000`.
- `npm run release -w @before-you-drop/extension` makes the zip above, which runs only on the live demo.

## What it can and cannot do

- **One site.** It can read and change only the demo portal. The manifest asks for nothing else.
- **No data leaves the page.** It makes no network calls and stores nothing.
- **It never blocks the student.** "Drop anyway" repeats the original click. If the panel fails, the click goes through.

The panel and the guard are in [`packages/panel`](../../packages/panel). This folder only holds the manifest, the build and three icons.
