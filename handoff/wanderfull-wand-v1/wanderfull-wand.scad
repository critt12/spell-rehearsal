// Wanderfull wand: adjustable, prints in one piece on a Bambu Lab P1S (256 mm bed).
// Parts: "body" (the wand), "tip_lit" (translucent tip holding a 5 mm LED),
// "tip_solid" (battery-free tip: neon or glow filament), "cap" (pommel plug),
// "socket_test" (short piece of wand with the real tip socket, for choosing a fit size).
// All sizes are in millimetres. Change the values below, then export each part.

part = "body";            // body | tip_lit | tip_solid | cap | socket_test

/* [Wand size] */
wand_length   = 315;      // body length. 315 is about the longest that fits the P1S bed diagonally in one piece.
handle_length = 105;      // pommel to collar
handle_af     = 32;       // handle thickness, measured flat-to-flat
collar_length = 14;
collar_af     = 35;
shaft_start_af = 17;      // shaft thickness just after the collar
shaft_end_af   = 14;      // shaft thickness at the tip socket (must stay above tip_peg_af + 4)

/* [Tip fit] */
fit_clearance = 0.15;     // gap per side for the tip peg and the pommel plug. Sizes 1-5 = 0.05, 0.10, 0.15, 0.20, 0.25.
socket_extra  = 0.15;     // the wand's socket is this much larger per side than tip_peg_af (fixed, so bodies never change)
tip_peg_af    = 9.5;      // tip peg thickness, flat-to-flat
tip_peg_len   = 12;       // how deep the tip plugs into the wand
wire_hole     = 4;        // channel for the LED wires, from the tip to the battery bay
plug_hole     = 6.2;      // hole through the tip peg for the two jumper-wire plugs (2.54 mm housings side by side)
plug_pocket   = 18;       // pocket behind the socket that holds the jumper plugs

/* [Light and battery bay] */
led_d       = 5.2;        // 5 mm LED body plus a little room
led_len     = 9;          // LED body length
bay_width   = 27;         // battery holder width + ~1 mm. Measure your holder.
bay_thick   = 11;         // battery holder thickness + ~1 mm
bay_depth   = 62;         // holder length + room for the wire join
cap_len     = 12;         // pommel plug length

/* [Tip shape] */
tip_head_d   = 13;        // glowing head diameter
tip_head_len = 17;

$fn = 64;
oct = 1 / cos(22.5);      // converts flat-to-flat size to the octagon's corner radius

// Octagonal prism along +X with a flat face on the bottom (prints flat, no supports).
module octo(len, af1, af2 = undef) {
  a2 = af2 == undef ? af1 : af2;
  rotate([0, 90, 0]) rotate([0, 0, 22.5]) cylinder(h = len, r1 = af1 / 2 * oct, r2 = a2 / 2 * oct, $fn = 8);
}
// Horizontal hole along +X with a pointed top so it prints without supports.
module teardrop_hole(len, d) {
  rotate([0, 90, 0]) hull() { cylinder(h = len, d = d); translate([-d * 0.7, 0, 0]) cylinder(h = len, d = 0.01); }
}
// Maps a 2D shape drawn as (across, up) onto the wand's cross-section, extruded along +X.
module along_x() { rotate([90, 0, 90]) children(); }
// Battery bay cross-section: the holder's rectangle (width across, thickness up), plus a
// 45-degree roof capped below the handle's top wall. `inset` shrinks it (for the plug).
wall = 2.2;              // minimum wall over the battery bay (1.6 mm left under the grip rings)
module bay_shape(inset) {
  hw = bay_width / 2;
  ht = bay_thick / 2;
  top = handle_af / 2 - wall;
  offset(delta = -inset) polygon([[-hw, -ht], [hw, -ht], [hw, ht],
    [max(hw - (top - ht), 1), top], [-max(hw - (top - ht), 1), top], [-hw, ht]]);
}
assert(bay_width / 2 + bay_thick / 2 <= handle_af / 2 * sqrt(2) - wall * 1.5,
  "Battery bay is too big for the handle: increase handle_af or reduce bay_width/bay_thick.");
module grooves() {          // decorative rings on the grip
  for (x = [30, 52, 74]) translate([x, 0, 0]) difference() {
    octo(2.2, handle_af + 2);
    translate([-1, 0, 0]) octo(4.2, handle_af - 1.2);   // 0.6 mm deep
  }
}

module body() {
  shaft_len = wand_length - handle_length - collar_length;
  difference() {
    union() {
      octo(6, handle_af + 2, handle_af);                          // pommel flare
      translate([6, 0, 0]) octo(handle_length - 6, handle_af);    // grip
      translate([handle_length, 0, 0]) octo(collar_length, collar_af);
      translate([handle_length + collar_length, 0, 0]) octo(shaft_len, shaft_start_af, shaft_end_af);
    }
    grooves();
    // Battery bay, open at the pommel end. Sloped roof so it prints without supports.
    translate([-1, 0, 0]) along_x() linear_extrude(bay_depth + 1) bay_shape(0);
    // Wire channel from the bay to the tip socket.
    translate([bay_depth - 2, 0, 0]) teardrop_hole(wand_length, wire_hole);
    // Tip socket, and a pocket behind it for the jumper-wire plugs.
    translate([wand_length - tip_peg_len - 0.6, 0, 0]) octo(tip_peg_len + 1, socket_af);
    translate([wand_length - tip_peg_len - plug_pocket, 0, 0]) teardrop_hole(plug_pocket + 1, plug_hole + 0.4);
  }
}

// Tip: an octagonal peg that plugs into the socket, then a bullet-shaped head.
socket_af = tip_peg_af + 2 * socket_extra;
peg_af = socket_af - 2 * fit_clearance;
module tip(lit) {
  difference() {
    union() {
      octo(tip_peg_len, peg_af);
      translate([tip_peg_len, 0, 0]) rotate([0, 90, 0]) hull() {
        cylinder(h = 1, d = tip_head_d * 0.8);
        translate([0, 0, tip_head_len * 0.45]) cylinder(h = 0.01, d = tip_head_d);
        translate([0, 0, tip_head_len - tip_head_d * 0.3]) sphere(d = tip_head_d * 0.6);
      }
    }
    if (lit) {
      translate([-1, 0, 0]) rotate([0, 90, 0]) cylinder(h = tip_peg_len + 2, d = plug_hole);   // LED legs pass down to the plugs
      translate([tip_peg_len - 1, 0, 0]) rotate([0, 90, 0]) cylinder(h = led_len + 1, d = led_d);   // LED pocket
    }
  }
}

// Pommel plug: fills the battery bay opening; a grip notch makes it easy to pull out.
module cap() {
  c = fit_clearance + 0.05;   // the large plug gets a touch more room than the small tip peg
  difference() {
    union() {
      translate([-4, 0, 0]) octo(4, handle_af + 2);
      along_x() linear_extrude(cap_len) bay_shape(c);
    }
    translate([-4.5, -50, -1.2]) cube([2.5, 100, 2.4]);     // fingernail notch
  }
}

// Socket test: the last 32 mm of the wand, with the real tip socket, printed the same way as the body.
module socket_test() {
  difference() {
    octo(32, shaft_end_af);
    translate([-1, 0, 0]) teardrop_hole(40, wire_hole);
    translate([32 - tip_peg_len - 0.6, 0, 0]) octo(tip_peg_len + 1, socket_af);
    translate([32 - tip_peg_len - plug_pocket, 0, 0]) teardrop_hole(plug_pocket + 1, plug_hole + 0.4);
  }
}

// The body lies on a flat face, turned 45 degrees to fit the bed diagonally; the collar touches
// the plate and the slimmer shaft needs tree supports. Tips, test peg and cap print standing up.
module stand() { rotate([0, -90, 0]) children(); }     // turns the part's length axis to point up
if (part == "body") rotate([0, 0, 45]) translate([0, 0, collar_af / 2]) body();
if (part == "tip_lit") stand() tip(true);
if (part == "tip_solid") stand() tip(false);
if (part == "cap") translate([0, 0, 4]) stand() cap();
if (part == "socket_test") translate([0, 0, shaft_end_af / 2]) socket_test();
