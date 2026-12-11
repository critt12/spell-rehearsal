const { chromium } = require('playwright');
const [y4m, port, shot] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+y4m] });
  const p = await b.newPage({ viewport: { width: 1080, height: 810 } });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/wand-test.html`);
  await p.click('#start');
  // Watch the sweep without pressing anything: the lantern must stay unlit.
  const statuses = new Set();
  for (let i=0;i<14;i++){ await p.waitForTimeout(100); statuses.add(await p.textContent('#status')); }
  const litBefore = (await p.textContent('#status')).includes('lit');
  // Wait until the reticle is on the lantern, then cast with the button.
  let onTarget=false;
  for (let i=0;i<40 && !onTarget;i++){ await p.waitForTimeout(100); const s=await p.textContent('#status'); statuses.add(s); onTarget=s.startsWith('On target'); }
  await p.screenshot({path:shot.replace('.png','-aim.png')});
  await p.tap('#castBtn').catch(()=>p.click('#castBtn'));
  await p.waitForTimeout(200);
  const litAfter = (await p.textContent('#status')).includes('lit');
  await p.screenshot({path:shot});
  console.log((!litBefore?'PASS':'FAIL')+'  fast sweep across lantern without Cast does nothing');
  console.log((onTarget?'PASS':'FAIL')+'  reticle followed tip onto lantern ("On target")');
  console.log((litAfter?'PASS':'FAIL')+'  Cast button while on target lights lantern');
  console.log('statuses seen:', [...statuses].join(' || '), '| errors:', errs.join(' | ')||'none');
  await b.close();
})();
