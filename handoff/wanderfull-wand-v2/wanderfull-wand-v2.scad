// Wanderfull wand v2: turned-wood style, printed standing up in four parts on a Bambu Lab P1S.
// pommel (removable end cap) + handle (battery inside) + shaft + glowing tip.
// The handle's spigot presses into the shaft's base, hidden by the collar; a flat on the
// spigot stops twisting. Fit sizes 1-5 change the shaft's socket, the tip's spigot and the pommel's plug. Sizes are in millimetres.

part = "handle";          // pommel | handle | shaft | tip_lit | tip_solid | fit_kit | assembled

/* [Size] */
shaft_length = 200;       // 200 gives a ~355 mm wand; 180 gives ~335 mm
fit = 0.15;               // press-fit gap per side. Sizes 1-5 = 0.05 / 0.10 / 0.15 / 0.20 / 0.25

/* [Electronics] */
bay_d     = 22;           // battery bay: fits a 1xAAA holder (about 16 x 14 mm) and inline connectors
bay_top   = 86;           // bay height inside the handle
wire_d    = 4;            // wire channel
plug_d    = 6.6;          // bore at the shaft's end for the two jumper-wire plugs and the tip's spigot
plug_bore = 26;
led_d     = 3.2;          // 3 mm LED
led_len   = 5.6;

$fa = 3; $fs = 0.5;

// ---- smooth curves: Catmull-Rom spline through [radius, height] points ----
function cr(a, b, c, d, t) = 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function spline(p, n = 6) = concat(
  [for (i = [0 : len(p) - 2]) for (k = [0 : n - 1])
    cr(p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)], k / n)],
  [p[len(p) - 1]]);
// Solid of revolution from a profile of [radius, height] points (heights increasing).
module turned(profile) {
  c = spline(profile);
  rotate_extrude() polygon(concat([[0, c[0][1]]], c, [[0, c[len(c) - 1][1]]]));
}

// ---- profiles (radius, height) ----
// Pommel: a soft onion knob that ends the wand, then a bead, then the plug that holds it in the handle.
pommel_profile = [[9.5, 0], [11.2, 2.0], [13, 6], [14, 10], [13.2, 13.5], [11.2, 16.5], [10.4, 18.5], [11.6, 20], [12.6, 21.5], [12.6, 22]];
// Handle: palm swell, waist, then the collar (bead, cove, bead) that hides the joint.
handle_profile = [[12.6, 0], [12.9, 4], [14.0, 15], [15.0, 33], [14.8, 50], [13.8, 68], [13.0, 82], [12.0, 92],
                  [11.6, 96], [13.6, 100.5], [13.9, 102.5], [12.4, 106], [11.4, 108.5], [12.4, 111.5], [12.0, 114], [11.4, 115]];
// Shaft: matching bead at the joint, a cove, then a long, gently concave taper to the tip.
function shaft_r(t) = 4.9 + (8.1 - 4.9) * pow(1 - t, 1.35);
shaft_profile = concat([[11.4, 0], [12.0, 1.5], [11.6, 3.5], [9.4, 6.5], [8.6, 9]],
  [for (i = [1 : 24]) let(t = i / 24) [shaft_r(t), 9 + t * (shaft_length - 9)]]);
// Tip: continues the taper and closes in a smooth point.
tip_profile = [[4.9, 0], [4.75, 5], [4.5, 9], [4.0, 13], [3.0, 16.5], [1.6, 19], [0.4, 20.6], [0.01, 20.8]];

// ---- joints ----
joint_d = 11; joint_len = 14;                         // handle/shaft spigot
module d_shape(d, h) { intersection() { cylinder(h = h, d = d); translate([-d, -d / 2 + 0.9, 0]) cube([2 * d, d, h]); } }

module pommel() {
  difference() {
    union() {
      turned(pommel_profile);
      translate([0, 0, 22]) cylinder(h = 10, d = bay_d - 2 * fit);                 // plug
    }
    translate([0, 0, 22 + 10 - 1.2]) cylinder(h = 2, d = bay_d - 6);              // shallow dish: lighter, prints flat
  }
}

groove_r = 11;       // roundness of each finger groove (larger = wider, softer)
groove_depth = 1.0;  // deepest point, at the front
groove_span = 72;    // degrees either side of the front
module finger_groove(z, R) {
  steps = 24;
  pts = [for (i = [0 : steps]) let(a = -groove_span + 2 * groove_span * i / steps,
         d = groove_depth * pow(cos(90 * (a / groove_span)), 2))
         [(R + groove_r - d) * sin(a), -(R + groove_r - d) * cos(a), z]];
  for (i = [0 : steps - 1]) hull() { translate(pts[i]) sphere(r = groove_r, $fn = 72); translate(pts[i + 1]) sphere(r = groove_r, $fn = 72); }
}
module handle() {
  difference() {
    turned(handle_profile);
    // Finger grooves on the front of the grip.
    // Finger grooves: shallow channels that follow the grip around its front and fade out at both ends.
    for (g = [[29, 15.0], [47, 14.85], [65, 14.2]]) finger_groove(g[0], g[1]);
    // Two fine rings: one near the pommel, one under the collar.
    for (z = [7, 90]) translate([0, 0, z]) rotate_extrude() translate([z > 50 ? 12.25 : 13.45, 0]) circle(r = 0.5);
    // Battery bay from the bottom, with a pointed roof so it prints without supports.
    translate([0, 0, -1]) cylinder(h = bay_top + 1, d = bay_d);
    translate([0, 0, bay_top - 0.01]) cylinder(h = bay_d / 2 - wire_d / 2 + 0.01, d1 = bay_d, d2 = wire_d);
    cylinder(h = 200, d = wire_d);                                                  // wires up to the joint
  }
  // Joint spigot on top of the handle; it disappears inside the shaft's base.
  difference() {
    translate([0, 0, 115 - 0.01]) d_shape(joint_d, joint_len - 0.6);
    cylinder(h = 200, d = wire_d);
  }
}

module shaft() {
  difference() {
    union() {
      turned(shaft_profile);
    }
    translate([0, 0, -0.01]) d_shape(joint_d + 2 * fit, joint_len);                // socket for the handle's spigot
    translate([0, 0, -1]) cylinder(h = shaft_length + 20, d = wire_d);
    translate([0, 0, shaft_length - plug_bore]) cylinder(h = plug_bore + 1, d = plug_d);
  }
}

module tip(lit) {
  difference() {
    union() {
      turned(tip_profile);
      translate([0, 0, -8]) cylinder(h = 8.01, d = plug_d - 2 * fit);              // spigot into the shaft
    }
    if (lit) {
      translate([0, 0, -9]) cylinder(h = 12, d = 3.4);                             // LED legs
      translate([0, 0, 1.5]) cylinder(h = led_len, d = led_d);                     // LED pocket
      translate([0, 0, 0.5]) cylinder(h = 1.1, d = 3.9);                           // LED rim
    }
  }
}

// Fit test kit: the handle's spigot, five short shaft sockets (sizes 1-5, marked with dots),
// and the end of the shaft with its tip bore.
module fit_kit() {
  difference() { union() { cylinder(h = 3, d = 22); translate([0, 0, 3]) d_shape(joint_d, joint_len - 0.6); } cylinder(h = 40, d = wire_d); }
  for (i = [0 : 4]) translate([30 + i * 22, 0, 0]) difference() {
    cylinder(h = 12, d = 19);
    translate([0, 0, -0.01]) d_shape(joint_d + 2 * [0.05, 0.10, 0.15, 0.20, 0.25][i], 13);
    for (k = [0 : i]) rotate([0, 0, 90 + k * 22]) translate([7.6, 0, 11.4]) cylinder(h = 1, d = 1.6);
  }
  translate([0, 24, 0]) difference() { cylinder(h = 30, d = 9.8); translate([0, 0, 30 - plug_bore]) cylinder(h = plug_bore + 1, d = plug_d); translate([0,0,-1]) cylinder(h = 10, d = wire_d); }
}

module assembled() {
  color("#5a3a22") translate([0, 0, -22]) pommel();
  color("#6b4428") handle();
  color("#6b4428") translate([0, 0, 115]) shaft();
  color("#b8f5c0", 0.9) translate([0, 0, 115 + shaft_length]) tip(true);
}

// Print orientation: every part stands upright on its widest flat end.
if (part == "pommel") pommel();
if (part == "handle") handle();
if (part == "shaft") shaft();
if (part == "tip_lit") translate([0, 0, 8]) tip(true);
if (part == "tip_solid") translate([0, 0, 8]) tip(false);
if (part == "assembled") assembled();
if (part == "fit_kit") fit_kit();
