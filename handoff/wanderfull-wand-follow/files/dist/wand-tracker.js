// Bright-spot follower for the wand follow test.
// It only reports where the brightest small spot is. It does not record paths,
// recognise gestures or trigger anything: actions come from the player's own input.
export function createWandFollower(W, H) {
  const seen = [];             // recent {t, found} for the tracking ratio
  let smooth = null;           // smoothed tip position, 0..1 in each axis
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
    else if (n) tip = { x: sx / n / W, y: sy / n / H, size: n };
    if (tip) smooth = smooth ? { x: smooth.x + (tip.x - smooth.x) * .45, y: smooth.y + (tip.y - smooth.y) * .45 } : { x: tip.x, y: tip.y };
    seen.push({ t, found: !!tip }); while (seen.length && t - seen[0].t > 2000) seen.shift();
    const trackedRatio = seen.filter(s => s.found).length / Math.max(1, seen.length);
    return { tip, aim: tip ? { ...smooth } : null, trackedRatio, reason };
  }
  return { update };
}
