const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 810 } });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/wand-play.html'); await p.evaluate(()=>{localStorage.clear()}); await p.reload();
  await p.evaluate(()=>{window.__wp.S.useCam=false;window.__wp.S.mode='free'}); await p.click('#go',{force:true});
  // fruit: swipe through every fruit for 6 s
  await p.evaluate(()=>window.__wp.goScene(1,true)); let sliced=0;
  for(let k=0;k<30;k++){ await p.waitForTimeout(200); const f=await p.evaluate(()=>window.__wp.scene.f.filter(o=>o.y<760).map(o=>({x:o.x,y:o.y})));
    for(const o of f){ await p.mouse.move(o.x-90,o.y-30); await p.mouse.down(); await p.mouse.move(o.x+90,o.y+30,{steps:5}); await p.mouse.up(); }
    if(k===12) await p.screenshot({path:'n1-fruit.png'}); }
  sliced=await p.evaluate(()=>window.__wp.scene.score);
  console.log('fruit sliced:', sliced);
  // blocks: sweep across towers
  await p.evaluate(()=>window.__wp.goScene(2,true)); await p.waitForTimeout(2500); await p.screenshot({path:'n2-blocks-built.png'});
  const before=await p.evaluate(()=>window.__wp.scene.cols.map(c=>c.st.length).join(','));
  await p.mouse.move(100,560); await p.mouse.down(); await p.mouse.move(1000,560,{steps:30}); await p.mouse.up(); await p.waitForTimeout(150); await p.screenshot({path:'n2-blocks-smash.png'});
  const after=await p.evaluate(()=>window.__wp.scene.cols.map(c=>c.st.length).join(','));
  await p.waitForTimeout(4000); const rebuilt=await p.evaluate(()=>window.__wp.scene.cols.map(c=>c.st.length).join(','));
  console.log('blocks per tower before', before, 'after sweep', after, 'later', rebuilt);
  // bubbles
  await p.evaluate(()=>window.__wp.goScene(0,true)); await p.waitForTimeout(1200); await p.screenshot({path:'n0-bubbles.png'});
  console.log('errors:', errs.join(' | ')||'none'); await b.close();
})();
