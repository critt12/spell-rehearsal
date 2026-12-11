// Follows a self-lit, coloured wand tip (an LED attached to the tip) and scores finished
// strokes against rune templates. Only light of the chosen colour is followed, so a white
// reflection of a lamp or flashlight is ignored.

export const TIP_COLOURS = {
  green: px => px[1] - Math.max(px[0], px[2]),
  blue: px => px[2] - Math.max(px[0], px[1]),
  red: px => px[0] - Math.max(px[1], px[2]),
};

// Finds the tip: pixels that are bright and strongly of the chosen colour.
export function createGlowFollower(W, H) {
  const maxBlob = Math.round(W * H * 0.015);
  const one = [0, 0, 0];
  function find(px, colour, minLevel = 120, minDominance = 45) {
    const dominance = TIP_COLOURS[colour];
    let n = 0, sx = 0, sy = 0;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      one[0] = px[i]; one[1] = px[i + 1]; one[2] = px[i + 2];
      if (Math.max(one[0], one[1], one[2]) >= minLevel && dominance(one) >= minDominance) { n++; sx += x; sy += y; }
    }
    if (!n) return { tip: null, reason: 'none' };
    if (n > maxBlob) return { tip: null, reason: 'large' };
    return { tip: { x: sx / n / W, y: sy / n / H, size: n }, reason: '' };
  }
  return { find };
}

// Splits the followed positions into strokes. A stroke starts when the tip moves and ends
// when it rests (or disappears) for `restMs`.
export function createStrokeRecorder({ startSpeed = .5, restSpeed = .12, restMs = 350, minLength = .45 } = {}) {
  let stroke = null, last = null, restSince = 0;
  function update(tip, t) {
    let done = null;
    if (tip && last) {
      const dt = Math.max(1, t - last.t) / 1000;
      const speed = Math.hypot(tip.x - last.x, tip.y - last.y) / dt;   // frame-widths per second
      if (!stroke && speed > startSpeed) { stroke = [[last.x, last.y], [tip.x, tip.y]]; restSince = 0; }
      else if (stroke) {
        stroke.push([tip.x, tip.y]);
        if (speed < restSpeed) { restSince ||= t; if (t - restSince > restMs) done = finish(); }
        else restSince = 0;
      }
    } else if (!tip && stroke && last && t - last.t > restMs) done = finish();
    if (tip) last = { x: tip.x, y: tip.y, t };
    return { done, drawing: !!stroke, points: stroke };
  }
  function finish() {
    const s = stroke; stroke = null; restSince = 0;
    return pathLength(s) >= minLength && s.length >= 8 ? s : null;
  }
  return { update };
}

// ---- Rune scoring: resample, normalise position and size, then compare point by point ----
const N = 48;
function pathLength(p) { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return d; }
function resample(points) {
  const p = points.map(q => [...q]), step = pathLength(p) / (N - 1), out = [p[0]];
  let acc = 0;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (acc + d >= step && d > 0) {
      const k = (step - acc) / d, q = [p[i - 1][0] + k * (p[i][0] - p[i - 1][0]), p[i - 1][1] + k * (p[i][1] - p[i - 1][1])];
      out.push(q); p.splice(i, 0, q); acc = 0;
    } else acc += d;
  }
  while (out.length < N) out.push(p[p.length - 1]);
  return out.slice(0, N);
}
function normalise(points) {
  const r = resample(points);
  const xs = r.map(q => q[0]), ys = r.map(q => q[1]);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
  const cx = xs.reduce((a, b) => a + b) / N, cy = ys.reduce((a, b) => a + b) / N;
  return r.map(([x, y]) => [(x - cx) / size, (y - cy) / size]);
}
function shapeDistance(a, b) { let d = 0; for (let i = 0; i < N; i++) d += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); return d / N; }

// Original Wanderfull runes, drawn as seen on screen (y grows downward).
const circle = Array.from({ length: 33 }, (_, i) => [Math.sin(i / 32 * 2 * Math.PI), -Math.cos(i / 32 * 2 * Math.PI)]);   // clockwise from the top
export const RUNES = {
  kindle: { name: 'Kindle', hint: 'a clockwise circle, starting at the top', shape: circle },
  spark: { name: 'Spark', hint: 'a zigzag: right, down-left, right', shape: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  rise: { name: 'Rise', hint: 'a peak: up-right, then down-right', shape: [[0, 1], [.5, 0], [1, 1]] },
};
const templates = Object.fromEntries(Object.entries(RUNES).map(([k, r]) => [k, normalise(r.shape)]));

// Returns every rune's score (0–100) and the best match. Both drawing directions are tried
// for open shapes; the circle must be drawn clockwise.
export function scoreStroke(points) {
  const s = normalise(points), rev = normalise([...points].reverse());
  const scores = {};
  for (const [k, tpl] of Object.entries(templates)) {
    const d = k === 'kindle' ? shapeDistance(s, tpl) : Math.min(shapeDistance(s, tpl), shapeDistance(rev, tpl));
    scores[k] = Math.max(0, Math.round(100 * (1 - d / .35)));
  }
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return { scores, best: best[0], score: best[1] };
}
