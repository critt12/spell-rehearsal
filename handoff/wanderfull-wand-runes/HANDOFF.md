# Wanderfull: wand rune test (experimental, add-only)

**Baseline:** a81e2233ed69ac5d28c9bae19222735bbe270836.
**Patch:** `wanderfull-wand-runes-test.patch` adds `dist/wand-runes.html`, `dist/wand-runes.js` and `dist/wand-glow.js`. No existing file changes.
**Compatibility:** independent of, and compatible with, the first fix patch and the wand follow patch. All three were applied together cleanly.
**URL after deploy:** `<site>/wand-runes.html` (needs https).

## What it does
- The player attaches a small **self-lit coloured light** (green by default; blue and red are selectable) to the wand tip.
- The camera follows only bright pixels strongly of that colour. White reflections, such as a flashlight bounced off a reflective tip, are ignored.
- Each stroke is recorded. It starts when the tip moves and ends when the tip rests for 350 ms.
- After a 450 ms delay the stroke is **scored** against three original Wanderfull runes:
  - **Kindle**: a clockwise circle
  - **Spark**: a zigzag
  - **Rise**: a peak
- If the best score reaches the pass score (60 by default, adjustable), that rune casts. Kindle lights the lantern.
- Scoring resamples the stroke to 48 points, normalises position and size at true frame proportions, and compares point by point. It's similar in spirit to the published "$1 recognizer" approach.
- Nothing is recorded or uploaded.

## Patent note (not legal advice)
- This design deliberately avoids two elements of Universal's passive-wand family (US 10,134,267 / 11,373,516 and others), as reconstructed: a light source shining into the play area, and light *reflected* from retro-reflective material on the wand. The tip here emits its own coloured light, and the tracker ignores white reflections.
- Gesture scoring is present, so the design depends on dropping those two elements.
- The full claims weren't verified, and other wand patents weren't searched. A patent attorney's freedom-to-operate review is needed before this ships in a sold product.
- Don't add instructions to shine a light at the wand.

## Tests
- Environment: headless Chromium 158 (Playwright) with a synthetic camera, generated video. **Not a real camera, LED or wand.**
- Green tip drawing a clockwise circle, then holding still: "Scoring…", then "Kindle cast. Score 99", and the lantern lights. PASS.
- White tip (reflection-like) drawing the same circle: never tracked, no cast. PASS.
- Random green waving: scored 8, no cast. PASS.
- Offline scorer check: circle 97 (Kindle), counter-clockwise circle 0, zigzag 100 (Spark), peak 100 (Rise), wiggle 19.
- No console errors. `node --check` passes.

## Still unknown
- Real camera behaviour with an LED tip. Its centre may overexpose to white; the coloured halo is what gets tracked.
- How well human-drawn runes score. The pass score may need tuning on device.
- For the Capacitor app later: add `NSCameraUsageDescription`.
