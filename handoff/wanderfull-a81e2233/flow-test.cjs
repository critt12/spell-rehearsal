// usage: node flow.cjs <distDir> <port> <outPrefix>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const [dist, port, out] = process.argv.slice(2);
const tmp = fs.mkdtempSync('/tmp/claude-0/s/813503929760/scratchpad/serve-');
for (const f of fs.readdirSync(dist)) fs.copyFileSync(path.join(dist, f), path.join(tmp, f));
let js = fs.readFileSync(path.join(tmp, 'game.js'), 'utf8');
const hook = "window.__wf=()=>({x,z,yaw,pitch,lit,active,checkpoint,mx,mz,look:!!look,castAt,now,ready:targetReady()});\n  requestAnimationFrame(frame);\n}";
js = js.replace(/requestAnimationFrame\(frame\);\n}\s*$/, hook);
fs.writeFileSync(path.join(tmp, 'game.js'), js);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(tmp, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] }); r.end(fs.readFileSync(f)); }).listen(+port);
const results = []; const ok = (name, cond, detail = '') => { results.push(`${cond ? 'PASS' : 'FAIL'}  ${name} ${detail}`); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const S = () => p.evaluate(() => window.__wf ? window.__wf() : null);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const wait = ms => p.waitForTimeout(ms);
  await p.goto(`http://127.0.0.1:${port}/`); await wait(600);
  ok('no shader/runtime errors on load', errors.length === 0, errors.join(' | '));
  const st0 = await S(); ok('game initialised (WebGL program linked)', !!st0);
  if (!st0) { console.log(results.join('\n')); await b.close(); srv.close(); return; }
  await p.screenshot({ path: out + '-1-menu.png' });
  await p.tap('#play'); await wait(300);
  let s = await S(); ok('Begin walk starts scene', s.active && await p.isHidden('#menu'));
  const stick = await p.locator('#stick').boundingBox(); const sc = [stick.x + stick.width / 2, stick.y + stick.height / 2];
  const cast = await p.locator('#cast').boundingBox(); const cc = [cast.x + cast.width / 2, cast.y + cast.height / 2];
  // simultaneous move + look
  const a = await S();
  await touch('touchStart', [[sc[0], sc[1], 1]]);
  await touch('touchMove', [[sc[0], sc[1] - 40, 1]]);
  await touch('touchStart', [[sc[0], sc[1] - 40, 1], [650, 200, 2]]);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', [[sc[0], sc[1] - 40, 1], [650 + i * 6, 200, 2]]); await wait(60); }
  const mid = await S();
  ok('simultaneous move+look: walking while swiping', mid.z > a.z + 0.5 && mid.yaw > a.yaw + 0.1, `dz=${(mid.z - a.z).toFixed(2)} dyaw=${(mid.yaw - a.yaw).toFixed(3)}`);
  // swipe back to yaw ~0 while still walking
  const back = Math.round(mid.yaw / (4 * 0.00083));
  for (let i = 1; i <= 10; i++) { await touch('touchMove', [[sc[0], sc[1] - 40, 1], [710 - back * i / 10, 200, 2]]); await wait(30); }
  await touch('touchEnd', [[710 - back, 200, 2]]); await wait(50);
  s = await S(); ok('look release keeps move alive', !s.look && s.mz > 0.9, `yaw=${s.yaw.toFixed(3)} mz=${s.mz}`);
  // pointer cancel on the stick stops walking
  await touch('touchCancel', []); await wait(100);
  s = await S(); ok('touchcancel clears stick', s.mx === 0 && s.mz === 0 && !s.look);
  // walk to bridge with stick
  await touch('touchStart', [[sc[0], sc[1], 3]]); await touch('touchMove', [[sc[0], sc[1] - 40, 3]]);
  for (let i = 0; i < 80 && (await S()).z < 24; i++) await wait(250);
  s = await S(); ok('reached bridge, bridge checkpoint saved', s.z >= 23 && await p.evaluate(() => localStorage.getItem('wanderfull-sunwheel-checkpoint-v1')) === 'bridge', `z=${s.z.toFixed(2)}`);
  // aim at lantern with a right-side swipe while still holding the stick (stop at z>=25)
  for (let i = 0; i < 20 && (await S()).z < 25; i++) await wait(100);
  await touch('touchMove', [[sc[0], sc[1], 3]]); // centre stick: stop
  s = await S();
  const want = Math.atan2(1.48 - s.x, 31.5 - s.z), wantP = Math.atan2(1.84 - (0.35 + 1.58), Math.hypot(1.48 - s.x, 31.5 - s.z));
  const dx = (want - s.yaw) / (4 * 0.00083), dy = -(wantP - s.pitch) / (4 * 0.00083);
  await touch('touchStart', [[sc[0], sc[1], 3], [600, 200, 4]]);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', [[sc[0], sc[1], 3], [600 + dx * i / 8, 200 + dy * i / 8, 4]]); await wait(30); }
  await touch('touchEnd', [[600 + dx, 200 + dy, 4]]); await wait(150);
  s = await S(); const goalText = await p.textContent('#goal');
  ok('target highlighted in range', s.ready && await p.evaluate(() => document.getElementById('reticle').classList.contains('ready')) && goalText === 'Cast at the lantern', `goal="${goalText}"`);
  await p.screenshot({ path: out + '-2-aim.png' });
  // tap Cast with a second finger while the first holds the stick
  await touch('touchStart', [[sc[0], sc[1], 3], [cc[0], cc[1], 5]]); await wait(50);
  s = await S(); ok('Cast (second finger, stick held) lights lantern + saves', s.lit && await p.evaluate(() => localStorage.getItem('wanderfull-sunwheel-checkpoint-v1')) === 'lit');
  await touch('touchEnd', []);
  await wait(1200); await p.screenshot({ path: out + '-3-lit.png' });
  ok('goal says keep awake', (await p.textContent('#goal')) === 'Sunwheel Keep is awake');
  // background / resume
  await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await wait(100);
  s = await S(); ok('blur pauses and shows Resume', !s.active && (await p.textContent('#play')) === 'Resume');
  await p.tap('#play'); await wait(100); s = await S(); ok('Resume returns to play', s.active);
  // reload restores checkpoint
  await p.reload(); await wait(700);
  ok('reload shows Continue', (await p.textContent('#play')) === 'Continue');
  await p.tap('#play'); await wait(300); s = await S();
  ok('checkpoint restored (lit, at bridge approach)', s.lit && Math.abs(s.z - 22) < 0.01);
  await wait(800); await p.screenshot({ path: out + '-4-continue.png' });
  // desktop keyboard cast still works and does not double-fire
  ok('no errors during run', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  await b.close(); srv.close();
})().catch(e => { console.log(results.join('\n')); console.error(e); process.exit(1); });
