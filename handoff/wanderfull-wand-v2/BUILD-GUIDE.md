# Wanderfull wand v2: build guide (Bambu Lab P1S, no supports, no soldering)

This is a turned-wood style wand:
- an onion-knob pommel
- a palm-swell grip with three finger grooves
- a beaded collar that hides the joint
- a long, gently concave shaft
- a glowing translucent tip that continues the taper

**Every part prints standing upright, with no supports**, so the surfaces are smooth and round all the way around.

Assembled length: about **358 mm** with the 200 mm shaft, or **338 mm** with the 180 mm shaft.

## Parts (`stl/`)
| File | Part | Prints | Filament |
|---|---|---|---|
| `wanderfull-v2-handle.stl` | Grip and collar, with the battery bay inside (128 mm tall) | Standing, pommel end down | PLA, matte brown or wood-look |
| `wanderfull-v2-shaft-200mm-sizeN.stl` / `-180mm-` | Shaft | Standing on its beaded base | Same as handle |
| `wanderfull-v2-pommel-sizeN.stl` | End knob; press it in to close the battery bay | Standing, knob down | Same, or a contrasting colour |
| `wanderfull-v2-tip_lit-sizeN.stl` | Glowing tip for a 3 mm LED | Standing, peg down | Translucent PLA or PETG |
| `wanderfull-v2-tip_solid-sizeN.stl` | Battery-free tip | Standing, peg down | Neon green PLA (bright rooms) or glow-in-the-dark PLA (dark rooms, experimental) |
| `wanderfull-v2-fit_kit.stl` | Fit test: the handle's joint peg, five test rings, and the shaft's end bore | Flat, as supplied | Same as handle |
| `wanderfull-wand-v2.scad` | Source model (OpenSCAD); every size is a setting | – | – |

**Sizes 1–5 set how snug the press-fits are,** from 1 (tightest) to 5 (loosest). The handle has only one version.

## Step 1: Choose your fit size (about 25 minutes)
1. Print `fit_kit`. Each test ring is marked with 1–5 dots.
2. Push the joint peg into each ring. **Choose the ring that needs a firm push, seats fully, and holds when you shake it.**
3. Print the tip, pommel and shaft in that size. For the tip, you can also print sizes 2–4 of the tip itself and try them in the kit's shaft-end piece.

## Step 2: Print settings (Bambu Studio)
**Every part:**
- Leave each part standing upright as supplied.
- **Supports: off.**
- **Seam: Back** or **Aligned**, or **Scarf seam** if your Bambu Studio version has it, so the seam becomes one faint line on the underside.

**Handle, shaft and pommel:**
- 0.12 mm layers for the finest rings. 0.16 mm is fine too.
- 3 walls, 15% gyroid infill.

**Shaft only:**
- Add a **5 mm brim**.
- Keep "slow down for better layer cooling" on.
- You can print it on its own or alongside the tips.

**Tips:**
- 0.12 mm layers, 3 walls.
- **100% infill** on the lit tip, for an even glow.

**Filament note:** carbon-fibre, wood-fill and glow-in-the-dark filaments are abrasive. Bambu recommends a **hardened-steel nozzle** for them; the P1S comes with stainless steel. Plain PLA Matte gives the smoothest wood look without changing the nozzle.

## Step 3: Electronics, no soldering
| Part | Search for | Why |
|---|---|---|
| LED | "3mm green diffused LED with built-in resistor 5V" | Small enough for the slim tip; the built-in resistor protects it |
| Battery | "10440 rechargeable battery" (2) + "10440 USB charger" | AAA-size, 3.7 V, about 8× the charge of a coin cell: **roughly a full day of glow per charge** |
| Holder | "1 x AAA battery holder with on/off switch and wire leads" | **Measure it.** It must fit inside a 22 mm circle, about 60 mm long. Send me the size if it doesn't. |
| Wires | "Dupont jumper wires female to female 30cm" | Plug-in wires; the LED legs push straight into the plugs |
| Connectors | "Wago 221-2411 inline splicing connector" (2) | Slim snap-shut connectors that join wires inside the handle |
| Tool | Wire stripper (or careful scissors) | |

Use **only 10440 lithium cells** in this wand. A regular AAA (1.5 V) won't light a green LED. Charge 10440s only in a 10440 or Li-ion charger.

## Step 4: Assemble
1. Take two jumper wires (red and black). Cut the plug off **one end** of each and strip about 11 mm.
2. Thread the stripped ends from the **tip end of the shaft** down through the shaft, then through the handle's joint peg into the battery bay.
3. Push the LED legs through the hole in the tip's peg. Plug the **long leg (+) into red** and the **short leg (−) into black**. Press the tip into the shaft; the plugs sit in the bore below it.
4. Press the shaft onto the handle's joint peg. The flat on the peg lines it up.
5. In the bay, join the holder's red lead to the red jumper with one connector, and black to black with the other.
6. Fit a charged 10440 and switch on. If the tip doesn't glow, swap the two LED legs.
7. Slide the holder and connectors into the bay, then press the pommel in.
8. **On/off and charging:** twist and pull the pommel, then flip the switch or take out the cell to charge it.

## Step 5: Play
Open `<site>/wand-runes.html` and set the tip colour to **Green**:
- **Lit tip:** works in dark and bright rooms.
- **Neon solid tip:** bright rooms.
- **Glow tip:** charge it for 30 s with a flashlight, then use it in a very dark room.

## Safety
- Lithium cells: use only the matching charger, and don't leave a charging cell unattended.
- Keep cells away from children. Press the pommel fully home during play.

## Planned next
- An outside switch and a USB-C charging port, so the pommel never needs opening.
- A fast-flash mode for bright rooms.
- Alternative styles (spiral-fluted shaft, gnarled branch) using the same joints and electronics.
