// Wand camera test: finds a small, very bright spot (a retroreflective wand tip lit by a
// light beside the lens) in the camera image, follows it, and reports a quick flick as a cast.
import { createWandTracker } from './wand-tracker.js';
const $ = id => document.getElementById(id);
const video = $('cam'), view = $('view'), ctx = view.getContext('2d');
const status = $('status'), stats = $('stats').firstElementChild;
const W = 160, H = 120;
const work = document.createElement('canvas'); work.width = W; work.height = H;
const wctx = work.getContext('2d', { willReadFrequently: true });
let stream = null, facing = 'user', torchOn = false, running = false;
const tracker = createWandTracker(W, H);
const trail = [];

async function start() {
  stop();
  if (!navigator.mediaDevices?.getUserMedia) { say('This browser cannot open the camera here. It needs Safari over https.', 'warn'); return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  } catch (e) { say('Camera unavailable: ' + (e.name === 'NotAllowedError' ? 'permission was declined.' : e.message), 'warn'); return; }
  video.srcObject = stream;
  await video.play().catch(() => {});
  const track = stream.getVideoTracks()[0];
  const caps = track.getCapabilities?.() || {};
  $('torch').hidden = !caps.torch;
  $('flip').disabled = false;
  $('flip').textContent = facing === 'user' ? 'Use rear camera' : 'Use front camera';
  $('start').textContent = 'Restart camera';
  running = true;
  say('Looking for the wand tip…');
  loop();
}
function stop() { running = false; stream?.getTracks().forEach(t => t.stop()); stream = null; torchOn = false; $('torch').textContent = 'Torch on'; }
function say(text, cls = '') { status.textContent = text; status.className = 'status ' + cls; }
async function toggleTorch() {
  const track = stream?.getVideoTracks()[0]; if (!track) return;
  try { await track.applyConstraints({ advanced: [{ torch: !torchOn }] }); torchOn = !torchOn; $('torch').textContent = torchOn ? 'Torch off' : 'Torch on'; }
  catch { say('This camera does not allow torch control from the browser.', 'warn'); }
}
function loop() {
  if (!running) return;
  if (video.readyState >= 2) {
    const mirror = facing === 'user';
    wctx.save(); if (mirror) { wctx.translate(W, 0); wctx.scale(-1, 1); }
    wctx.drawImage(video, 0, 0, W, H); wctx.restore();
    const img = wctx.getImageData(0, 0, W, H);
    const r = tracker.update(img.data, performance.now(), Number($('thresh').value));
    ctx.drawImage(work, 0, 0, view.width, view.height);
    const sx = view.width / W, sy = view.height / H;
    if (r.tip) { trail.push([r.tip.x * sx, r.tip.y * sy]); if (trail.length > 24) trail.shift(); }
    else if (trail.length) trail.shift();
    ctx.strokeStyle = '#ffd782'; ctx.lineWidth = 3; ctx.beginPath();
    trail.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    if (r.tip) { ctx.beginPath(); ctx.arc(r.tip.x * sx, r.tip.y * sy, 10, 0, 7); ctx.strokeStyle = '#9be39b'; ctx.stroke(); }
    if (r.cast) { say('Cast!', 'good cast'); navigator.vibrate?.(60); }
    else if (!status.classList.contains('cast') || performance.now() - r.lastCast > 700) {
      if (r.reason === 'large') say('A bright area is too large to be a wand tip (a lamp or window?). Turn it away or raise the threshold.', 'warn');
      else if (r.trackedRatio > .8) say('Wand tip found. Flick the wand to test a cast.', 'good');
      else if (r.trackedRatio > .3) say('Tip found intermittently. Move the light closer to the camera lens or dim the room.', 'warn');
      else say('Looking for the wand tip…');
    }
    stats.textContent = `Tracked: ${Math.round(r.trackedRatio * 100)}% · Tip size: ${r.tip ? r.tip.size + ' px' : '–'} · Camera: ${video.videoWidth}×${video.videoHeight} ${facing}`;
  }
  (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(loop) : requestAnimationFrame(loop));
}
$('start').onclick = start;
$('flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; start(); };
$('torch').onclick = toggleTorch;
document.addEventListener('visibilitychange', () => { if (document.hidden && running) { stop(); say('Camera paused. Tap Restart camera.'); $('start').textContent = 'Restart camera'; } });
window.__wandTest = { tracker };
