const { chromium } = require('playwright');
const [y4m, port, shot] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+y4m] });
  const p = await b.newPage({ viewport: { width: 1080, height: 810 } });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/wand-runes.html`);
  await p.click('#start');
  const statuses=[]; let shotTaken=false;
  for (let i=0;i<60;i++){ await p.waitForTimeout(100); const s=await p.textContent('#status'); if(statuses[statuses.length-1]!==s) statuses.push(s); if(!shotTaken && s.includes('cast.')){ await p.waitForTimeout(150); await p.screenshot({path:shot}); shotTaken=true; } }
  if(!shotTaken) await p.screenshot({path:shot});
  console.log('  status sequence:', statuses.join(' -> '));
  console.log('  errors:', errs.join(' | ')||'none');
  await b.close();
})();
