# Wanderfull: conversation export (Claude Code session)

Date: 2026-12-12. Paste or attach this file into another chat to carry the context over.

## Links, accounts and directories

| What | Where |
|---|---|
| Claude Code session (only you can open it) | https://claude.ai/code/session_01AJA9PTr7T33mU3ejahwWrh |
| GitHub repo (private) | https://github.com/critt12/spell-rehearsal |
| Working branch | `claude/modest-hopper-f91mmk` |
| Branch on the web | https://github.com/critt12/spell-rehearsal/tree/claude/modest-hopper-f91mmk |
| All deliverables | `handoff/` folder on that branch |
| Private Safari build (ChatGPT hosted) | https://wanderfull-sunwheel.silveryflute6.chatgpt.site |
| ChatGPT concept discussion | https://chatgpt.com/share/6b1b4664-7214-83ea-8729-4acde7b797eb |
| Game baseline commit | `a81e2233ed69ac5d28c9bae19222735bbe270836` |
| Capacitor app id | `com.wanderfull.sunwheel` (webDir `dist`) |
| Save key (must not change) | `wanderfull-sunwheel-checkpoint-v1` |

**Logins:**
- GitHub account: `critt12`.
- No passwords or tokens are in this file. Claude never sees them: the cloud session reaches GitHub through a built-in connection.
- In a new chat, sign in yourself or connect GitHub there. Never paste a password into a chat.

## Working rules from the owner

- Messages must be minimal: key points and reasons only. The owner asks if something is unclear.
- The owner works only from iPhone and iPad and has no computer.
- ChatGPT reviews, integrates and deploys patches to the Safari build.
- Test devices are an iPad 9th gen and an iPhone 14. Target is 30 FPS.
- Printer: Bambu Lab P1S, 0.4 nozzle, Textured PEI plate. PLA on hand; can order PLA-CF etc.

## The game (Wanderfull)

- Original first-person wand adventure:
  - Ridge, walk to Sunwheel Keep, save at the bridge.
  - Cast at the lantern and the sunwheel turns; that also saves.
- Controls: left-thumb stick, right-side swipe to look, a Cast button, keyboard for desktop, a sensitivity setting, and pause/resume.
- Tech: WebGL1 with a single file, `dist/game.js`.

## Deliverables in `handoff/`

1. **`wanderfull-a81e2233/`: first fix patch** (for ChatGPT to deploy). Contents:
   - patch, full changed files, `HANDOFF.md`, test script, screenshots.
   - Fixed:
     - shader precision mismatch on `viewModel` (stopped the game rendering)
     - time uniform wrapped
     - Cast fires on touch-down (iOS dropped clicks during multi-touch)
     - goal text only rewritten on change
     - no callout or tap highlight
     - safe-area placement for the stick and Cast button
   - Tested in headless Chromium (software GL), 15/15 checks passed. Not yet tested on a real device.
2. **`wanderfull-wand-follow/`:** add-only test page `dist/wand-test.html`. The reticle follows the brightest dot (the wand tip); the Cast button or Space casts.
3. **`wanderfull-wand-runes/`:** add-only page `dist/wand-runes.html`.
   - Tracks a self-lit **green** tip (blue or red optional) and ignores white glare.
   - Draw a shape, and after a 450 ms pause it is scored 0–100.
   - Spells: Kindle = clockwise circle (lights the lantern), Spark = zigzag, Rise = peak. Pass score is 60 (slider).
4. **`wanderfull-wand-v2/`: 3D-printed wand.**
   - Files: OpenSCAD source, `BUILD-GUIDE.md`, 27 STLs, previews.
   - Parts: handle (finger grooves, D-shaped twist-lock), 200 mm or 180 mm shaft, screw-free pommel plug, light tip and plain tip. Fit sizes 1–5, from 0.05 to 0.25 mm per side.
   - Prints upright with no supports.
   - Electronics, no solder:
     - 3 mm green diffused 5 V LED with a built-in resistor
     - 10440 rechargeable cell in a 1×AAA switched holder
     - Dupont jumpers and Wago 221 connectors
5. **`wanderfull-wand-v2/microsd/`: ready-to-print P1S files.**
   - Format: `.gcode.3mf`, made with Bambu Studio 02.09.02.62, Generic PLA, 0.12 mm layers.
   - Print order:
     1. `0-fit-test` (1 h)
     2. `1-handle` (2 h 40 m)
     3. `2-shaft-sizeN` (3 h 50 m)
     4. `3-pommel-tips-sizeN` (1 h)
   - Copy them to the top level of the microSD card. No thumbnail shows on the printer screen.

## Research conclusions

- **Universal wands** are passive. The tip is a retroreflector: infrared light next to the park cameras bounces back off it, and software matches the wand's path against stored gestures.
- **Patents:** US 10,134,267 / 10,380,884 / 10,699,557 / 11,373,516 / 12,100,292 (one family), plus related US 12,032,753.
  - Expiry is about **February 2034**: 20 years from the earliest filing around February 2014.
  - The claims cover an IR emitter, a retroreflective tip and matching a stored gesture to trigger an effect.
  - Our design-around is a self-lit coloured tip plus score-based gestures.
  - Not legal advice: get a freedom-to-operate review from an attorney before selling.
- **Home use** is not legally exempt in the US, but a game never sold or shared is low practical risk.

## Current plan (latest decision)

1. Build a **personal-only** game for the owner and their son: wand spells, attacks and effects against creatures. Use the **Universal wands via infrared** first.
2. Later, replace them with the self-printed v2 wand.

**Next step, the hardware test (owner to run):**
- In a dark room, open the follow test page.
- Hold an 850 nm IR flashlight beside the iPad's **front** camera, point the wand tip at it, and check whether the dot tracks. Repeat on the iPhone.
- Phone and iPad cameras block most infrared, so this decides whether an add-on IR camera is needed.

**Game plan:**
- Swappable tracking: Universal wand (IR), our own wand (colour), or touch.
- Creatures approach and attack.
- Spells drawn with the wand: attack, shield, stun, light.
- Health and hit effects, two players taking turns.

**Open questions for the owner:**
1. Son's age. It sets how scary the creatures are and how forgiving spell drawing is.
2. Build the duel inside Wanderfull as a new area, or as a separate game?

**Not yet done:**
- Device testing of all patches.
- The wand has not been physically printed.
- Optional extras: "learn my tip" calibration, background filtering, putting Kindle into the main game.
