// Wand follow test: the camera follows the wand tip (a small, very bright spot) and moves a
// reticle. Casting is always the player's own button press; wand movement never triggers it.
import { createWandFollower } from './wand-tracker.js';
const $ = id => document.getElementById(id);
const video = $('cam'), view = $('view'), vctx = view.getContext('2d');
const layer = $('aimLayer'), actx = layer.getContext('2d');
const status = $('status'), stats = $('stats').firstElementChild, castBtn = $('castBtn');
const W = 160, H = 120;
const work = document.createElement('canvas'); work.width = W; work.height = H;
const wctx = work.getContext('2d', { willReadFrequently: true });
let stream = null, facing = 'user', torchOn = false, running = false;
const follower = createWandFollower(W, H);
const lantern = { x: .72, y: .38, r: .07 };
let aim = null, lit = false, litAt = 0, castAt = -1e9;

async function start() {
  stop();
  if (!navigator.mediaDevices?.getUserMedia) { say('This browser cannot open the camera here. It needs Safari over https.', 'warn'); return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  } catch (e) { say('Camera unavailable: ' + (e.name === 'NotAllowedError' ? 'permission was declined.' : e.message), 'warn'); return; }
  video.srcObject = stream;
  await video.play().catch(() => {});
  const caps = stream.getVideoTracks()[0].getCapabilities?.() || {};
  $('torch').hidden = !caps.torch;
  $('flip').disabled = false; castBtn.disabled = false;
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
const onTarget = () => aim && Math.hypot(aim.x - lantern.x, (aim.y - lantern.y) * .75) < lantern.r;
function cast() {
  const t = performance.now();
  if (!running || t - castAt < 150) return;
  castAt = t;
  if (onTarget() && !lit) { lit = true; litAt = t; navigator.vibrate?.(60); }
}
function drawAim(t) {
  const w = layer.width, h = layer.height;
  actx.clearRect(0, 0, w, h);
  const glow = lit ? 1 : onTarget() ? .6 : .25;
  const lx = lantern.x * w, ly = lantern.y * h;
  const g = actx.createRadialGradient(lx, ly, 2, lx, ly, lantern.r * w * (lit ? 2.4 : 1.4));
  g.addColorStop(0, `rgba(255,214,130,${glow})`); g.addColorStop(1, 'rgba(255,214,130,0)');
  actx.fillStyle = g; actx.beginPath(); actx.arc(lx, ly, lantern.r * w * 2.4, 0, 7); actx.fill();
  actx.fillStyle = lit ? '#ffd782' : '#8a6a3a'; actx.fillRect(lx - 9, ly - 13, 18, 26);
  actx.strokeStyle = '#2a2420'; actx.lineWidth = 3; actx.strokeRect(lx - 9, ly - 13, 18, 26);
  if (castAt > t - 300) { actx.strokeStyle = `rgba(255,226,158,${1 - (t - castAt) / 300})`; actx.lineWidth = 4; actx.beginPath(); actx.arc((aim?.x ?? .5) * w, (aim?.y ?? .5) * h, 30 + (t - castAt) / 6, 0, 7); actx.stroke(); }
  if (aim) {
    actx.strokeStyle = onTarget() ? '#ffe29e' : '#ffffff'; actx.lineWidth = 3;
    actx.beginPath(); actx.arc(aim.x * w, aim.y * h, 14, 0, 7); actx.stroke();
    actx.beginPath(); actx.moveTo(aim.x * w - 22, aim.y * h); actx.lineTo(aim.x * w - 8, aim.y * h); actx.moveTo(aim.x * w + 8, aim.y * h); actx.lineTo(aim.x * w + 22, aim.y * h); actx.stroke();
  }
}
function loop() {
  if (!running) return;
  const t = performance.now();
  if (video.readyState >= 2) {
    const mirror = facing === 'user';
    wctx.save(); if (mirror) { wctx.translate(W, 0); wctx.scale(-1, 1); }
    wctx.drawImage(video, 0, 0, W, H); wctx.restore();
    const r = follower.update(wctx.getImageData(0, 0, W, H).data, t, Number($('thresh').value));
    aim = r.aim;
    vctx.drawImage(work, 0, 0, view.width, view.height);
    castBtn.classList.toggle('ready', onTarget() && !lit);
    if (lit) say('The lantern is lit.', 'good');
    else if (r.reason === 'large') say('A bright area is too large to be a wand tip (a lamp or window?). Turn it away or raise the threshold.', 'warn');
    else if (r.trackedRatio > .8) say(onTarget() ? 'On target. Tap Cast.' : 'Wand tip found. Steer the reticle onto the lantern.', 'good');
    else if (r.trackedRatio > .3) say('Tip found intermittently. Move the light closer to the camera lens or dim the room.', 'warn');
    else say('Looking for the wand tip…');
    stats.textContent = `Tracked: ${Math.round(r.trackedRatio * 100)}% · Tip size: ${r.tip ? r.tip.size + ' px' : '–'} · Camera: ${video.videoWidth}×${video.videoHeight} ${facing}`;
  }
  drawAim(t);
  (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(loop) : requestAnimationFrame(loop));
}
$('start').onclick = start;
$('flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; start(); };
$('torch').onclick = toggleTorch;
castBtn.onpointerdown = e => { e.preventDefault(); cast(); };
castBtn.onclick = e => { if (e.detail === 0) cast(); };
window.addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); cast(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && running) { stop(); castBtn.disabled = true; say('Camera paused. Tap Restart camera.'); } });
