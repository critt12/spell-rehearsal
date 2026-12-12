const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+__dirname+'/cam.y4m'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 810 } });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto('http://127.0.0.1:8765/wand-play.html');
  await p.evaluate(()=>{localStorage.clear()}); await p.reload();
  await p.evaluate(()=>{window.__wp.S.useCam=false}); 
  await p.click('#go',{force:true}); await p.waitForTimeout(800);
  const res=[];
  for(const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')){
    const i=await p.evaluate(L=>window.__wp.LET.findIndex(d=>d.c===L),L);
    await p.evaluate(i=>{window.__wp.S.letter=i;window.__wp.goScene('letters',true)},i); await p.waitForTimeout(300);
    if(L==='A') await p.screenshot({path:'L0-A-start.png'});
    // wrong direction first on stroke 1 (bottom to top) must not progress
    const st=await p.evaluate(()=>window.__wp.letters.strokes.map(s=>s.pts));
    const s0=st[0]; await p.mouse.move(s0[s0.length-1][0],s0[s0.length-1][1]); await p.mouse.down();
    for(let k=s0.length-1;k>=0;k-=2) await p.mouse.move(s0[k][0],s0[k][1]); await p.mouse.up();
    const wrong=await p.evaluate(()=>({si:window.__wp.letters.si,prog:window.__wp.letters.strokes[0].prog}));
    for(let si=0;si<st.length;si++){ const pts=st[si]; await p.mouse.move(pts[0][0],pts[0][1]); await p.mouse.down();
      for(let k=0;k<pts.length;k+=3){ await p.mouse.move(pts[k][0]+6,pts[k][1]-5); await p.waitForTimeout(8);} await p.mouse.move(pts[pts.length-1][0],pts[pts.length-1][1]); await p.waitForTimeout(30); await p.mouse.up();
      if(L==='A'&&si===1) await p.screenshot({path:'L1-A-mid.png'}); }
    await p.waitForTimeout(400);
    const st2=await p.evaluate(()=>window.__wp.letters.state);
    if(L==='A') await p.screenshot({path:'L2-A-done.png'});
    res.push(`${L}: wrong-direction progress=${wrong.prog} (stroke ${wrong.si}), after tracing state=${st2}`);
  }
  console.log(res.join('\n'));
  await p.evaluate(()=>{const S=window.__wp.S;S.letter=12;window.__wp.goScene('letters',true)}); await p.waitForTimeout(500); await p.screenshot({path:'L3-M-start.png'});
  console.log('errors:', errs.join(' | ')||'none');
  await b.close();
})();
