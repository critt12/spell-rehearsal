# Wanderfull · Sunwheel Keep: first patch handoff

**Baseline:** a81e2233ed69ac5d28c9bae19222735bbe270836 (verified ZIP export)
**Patch:** `wanderfull-a81e2233-fix.patch` (apply from the project root with `git apply`; paths `dist/game.js`, `dist/style.css`)
**Full replacement files:** `files/dist/game.js`, `files/dist/style.css`
**Unchanged:** `dist/index.html`, `package.json`, `capacitor.config.json`, `.openai/hosting.json`, checkpoint key `wanderfull-sunwheel-checkpoint-v1`, art, gameplay, keyboard controls, sensitivity, pause/resume

## Changes
1. **Blocker: the shader program failed to link, so the game never started.** The vertex shader declared `viewModel` at highp (the default), and the fragment shader declared it at mediump. GLSL ES 1.0/WebGL requires a uniform shared by both shaders to have the same precision. Chromium/ANGLE rejects the program: `Precisions of uniform 'viewModel' differ between VERTEX and FRAGMENT shaders.` startGame() throws, so Begin walk does nothing. Safari's ANGLE backend applies the same validation, so this very likely blocks iPhone/iPad too. The stubbed-renderer smoke test could not catch it. Fix: declare `uniform mediump float viewModel` in both shaders.
2. **Fragment precision:** the fragment shader now uses highp when `GL_FRAGMENT_PRECISION_HIGH` is defined and falls back to mediump otherwise. Apple GPUs run mediump as 16-bit floats. That breaks the stone grain, which multiplies world coordinates by about 60 (up to about 6000). The `time` uniform is also wrapped at 4π, a seamless period of both water waves, so the ripple doesn't quantize or stall in long sessions. This is based on the spec and Apple GPU behaviour. I did not reproduce it on a device.
3. **Cast button:** Cast now fires on `pointerdown` instead of `click`. iOS Safari doesn't reliably synthesize `click` while another finger is down, such as the left thumb on the stick, and `click` adds latency. Keyboard and VoiceOver activation still works through `click` with `detail===0`. A 150 ms debounce in `fire()` stops double events, such as Space on a focused Cast button.
4. **Per-frame DOM write removed:** `#goal.textContent` was reassigned on every frame, which forced a style and layout pass every frame. It now updates only when the text changes.
5. **Safe areas and touch CSS:** the stick and Cast button now sit 12–14 px inside the safe-area insets instead of exactly on them. On iPhone in landscape they were flush against the notch and the home-indicator edge, where system gestures can steal the touch and cause `pointercancel`. Added `-webkit-touch-callout:none` and a transparent tap highlight to the touch surfaces.

## Tests run
Environment: Linux container, headless Chromium 158 (Playwright), WebGL 1 on **ANGLE + SwiftShader (software GPU, a real GL implementation, not a stub)**. No WebKit/Safari and no Apple device were available.
- `npm run check` (node --check): pass, baseline and patched
- Baseline a81e2233: **fails on load** with the link error above. Game not initialised.
- Patched, 844×390 landscape, touch emulation with real multi-touch through CDP, 15/15 pass:
  - loads without errors and the program links
  - Begin walk starts the scene
  - holding the stick while swiping on the right walks and turns at the same time (dz 2.8, dyaw 0.2)
  - lifting the look finger keeps the stick active
  - touchcancel clears the stick
  - walking reaches the bridge and saves `bridge`
  - aiming highlights the reticle and shows "Cast at the lantern"
  - tapping Cast with a second finger while the stick is held lights the lantern and saves `lit`
  - the goal changes to "Sunwheel Keep is awake" and the wheel turns
  - blur pauses and shows Resume, and Resume continues
  - reload shows Continue and restores lit at z=22
  - no console errors
- Patched, 1080×810 desktop keyboard: W walks to the bridge, Space casts and saves `lit`, Escape pauses. Pass.
- Packaging: `dist/` has only relative paths and no external URLs or fetches. Safari and Capacitor share `webDir: dist`.
- Test-only state probe: `flow-test.cjs` injects it into a temporary copy of the build. The shipped files are unaffected.

## Still needs verification before deployment
- Real Safari/WebKit on the iPad 9th gen and the base iPhone 14: rendering, multi-touch, safe areas, background/resume, and 30 FPS after warm-up. FPS in SwiftShader means nothing.
- On iPhone landscape the `#goal` banner overlaps the sunwheel from the bridge (see `chromium-lit.png`). Consider moving it lower or fading it out after activation. Not changed: HUD/art decision.
- Walking onto the bridge from the path edge (|x|>2.17) snaps x inward instantly. This is minor and left unchanged.
- WebGL context loss (for example after a long background on iOS) shows "Reload". There is no automatic restore.
- TestFlight: the iOS platform isn't generated yet (`npm run ios:add`). Landscape-only orientation, a final bundle ID, app icons and signing must be set in Xcode on macOS. The Capacitor 8 CLI needs Node 22+.

## 2-minute Safari acceptance test (each device, landscape)
1. Open the build and tap Begin walk. **Pass:** the 3D valley renders, not a frozen menu.
2. Hold the left stick forward and swipe on the right side at the same time for 5 s. **Pass:** you walk and turn together without the stick dropping.
3. Keep holding the stick at the bridge and tap Cast with the right thumb when the reticle glows. **Pass:** the lantern brightens and the wheel starts turning on the first tap.
4. Switch to the Home Screen and come back. **Pass:** the game is paused with Resume, and Resume works.
5. Close the Safari tab, reopen the URL and tap Continue. **Pass:** you're at the bridge with the lantern lit and the wheel turning.
6. Throughout: motion stays smooth with no visible hitching after about 1 min (30 FPS target).
