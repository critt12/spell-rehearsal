// Wand rune test: follows a self-lit coloured tip, records each stroke, waits briefly,
// scores the stroke against the runes, and casts the rune when the score passes.
import { createGlowFollower, createStrokeRecorder, scoreStroke, RUNES } from './wand-glow.js';
const $ = id => document.getElementById(id);
const video = $('cam'), view = $('view'), vctx = view.getContext('2d');
const fx = $('fx'), fctx = fx.getContext('2d');
const W = 160, H = 120, SCORE_DELAY = 450;
const work = document.createElement('canvas'); work.width = W; work.height = H;
const wctx = work.getContext('2d', { willReadFrequently: true });
const follower = createGlowFollower(W, H);
const recorder = createStrokeRecorder();
let stream = null, facing = 'user', running = false, aim = null;
let pending = null;              // {points, at}: a finished stroke waiting to be scored
let lastStroke = null, lastResult = null;
const effects = { kindle: 0, spark: 0, rise: 0 };   // time each rune was last cast
let lanternLit = false;
const seen = [];

$('runeList').innerHTML = Object.values(RUNES).map(r => `<b>${r.name}</b>: ${r.hint}`).join('<br>');
renderScores(null);

async function start() {
  stop();
  if (!navigator.mediaDevices?.getUserMedia) { say('This browser cannot open the camera here. It needs Safari over https.', 'warn'); return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  } catch (e) { say('Camera unavailable: ' + (e.name === 'NotAllowedError' ? 'permission was declined.' : e.message), 'warn'); return; }
  video.srcObject = stream;
  await video.play().catch(() => {});
  $('flip').disabled = false;
  $('flip').textContent = facing === 'user' ? 'Use rear camera' : 'Use front camera';
  $('start').textContent = 'Restart camera';
  running = true;
  say('Looking for the glowing tip…');
  loop();
}
function stop() { running = false; stream?.getTracks().forEach(t => t.stop()); stream = null; }
function say(text, cls = '') { const s = $('status'); s.textContent = text; s.className = 'status ' + cls; }
function renderScores(result) {
  $('scores').innerHTML = Object.entries(RUNES).map(([k, r]) => {
    const v = result ? result.scores[k] : 0;
    return `<span>${r.name}</span><meter min="0" max="100" low="40" high="${$('pass').value}" optimum="100" value="${v}"></meter><span>${result ? v : '–'}</span>`;
  }).join('');
}
function cast(rune, t) {
  effects[rune] = t;
  if (rune === 'kindle') lanternLit = true;
  navigator.vibrate?.(rune === 'spark' ? [30, 40, 30] : 60);
}

function drawFx(t) {
  const w = fx.width, h = fx.height;
  fctx.clearRect(0, 0, w, h);
  // Lantern
  const lx = w * .82, ly = h * .2, glow = lanternLit ? 1 : .2;
  const g = fctx.createRadialGradient(lx, ly, 2, lx, ly, lanternLit ? 120 : 50);
  g.addColorStop(0, `rgba(255,214,130,${glow})`); g.addColorStop(1, 'rgba(255,214,130,0)');
  fctx.fillStyle = g; fctx.beginPath(); fctx.arc(lx, ly, 120, 0, 7); fctx.fill();
  fctx.fillStyle = lanternLit ? '#ffd782' : '#8a6a3a'; fctx.fillRect(lx - 10, ly - 14, 20, 28);
  // Spark burst
  const sp = (t - effects.spark) / 700;
  if (sp >= 0 && sp < 1) for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.283, r = 30 + sp * 160;
    fctx.fillStyle = `rgba(255,236,170,${1 - sp})`; fctx.beginPath(); fctx.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 4, 0, 7); fctx.fill();
  }
  // Rise column
  const rs = (t - effects.rise) / 1200;
  if (rs >= 0 && rs < 1) { fctx.fillStyle = `rgba(255,226,158,${.5 * (1 - rs)})`; fctx.fillRect(w / 2 - 30, h * (1 - rs), 60, h * rs); }
  // Stroke being drawn, or the last scored stroke
  const pts = recorder.current || (pending?.points) || (t - (lastResult?.at ?? -1e9) < 1500 ? lastStroke : null);
  if (pts && pts.length > 1) {
    fctx.strokeStyle = pending ? '#ffffff' : '#ffd782'; fctx.lineWidth = 4; fctx.lineJoin = 'round'; fctx.beginPath();
    pts.forEach(([x, y], i) => i ? fctx.lineTo(x * w, y * h) : fctx.moveTo(x * w, y * h)); fctx.stroke();
  }
  if (aim) { fctx.strokeStyle = '#9be39b'; fctx.lineWidth = 3; fctx.beginPath(); fctx.arc(aim.x * w, aim.y * h, 10, 0, 7); fctx.stroke(); }
}

function loop() {
  if (!running) return;
  const t = performance.now();
  if (video.readyState >= 2) {
    const mirror = facing === 'user';
    wctx.save(); if (mirror) { wctx.translate(W, 0); wctx.scale(-1, 1); }
    wctx.drawImage(video, 0, 0, W, H); wctx.restore();
    const r = follower.find(wctx.getImageData(0, 0, W, H).data, $('colour').value);
    aim = r.tip;
    vctx.drawImage(work, 0, 0, view.width, view.height);
    seen.push({ t, found: !!r.tip }); while (seen.length && t - seen[0].t > 2000) seen.shift();
    const tracked = seen.filter(s => s.found).length / seen.length;
    const rec = recorder.update(r.tip, t);
    recorder.current = rec.points;
    if (rec.done && !pending) pending = { points: rec.done, at: t };
    if (pending && t - pending.at >= SCORE_DELAY) {
      const result = scoreStroke(pending.points.map(([x, y]) => [x * W / H, y]));   // true proportions
      lastStroke = pending.points; lastResult = { ...result, at: t }; pending = null;
      renderScores(result);
      const pass = Number($('pass').value);
      if (result.score >= pass) { cast(result.best, t); say(`${RUNES[result.best].name} cast. Score ${result.score}.`, 'good'); }
      else say(`No rune matched well enough (best: ${RUNES[result.best].name}, ${result.score}). Try again.`, 'warn');
    } else if (pending) say('Scoring…');
    else if (rec.drawing) say('Drawing… hold still to finish.');
    else if (t - (lastResult?.at ?? -1e9) > 2000) {
      if (r.reason === 'large') say('A large area of that colour is in view. Turn it away or pick another tip colour.', 'warn');
      else if (tracked > .8) say('Tip found. Draw a rune, then hold still.', 'good');
      else if (tracked > .3) say('Tip found intermittently. Dim the room or move closer.', 'warn');
      else say('Looking for the glowing tip…');
    }
    $('stats').textContent = `Tracked: ${Math.round(tracked * 100)}% · Camera: ${video.videoWidth}×${video.videoHeight} ${facing}`;
  }
  drawFx(t);
  (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(loop) : requestAnimationFrame(loop));
}
$('start').onclick = start;
$('flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; start(); };
$('pass').oninput = () => renderScores(lastResult);
document.addEventListener('visibilitychange', () => { if (document.hidden && running) { stop(); say('Camera paused. Tap Restart camera.'); } });
