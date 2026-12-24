# Browser extension

Pauses the Drop button on the demo portal and shows the real cost first. Manifest V3, for Chrome and Edge.

## Install it

1. Run `npm run build` in the project folder. This creates `apps/extension/dist`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick `apps/extension/dist`.
4. Run `npm start`, open `http://localhost:3000`, pick a student and click **Drop**.

The extension runs on one address only. To use it on the [live demo](https://before-you-drop.vercel.app) instead, build it like this and load `dist` again:

```bash
PORTAL_ORIGIN=https://before-you-drop.vercel.app npm run build -w @before-you-drop/extension
```

You do not need the extension to try the project. The portal has a "Try without installing" switch that runs the same code.

## What it can and cannot do

- **No permissions.** The manifest asks for none.
- **One site.** It only runs on the demo portal.
- **No data leaves the page.** It makes no network calls and stores nothing.
- **It never blocks the student.** "Drop anyway" repeats the original click. If the panel fails, the click goes through.

The panel and the guard are in [`packages/panel`](../../packages/panel). This folder only holds the manifest, the build and three icons.
