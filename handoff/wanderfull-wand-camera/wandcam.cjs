const { chromium } = require('playwright');
const [y4m, port, shot] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+y4m] });
  const p = await b.newPage({ viewport: { width: 1080, height: 810 } });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto(`http://127.0.0.1:${port}/wand-test.html`);
  await p.click('#start');
  const seen = new Set(); let maxTracked = 0;
  for (let i=0;i<40;i++){ await p.waitForTimeout(150); seen.add(await p.textContent('#status')); const s=await p.textContent('#stats'); const m=s.match(/Tracked: (\d+)%/); if(m) maxTracked=Math.max(maxTracked,+m[1]); }
  await p.screenshot({path:shot});
  console.log('statuses:', [...seen].join(' || '));
  console.log('max tracked %:', maxTracked, '| errors:', errs.join(' | ') || 'none');
  await b.close();
})();
