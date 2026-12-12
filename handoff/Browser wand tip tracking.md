# Put the light on the lens, then track

**Bottom line:** The biggest gain comes from optics, not code. A retroreflective tip glows only when the light sits almost on the camera axis, so **clip a ring light around the iPad's front camera** (or tape a small LED within about 1 cm of it). Then turn off Center Stage, lock white balance, request 640x480 at 60 fps, and use a small detector: find a bright, compact spot that stands out from its surroundings, search only a small window around the predicted position, and smooth the path with a One Euro filter. **Safari on iOS gives web pages no control over exposure, ISO or focus**, and the iPad 9th gen has no flash LED, so the lighting has to make the tip outshine everything else. Run all processing on a 320x240 copy of each frame. That keeps the A13 at 30 fps or better. Use MediaPipe as a slow helper that finds the hand and rejects false spots, not as the main tracker. For the dance-game (DDR-style) look, a frame-difference "motion silhouette" costs almost nothing; MediaPipe's 244 KB selfie segmenter gives a full body outline. **Chrome on iPad uses the same WebKit engine as Safari**, so when the camera hangs only in Safari, the cause is Safari's own permission state, tab visibility or fullscreen, not the engine. Everything below is a starting point. No one has published a test of this exact device, wand and pipeline, so tune on the iPad.

## Light within 2 degrees of the lens, or the tip stays dark

Retroreflective materials are rated at **observation angles of 0.1 to 1 degree** (the angle between the light and the camera as seen from the target), and about **3 degrees is the practical limit** ([US 10132969](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10132969)). Hobbyists say the same thing: "the light source must be as close to the camera sensor as possible" ([Hackaday.io](https://hackaday.io/project/28582/log/71762)). Adafruit's retroreflective light ring requires that "the lens of the camera must be within the LED circle" ([Adafruit](https://learn.adafruit.com/retroreflective-green-screen-light-ring-controller/build-the-chromakey-light-ring)). The geometry works out like this: at 1.5 to 2 m, a 1 to 2 degree limit allows the light to sit about 3 to 7 cm from the lens. Closer than 1 m, an offset light fails first. That is my calculation, not a measurement. For range, a weak two-LED ring picked up 6 mm markers at **3.4 m** ([Dynamicland](https://dynamicland.org/archived-emails/2016/02/email-DL2016-02-b9ee68.html)), so a brighter ring and a 2 to 3 cm tip should cover a living room.

| Light source | Verdict | Why |
|---|---|---|
| **Clip-on selfie ring light around the iPad front camera** | Best | Truly coaxial. Bright. Cool white at full power. |
| Small 100 to 300 lm LED puck taped within 1 cm of the lens | Good | Nearly coaxial. Cheap. Fades slightly up close. |
| iPhone rear camera + torch | Good optics, awkward setup | The torch is about 1 cm from the lens. Safari can turn it on (`torch` constraint, works reliably from about iOS 18.4) ([WebKit source](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/mediastream/mac/AVVideoCaptureSource.mm); [Safari 18.4 notes](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes)). But AirPlay to the TV adds lag, and the torch has a history of switching itself off ([commit f441f31c](https://github.com/WebKit/WebKit/commit/f441f31ce48366303d274c59d56d232d65727eca)). |
| iPad screen flashed white | Poor | Diffuse, a few hundred nits, and most of it is far off-axis. Might help under 50 cm. Don't rely on it. |
| Room lamp or handheld torch off to the side | Useless | The reflection goes back to the lamp, not to the camera. |

The iPad 9th gen front camera is a **12 MP ultra-wide with a 122 degree view, recording up to 1080p60**. It has Center Stage, and the iPad has no LED flash ([Apple specs](https://support.apple.com/en-us/111898)). Center Stage pans and crops automatically, which moves the image under the tracker. Turn it off in Control Center while the camera is running; a web page cannot turn it off ([Apple Support](https://support.apple.com/en-au/111102)). For the tip, **glass-bead tape or a bead-coated ball tolerates tilt better** than prismatic sheeting. Prismatic sheeting is roughly 2 to 3 times brighter head-on but falls off at wide angles ([US 6120280](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6120280)). Tilt tolerance matters more for a toddler's wobbly wand. If the real Universal tip is weak under visible light, wrap a bead-tape cap over it. The one open question is still whether the Universal tip reflects visible light at all. No source confirms it, so the 5-minute flashlight test from the earlier research still decides everything.

## Safari exposes zoom, white balance and torch, but no exposure control

WebKit's own interface files still list `exposureMode`, `exposureCompensation`, `exposureTime`, `iso`, `focusMode` and `pointsOfInterest` as **unimplemented "FIXME" comments**. No Safari release through 27.1 adds them ([MediaTrackCapabilities.idl](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/mediastream/MediaTrackCapabilities.idl); [Safari 27 notes](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes)). What does work: **zoom** (Safari 17, capped at 10x), **whiteBalanceMode** (Safari 17.4; `manual` locks it), **torch** (only on cameras that have one), plus frameRate, width and height ([Safari 17.4 notes](https://developer.apple.com/documentation/safari-release-notes/safari-17_4-release-notes); [AVVideoCaptureSource.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/mediastream/mac/AVVideoCaptureSource.mm)). Don't use `getSupportedConstraints()` to check for features. Since 2024 it returns true for everything ([commit 8153861f](https://github.com/WebKit/WebKit/commit/8153861f277e5f0d37a63bf3070945661a11a7e6)). Check `track.getCapabilities()` instead.

You can still push exposure down indirectly. frameRate maps straight to AVFoundation's frame-duration limits, so **60 fps caps each exposure at about 16.7 ms**. That darkens a dim room and shortens motion blur. A bright light right next to the lens also pulls auto-exposure down, which leaves the reflector bright and everything else dark ([Hackaday.io log](https://hackaday.io/project/163805/log/159228)). Use these settings:

| Setting | Value | Reason |
|---|---|---|
| `getUserMedia` | `{video:{facingMode:'user', width:{ideal:640}, height:{ideal:480}, frameRate:{ideal:60}}}` | A small stream keeps readback cheap. 60 fps shortens exposure. `ideal` avoids OverconstrainedError. |
| After start | `applyConstraints({advanced:[{whiteBalanceMode:'manual'}]})` if it appears in capabilities | Stops colour drift, so the colour check stays stable. |
| Zoom | Leave at 1x on the iPad (122 degrees is wide). Try about 1.3 to 1.5x only if the play area is small. | Crops away lamps and windows and makes the dot larger. |
| Verify | Log `getSettings()` and `getCapabilities()` once | The real limits on this iPad have not been documented. |
| Room | Dim, not dark. No lamps or windows in view. | The tip must be the brightest compact object. |

## Detect a bright compact blob, then track it inside a small window

Every DIY wand tracker works the same way. Rpotter uses Hough circles (radius 4 to 15 px at 640x480) plus Lucas-Kanade tracking, re-detecting every 3 s ([rpotter.py](https://raw.githubusercontent.com/sean-obrien/rpotter/master/rpotter.py)). pi_to_potter uses a fixed threshold of 180, MOG2 background subtraction and a 5/10-frame timeout for lost points ([magicwand.py](https://raw.githubusercontent.com/mamacker/pi_to_potter/master/magicwand.py)). Those fixed thresholds only work because an infrared camera makes the bead the only bright thing in view. With an ordinary colour camera, the threshold has to be relative to the surroundings. Skip OpenCV.js and Lucas-Kanade. With a single bright dot, re-detecting it each frame inside a small window is simpler and more robust than optical flow.

**Detection (no current track, at 320x240):**

1. Compute luma Y.
2. Compute a local-contrast image D = Y − (15x15 box mean of Y), using an integral image.
3. Keep a slow running background B: `B += 0.02·(Y−B)`.
4. Keep a pixel when **Y > 200, D > 60 and |Y−B| > 25**.
5. Group the kept pixels into connected blobs. Keep a blob only if:
   - its **area is 2 to 150 px**;
   - its **circularity (4πA/P²) is above 0.5**;
   - its peak is well above a 2 to 3 px ring around it, and that ring is dark;
   - its colour is close to the light's colour.

Steps 2 to 5 reject lamps and windows (too large) and the TV (not compact). Static glints, such as on glasses or a shiny toy, get absorbed into the background. To start a track, require **3 consecutive frames** of consistent movement. That last rule stops a still glint from ever being picked up.

**Tracking (once a track exists):**

1. Predict the next position with a constant-velocity alpha-beta filter (**α ≈ 0.85, β ≈ 0.3 to 0.5** at 30 fps).
2. Search a square window of half-size **r = clamp(24 + 1.5·|v|·dt, 24, 120) px** around the prediction, at 640x480 coordinates. Grow r by 1.5x for each missed frame.
3. Accept a blob stretched up to 8:1 inside the window if it lines up with the direction of motion. That is motion blur. Use its centroid.
4. If nothing is found, coast on the prediction for **5 frames (about 165 ms)**, then drop the track. End the stroke after **about 10 missed frames** or a **300 ms pause**.
5. Smooth only the displayed trace, not the prediction, with the **One Euro filter**: freq 30, mincutoff 1.0, beta about 0.007, dcutoff 1.0 ([OneEuroFilter.ts](https://raw.githubusercontent.com/casiez/OneEuroFilter/main/typescript/src/OneEuroFilter.ts)).

All of these numbers are engineering starting points, not measured values.

Blinking the light and subtracting frames is a proven way to isolate retroreflectors ([US 10691968](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10691968)). In Safari, though, the light cannot be synchronised with the camera, and each torch change goes through slow, asynchronous reconfiguration. Use it only for a "find the wand" calibration step: blink about 4 frames on, 4 off, and confirm that the candidate's brightness follows the pattern.

For spells, a 3-year-old needs **motion types, not shapes**: wave (several left-right reversals), swoosh (one vertical stroke), circle (270 degrees or more of turning, either direction) and "any big motion". A standard recognizer read even **5-year-olds' touchscreen gestures only 64% of the time** ([Shaw et al. 2017](https://init.cise.ufl.edu/wp-content/uploads/sites/775/2017/12/Shaw-et-al-ICMI2017.pdf)). The $1 recognizer reaches 97 to 99% with adults ([Microsoft Research](https://www.microsoft.com/en-us/research/?p=304202)). Save it for when he is older: N=64, 3 to 5 templates recorded by him, accept above about 0.8 with a 0.05 lead over the second-best match, and rotation invariance off for direction-based spells.

## Keep the A13 under 10 ms per frame by reading only small images

The main cost is copying pixels back from the GPU, and WebKit has a history of bad regressions here. On iOS 17 beta, `drawImage` + `getImageData` from a camera video **dropped to 0.5 fps** at full sensor resolution ([WebKit bug 260898](https://bugs.webkit.org/show_bug.cgi?id=260898)). A 640x480 `getImageData` has also thrown errors on iPad ([bug 259676](https://bugs.webkit.org/show_bug.cgi?id=259676)). The safe pipeline:

1. Drive the loop with `video.requestVideoFrameCallback` (iOS 15.4+) ([caniuse](https://caniuse.com/wf-request-video-frame-callback)). It fires only when a new frame arrives.
2. Draw into a canvas created with `getContext('2d', {willReadFrequently:true})` (Safari 18+), which skips GPU acceleration so reads are cheap ([web-features](https://web-platform-dx.github.io/web-features-explorer/features/canvas-2d-willreadfrequently)).
3. Read the **full frame at 320x240**, plus a second read of a roughly 128x128 window around the track at 640x480.

320x240 is 76,800 pixels, a few milliseconds of plain JavaScript. If a frame takes more than about 8 to 10 ms, drop to 160x120. A WebGL shader that downsamples and thresholds before a tiny `readPixels` is the next step if that is still too slow. Workers (OffscreenCanvas WebGL from Safari 17, MediaStreamTrackProcessor from Safari 18) are optional at these pixel counts. Cap the game at 30 fps for long sessions, because A13 devices throttle when warm. No published benchmark covers this device, so time `drawImage` and `getImageData` with `performance.now()` over 300 frames on the iPad. Also check which iPadOS version the iPad is running, because the Safari 18 features depend on it.

## MediaPipe helps the tracker; the silhouette can be nearly free

MediaPipe's HandLandmarker runs in iOS Safari. It is heavy: about **7.5 MB of model** plus the WASM runtime ([HF mirror](https://hf-2025.pages.dev/Leo-TX/mediapipe-hand)), and `detectForVideo` blocks the main thread ([Google guide](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js)). Older versions reached only **6 to 7 fps on iPhone 11 to 13** ([mediapipe #3303](https://github.com/google-ai-edge/mediapipe/issues/3303)). GPU-delegate errors were confirmed fixed only in **tasks-vision 1.2.3 on Safari 26.5** ([#6142](https://github.com/google-ai-edge/mediapipe/issues/6142)). Expect roughly 10 to 25 fps on an A13. That is an estimate.

A toddler's fist around a wand, 2 m from an ultra-wide lens, is only about 20 to 40 px tall and the fingers are hidden, so dropouts are certain. **Use it as a fusion helper:**

- Run it every 3rd frame and accept blob candidates only near the hand.
- When the blob is lost, estimate the tip as wrist + k × (wrist→index knuckle direction).
- Pose landmarks (wrists) may hold up better than hand landmarks at distance, because the whole body is large in frame. This is untested.
- Pin the version, host the files on your own site and cache them with a service worker.

For the **dance-game silhouette** (white figure on grey):

- **Cheapest:** take the absolute difference between this frame and the previous one at 160x120, threshold it, blur it, and blend it into a texture that fades out over time. It needs no download and runs at 60 fps, but a child who stands still fades away. That suits a dance game.
- **Full body outline:** MediaPipe's **selfie segmenter** is **about 244 KB with a 256x256 input** ([Fora Soft](https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/mediapipe-selfie-segmentation-webgpu-background-blur); [Google guide](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter/web_js)). Run it on every other frame, reuse the last mask, and draw it as white over grey in WebGL.
- **Avoid** a static background-subtraction silhouette. iOS gives no exposure lock, so auto-exposure drift ruins it.

Draw the wand trail on top of the silhouette with sparkles.

## Safari hangs while Chrome works: check state, not code

Chrome on iOS runs on WebKit, so working Chrome means the engine and camera are fine. The difference is Safari's own state. The known cases:

- **The page is not visible when the request is made.** The promise then never resolves or rejects. This "happens in Safari if getUserMedia is called from a background tab" ([WebKit bug 259465](https://bugs.webkit.org/show_bug.cgi?id=259465)).
- **Fullscreen hides the permission prompt** on iPad ([bug 274820](https://bugs.webkit.org/show_bug.cgi?id=274820)).
- **Another tab is using the camera.** Safari 17 mutes capture in other tabs when one tab starts capturing ([Safari 17 notes](https://developer.apple.com/documentation/safari-release-notes/safari-17-release-notes)). An old Safari tab can hold the camera, or have it taken away.
- **Activation-order bugs** fixed in 17.4 ([Safari 17.4 notes](https://developer.apple.com/documentation/safari-release-notes/safari-17_4-release-notes)).

Fixes:

- Call `getUserMedia` only from a "Tap to start" button, with the tab in front and not in fullscreen.
- Race the call against a **5 s timeout**, show a retry button if it expires, and retry when `visibilitychange` fires.
- **Close other Safari tabs that used the camera.**
- Set Camera to "Ask" in Settings > Apps > Safari, and in the page's aA menu > Website Settings.
- Test in a normal (not Private) tab with the default Profile.
- Serve the page over HTTPS.

A track that is "live" but sends no frames is a mute, not a hang, so watch `track.muted` instead of waiting forever for `loadedmetadata`. One unsourced but standard step: give the `<video>` element `playsinline muted autoplay` and call `play()` after the stream is attached. Without those, iOS often shows a black, frozen preview.

## Buy and setup list

| Item | Approx. cost | Notes |
|---|---|---|
| Clip-on selfie ring light (8 to 10 cm, USB or battery, dimmable, cool white) | $10 to 20 | Clip it so the front camera sits inside the ring. Secure it out of the toddler's reach. |
| Glass-bead retroreflective tape (e.g. Scotchlite-type) | $5 to 10 | Backup or booster cap for the tip. A wrapped small ball reads the same from every angle. |
| Optional: 100 to 300 lm LED puck + 3D-printed clip | $5 to 10 | Second-best light. Mount within 1 cm of the lens. |
| Stand or wall mount for the iPad in landscape at child chest height | $15 to 25 | A fixed camera is needed for the silhouette and stable tracking. |
| Setup steps | free | Turn Center Stage off. Close other camera tabs. Dim the room and keep lamps and windows out of view. Mark a floor spot at 1.5 to 2 m. Serve over HTTPS. |

## Conclusion

The project has turned from a computer-vision problem into a lighting problem with a 40-line detector attached. Safari's lack of exposure control rules out any software fix for poor contrast, so a $15 ring light placed exactly around the lens does more than any algorithm, and every later stage (thresholds, tracking window, MediaPipe gating) only cleans up what the optics deliver. The remaining unknowns can be settled in one evening on the iPad: whether the Universal tip glows under white light, what `getCapabilities()` reports, how long a 320x240 readback takes, and whether HandLandmarker reaches 10 fps. If the tip glows, the plan above should be enough. If it doesn't, tape a bead cap over the tip before buying any infrared hardware.
