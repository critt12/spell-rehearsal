# Wand Play: letter magic for a 3-year-old (add-only)

**File:** `files/dist/wand-play.html`. It's a single self-contained page that adds one new file and changes nothing in the existing game.
**Needs:** to be served over https and opened in Safari. Camera pages don't work inside Claude artifacts.
**Personal use only:** it tracks a Universal interactive wand by its reflective tip. Don't sell or publish it (see the patent notes in the research report).

## How it works
- **Camera:** the iPad front camera watches for the wand tip. With a light right next to the camera, the tip shows up as a small saturated white dot, which the owner's video confirmed. Fixed lights (lamps, windows) are learned and ignored. A big jump has to be confirmed by the next frame before it counts, and a One Euro filter smooths the motion.
- **Touch:** a finger on the screen works as a second wand (blue), so a parent can play along.
- **Letter magic (main mode):** you trace capitals A–Z in preschool stroke order and direction: top to bottom, left to right, and C, O, G, Q, S counter-clockwise from the top. The order is the one shown in the stroke data below.
  - **Guidance:** a smiling star sits at the start of each stroke, with a dotted path, arrows and a pink end dot.
  - **Direction:** the star only moves forward, along the path, while the wand moves the way the stroke goes. Tracing backwards does nothing.
  - **Easy mode:** a wide path, the default.
  - **Help:** after 6 s with no progress, the star demonstrates the stroke and the iPad says "Follow the star!"
  - **Reward:** a finished letter turns gold and smiles, the iPad says "B! B is for baseball!", and that word's pictures bounce around to be popped.
  - **Breaks:** every 3 letters there is a short free-play break, then back to letters. One pass through A–Z takes about 30 minutes.
- **Play breaks:** they rotate through bubble pop (some bubbles hold toys; quick pops climb a scale), fruit slice (swipe or hold the wand on a fruit, no bombs, no misses), block smash (a hit topples everything above it, then the towers rebuild), soccer goals and race cars. Hero city, robot crates and laser drawing can be picked in settings. The friends are original action figures: a caped hero, a robot, a dino and an astronaut.
- **Big moves:** wave, circle, swoosh up and swoosh down cast big effects. A swoosh only counts once the wand stops or the tip disappears, so a circle in progress isn't mistaken for one.
- **Progress:** a star jar, and a new friend every 10 stars. It's saved under its own key (`wanderfull-wandplay-v1`), so the game's save key is untouched.
- **Grown-up settings:** hold the round button in the top-right for 1.5 s. Settings include:
  - mode, tracing ease, speech, start letter, scene
  - camera on/off, front or back camera, mirroring, brightness threshold, reach
  - "Ignore lights", and a test view with a live camera thumbnail and readings
  - volume and music
  - play-time limit (default 30 min, then a gentle goodnight scene)
  - reset
- **Device handling:** it keeps the screen awake with Wake Lock, adds no tap highlight or callouts, places controls inside the safe area, drops resolution if frames slow down, and needs no reading by the child.

## Tests
These ran in headless Chromium with a synthetic camera (`mk.py` makes the video). **No real iPad, camera or wand was used.**

- **`trace.cjs`, all 26 letters:**
  - tracing each stroke backwards first leaves progress at 0
  - tracing in the correct order and direction then completes the letter (state "party")
  - result: 26/26 PASS, no console errors
- **`run.cjs`:**
  - the simulated camera recognized circle, wave and swoosh up, in order
  - the fixed "lamp" was never tracked after the fix
  - touch pops bubbles and fills the star jar
- **`play.cjs`:** swipes slice fruit (7–10 in 6 s). One sweep topples three 6-block towers down to 1 block each, and they rebuild to 6. No errors.
  - holding the grown-up button opens the panel
  - no errors

## Still unknown
- Real-world range and angle of the wand tip with a phone flashlight as the light.
- Whether Safari keeps 30 fps with the camera running on an iPad 9.
- Speech voice quality on the iPad.
- Emoji look different on iPad than in the headless test screenshots.
