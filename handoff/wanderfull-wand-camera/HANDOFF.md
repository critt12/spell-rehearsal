# Wanderfull: wand camera test (experimental, add-only)

**Baseline:** a81e2233ed69ac5d28c9bae19222735bbe270836. Independent of the first fix patch, and both apply cleanly together.
**Patch:** `wanderfull-wand-camera-test.patch` adds `dist/wand-test.html`, `dist/wand-test.js` and `dist/wand-tracker.js`. No existing file changes. The game is untouched.
**URL after deploy:** `<site>/wand-test.html`. It needs https, which the deployed Safari build already has.

## Why
- Research found no public method to make Universal's 2nd-gen wands light up or vibrate, and they have no public pairing API.
- What the park and several hobby projects (Raspberry Pi + IR camera) rely on is the wand's retroreflective tip, which a camera can track as a bright dot.
- This page checks whether an iPhone or iPad camera can do the same. A light placed right beside the lens makes the tip glow.
- If it passes on device, the same `wand-tracker.js` can drive aiming and casting in the game.

## How it works
- The page opens the camera (front by default, rear selectable, torch button if the browser exposes torch control) and downsamples each frame to 160×120.
- It finds the brightest small spot. Spots larger than about 1.2% of the frame are rejected as lamps or windows.
- It follows the spot, and a flick (the tip travels a third of the frame within 350 ms) counts as a cast.
- It reports the tracking percentage and the tip size, with an adjustable threshold.
- Nothing is recorded or uploaded.

## Tests
- Environment: headless Chromium 158 (Playwright) with a synthetic camera, a generated video file of a bright dot over noise. This is **not a real camera or a real wand.**
- Moving tip: tracked 100%, then the flick showed "Cast!"
- Large bright patch (lamp): rejected with the lamp warning.
- No console errors. The only 404 is the missing favicon, which also happens with the existing game.
- `node --check` passes on both scripts.

## Still unknown (needs a real device and wand)
- Whether the tip is bright enough to iOS cameras, which filter infrared, with an iPhone flashlight beside the iPad's front camera.
- Torch control from Safari may not be exposed, in which case the torch button stays hidden.
- For the Capacitor app later: add `NSCameraUsageDescription` to Info.plist.
- Don't use Universal or Harry Potter names in the game or on the App Store listing.
