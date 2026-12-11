# Wanderfull wand v1: build guide (Bambu Lab P1S, no soldering)

The body prints in one piece. The light tip and the pommel plug press in snugly. Everything is designed from scratch for Wanderfull: no Universal parts, no trademarks.

## Files (`stl/`)
| File | What it is | Print in |
|---|---|---|
| `wanderfull-body-280mm.stl`, `-300mm`, `-315mm` | The wand. Pick a length. 315 mm is the longest that fits the P1S bed diagonally. | PLA (Matte brown looks like wood) |
| `wanderfull-socket_test.stl` | A short piece of wand with the real tip socket. Print it first to choose a fit size. | Same filament as the body |
| `wanderfull-tip_lit-size1…5.stl` | Translucent tip that holds a 5 mm LED | Translucent PLA or PETG (clear or natural) |
| `wanderfull-tip_solid-size1…5.stl` | Battery-free tip | Neon or fluorescent green PLA for bright rooms; glow-in-the-dark PLA for dark rooms (experimental) |
| `wanderfull-cap-size1…5.stl` | Pommel plug that closes the battery bay | Any PLA |
| `wanderfull-wand.scad` | Source model (OpenSCAD). Every size is a setting. | – |

**Sizes 1–5 control snugness:** 1 is the tightest (0.05 mm gap per side) and 5 the loosest (0.25 mm). The wand body never changes, only the tip and cap do.

## Step 1: Find your fit size (about 20 minutes)
1. Print `socket_test` in your body filament.
2. Print `tip_solid-size2`, `size3` and `size4` in your tip filament. They're tiny and can share one plate.
3. Push each tip into the test piece. **Pick the size that needs a firm push, seats fully, and doesn't fall out when you shake it.** If size 2 is still loose, try size 1. If size 4 won't go in, try size 5.
4. Use that size for every tip, and the same size for the cap.

## Step 2: Print settings (Bambu Studio names)
- **Body:**
  - The file is already turned diagonally to fit; don't auto-orient it.
  - 0.20 mm Standard, **4 walls**, 15% gyroid infill.
  - **Supports: on, type tree (auto), "on build plate only".** Only the slim shaft and the grip rings need them.
  - Brim: auto.
  - The face touching supports gets light marks; sand it lightly.
- **Tips:** stand upright as supplied. 0.12 mm layers, 3 walls. Use **100% infill** on the lit tip for an even glow.
- **Cap:** stands on its flange. 0.20 mm, 3 walls, 15% infill.

**About carbon-fibre PLA:** it's abrasive. The P1S's stock nozzle is stainless steel, and Bambu recommends a **hardened-steel nozzle** for carbon-fibre (and glow-in-the-dark) filaments. CF makes the long shaft stiffer but more brittle if dropped. For v1, regular PLA (or PETG for toughness) is the safer choice.

## Step 3: Electronics, no soldering
| Part | Search for | Notes |
|---|---|---|
| Green LED | "5mm green diffused LED with built-in resistor 5V" | The built-in resistor protects the LED on a rechargeable cell |
| Battery holder | "CR2032 battery holder with on/off switch and wire leads" | **Measure it.** It must fit roughly 26 × 10 × 40 mm. Send me the size if it's bigger and I'll resize the bay. |
| Rechargeable cells | "LIR2032 rechargeable" (2 pack) + "LIR2032 USB charger" | Same size as CR2032, recharged instead of replaced |
| Wires | "Dupont jumper wires female to female 30cm" | Plug-in wires; LED legs push into the plugs |
| Connectors | "Wago 221-412 lever connectors" (2) | Snap-shut clamps that join wires without solder |
| Tool | Wire stripper (or careful scissors) | |

A LIR2032 holds much less charge than a disposable CR2032. Expect roughly **4–7 hours of glow per charge**. Charging takes about 1–2 hours.

## Step 4: Assemble
1. Take two jumper wires, ideally red and black. Cut the plug off **one end** of each and strip about 10 mm of insulation.
2. Push the stripped ends into the tip socket and down the channel until they come out of the battery bay at the pommel end.
3. Push the LED's legs through the hole in the lit tip's peg. Plug the **long leg (+) into the red** wire's plug and the **short leg (−) into the black**.
4. Press the tip into the socket. The plugs tuck into the pocket behind it.
5. In the bay, put the holder's red lead and the red jumper into one lever connector and close it. Do the same with the blacks.
6. Insert a charged LIR2032, switch on, and check the tip glows. If it doesn't, swap the two LED legs.
7. Slide the holder and connectors into the bay and press the cap in.
8. **On/off and charging:** pull the cap with the fingernail notch, then flip the switch or take out the cell to charge it.

## Step 5: Test with the game
Open `<site>/wand-runes.html` and choose **Green**.
- Dark room: the lit tip.
- Bright room: the lit tip, or try the **neon** solid tip.
- Glow tip: charge it for 30 s with a flashlight, then use it in a very dark room.

## Safety
- Coin cells are dangerous if swallowed. Keep cells and spares away from children and pets. The cap must be pressed fully in during play.
- Charge LIR2032 cells only in a LIR2032 charger. Never charge a CR2032.

## Planned for v2
- A switch on the outside and a USB-C charging port, so the cap never comes off.
- Fast-flashing light for bright rooms, using a small controller board.
- An optional split version for longer wands.
