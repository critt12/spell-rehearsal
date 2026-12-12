const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+__dirname+'/cam.y4m','--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 810 } });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto('http://127.0.0.1:8765/wand-play.html');
  await p.waitForTimeout(500);
  await p.screenshot({path:'00-start.png'});
  await p.click('#go',{force:true});
  const seen=[]; let last='-'; let tipFrames=0, polls=0, lampTracked=0;
  for(let i=0;i<130;i++){ await p.waitForTimeout(100);
    const s=await p.evaluate(()=>({g:window.__wp.lastGesture,a:window.__wp.camWand.active,x:window.__wp.camWand.x,y:window.__wp.camWand.y,r:window.__wp.T.res,fps:window.__wp.T.fps,err:window.__wp.T.err}));
    polls++; if(s.a){tipFrames++; if(s.r && s.r.x<0.15 && s.r.y<0.2) lampTracked++;}
    if(s.g!==last){seen.push(s.g+'@'+(i/10).toFixed(1)+'s'); last=s.g;}
    if(i===25) await p.screenshot({path:'01-meadow-cam.png'});
    if(i===0) console.log('cam err:', s.err||'none');
  }
  const fps=await p.evaluate(()=>window.__wp.T.fps);
  console.log('gestures seen:', seen.join(', ')||'none');
  console.log('cam fps', fps.toFixed(1), 'tip active polls', tipFrames,'/',polls, 'lamp tracked polls', lampTracked);
  // touch: drag across a puff
  await p.evaluate(()=>window.__wp.goScene(0,true));
  await p.waitForTimeout(300);
  const before=await p.evaluate(()=>window.__wp.S.stars);
  const puffs=await p.evaluate(()=>window.__wp.scene.b.map(q=>({x:q.x,y:q.y})));
  for(const q of puffs){ await p.mouse.move(q.x-60,q.y); await p.mouse.down(); await p.mouse.move(q.x,q.y,{steps:6}); await p.mouse.up(); }
  await p.waitForTimeout(1500);
  await p.waitForTimeout(1500); const after=await p.evaluate(()=>window.__wp.S.stars);
  console.log('touch popped bubbles: stars', before,'->',after);
  const names=['bubbles','fruit','blocks','soccer','race'];
  for(let i=0;i<5;i++){ await p.evaluate(i=>window.__wp.goScene(i,true),i); await p.waitForTimeout(1200);
    if(i===4){ await p.mouse.move(200,300); await p.mouse.down(); for(let k=0;k<40;k++) await p.mouse.move(200+k*15,300+Math.sin(k/4)*120); await p.mouse.up(); }
    await p.screenshot({path:`s${i}-${names[i]}.png`}); }
  await p.evaluate(()=>window.__wp.goScene('night-night',true)); await p.waitForTimeout(1500); await p.screenshot({path:'s5-goodnight.png'});
  // panel
  await p.evaluate(()=>{window.__wp.S.test=true}); await p.evaluate(()=>window.__wp.goScene(1,true)); await p.waitForTimeout(1500); await p.screenshot({path:'s6-testview.png'});
  const g=await p.$('#gear'); const bb=await g.boundingBox(); await p.mouse.move(bb.x+20,bb.y+20); await p.mouse.down(); await p.waitForTimeout(1800); await p.mouse.up();
  await p.waitForTimeout(300); const open=await p.evaluate(()=>!document.getElementById('panel').hidden); await p.screenshot({path:'s7-panel.png'});
  console.log('panel opens on hold:', open);
  console.log('errors:', errs.join(' | ')||'none');
  await b.close();
})();
