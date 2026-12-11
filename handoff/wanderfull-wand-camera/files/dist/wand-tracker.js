// Bright-spot tracker shared by the wand test page (and later the game).
// Input: RGBA pixels at a small resolution. Output: tip position, tracking ratio, and flick casts.
export function createWandTracker(W, H) {
  const history = [];          // recent {t, x, y} tip samples
  const seen = [];             // recent {t, found}
  let lastCast = -1e9;
  const maxBlob = Math.round(W * H * 0.012);   // bigger than ~1% of the frame is a lamp, not a tip
  function update(px, t, threshold) {
    let max = 0;
    for (let i = 0; i < px.length; i += 4) { const l = (px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10; if (l > max) max = l; }
    const cut = Math.max(threshold, max - 18);
    let n = 0, sx = 0, sy = 0;
    if (max >= threshold) {
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
        const l = (px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10;
        if (l >= cut) { n++; sx += x; sy += y; }
      }
    }
    let tip = null, reason = n ? '' : 'none';
    if (n > maxBlob) reason = 'large';
    else if (n) tip = { x: sx / n, y: sy / n, size: n };
    seen.push({ t, found: !!tip }); while (seen.length && t - seen[0].t > 2000) seen.shift();
    const trackedRatio = seen.filter(s => s.found).length / Math.max(1, seen.length);
    let cast = false;
    if (tip) {
      history.push({ t, x: tip.x, y: tip.y });
      while (history.length && t - history[0].t > 350) history.shift();
      // A flick: the tip travels at least a third of the frame width within 350 ms.
      let span = 0;
      for (const h of history) span = Math.max(span, Math.hypot(h.x - tip.x, h.y - tip.y));
      if (span > W / 3 && t - lastCast > 700) { cast = true; lastCast = t; history.length = 0; }
    } else if (history.length && t - history[history.length - 1].t > 200) history.length = 0;
    return { tip, trackedRatio, cast, reason, lastCast };
  }
  return { update };
}
