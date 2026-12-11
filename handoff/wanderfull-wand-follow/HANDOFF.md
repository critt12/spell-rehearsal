# Wanderfull: wand follow test (experimental, add-only)

**Baseline:** a81e2233ed69ac5d28c9bae19222735bbe270836. Applies cleanly with or without the first fix patch.
**Replaces** the earlier `wanderfull-wand-camera-test.patch`. Do not apply both.
**Patch:** `wanderfull-wand-follow-test.patch` adds `dist/wand-test.html`, `dist/wand-test.js` and `dist/wand-tracker.js`. No existing file changes.
**URL after deploy:** `<site>/wand-test.html` (needs https).

## What it does
- The camera follows the brightest small spot, which is the wand tip lit by a light beside the lens, and moves an aiming reticle over a lantern.
- The player casts with the Cast button or Space. When the reticle is on the lantern, the lantern lights.
- Frames are downsampled to 160×120. Bright areas over about 1.2% of the frame are rejected as lamps or windows. Torch control appears only if the browser exposes it.
- Nothing is recorded or uploaded.

## Patent-avoidance design
- This is a deliberate design-around of Universal's passive-wand tracking family (US 10,134,267 / 11,373,516 and others). As reconstructed, claim 1 needs a light source, a reflected tip, a controller matching the tip's path to a stored gesture, and an effect triggered by that match.
- This build has **no path history, no gesture recognition, and no effect triggered by wand movement.** Tracking only aims, and the player's own button press triggers every action.
- The full claim text of every family member was not verified, so this is not a legal opinion. Get a patent attorney's freedom-to-operate review before this ships in a sold product.
- Keep any future change that infers casts from wand motion out of this feature.

## Tests
- Environment: headless Chromium 158 (Playwright) with a synthetic camera, a generated video of a bright dot. This is **not a real camera or wand.**
- A fast sweep across the lantern without pressing Cast leaves it unlit. PASS.
- The reticle follows the tip onto the lantern ("On target"). PASS.
- Cast while on target lights the lantern. PASS.
- No console errors. `node --check` passes.

## Still unknown
- Real iPad or iPhone camera brightness of the tip with a flashlight beside the lens.
- Whether Safari exposes torch control.
- For the Capacitor app later: add `NSCameraUsageDescription`.
