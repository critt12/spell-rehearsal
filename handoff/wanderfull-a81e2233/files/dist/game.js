const byId = id => document.getElementById(id);
const canvas = byId('world');
const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
const play = byId('play');

if (gl) {
  startGame(gl);
} else {
  byId('intro').textContent = 'This device could not start the 3D renderer. Try reopening the page in Safari.';
  play.disabled = true;
}

function startGame(gl) {
  const vertex = `
    attribute vec3 p, color;
    uniform vec3 eye, right, up, forward, pivot;
    uniform vec2 turn;
    uniform float aspect;
    uniform mediump float viewModel;
    varying vec3 tint, position;
    varying float depth;
    void main(){
      vec3 v=p-pivot;
      vec3 w=pivot+vec3(v.x*turn.x-v.y*turn.y,v.x*turn.y+v.y*turn.x,v.z);
      vec3 d=w-eye;
      vec3 camera=mix(vec3(dot(d,right),dot(d,up),dot(d,forward)),p,viewModel);
      depth=camera.z;
      position=w;
      tint=color;
      gl_Position=vec4(camera.x*1.40/aspect,camera.y*1.40,depth*1.0003-.12,depth);
    }`;
  const fragment = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 tint,position;
    varying float depth;
    uniform vec3 fog;
    uniform float time, water, flash;
    uniform mediump float viewModel;
    void main(){
      vec3 c=tint;
      float grain=sin(position.x*63.0+sin(position.z*46.0))*sin(position.y*51.0+position.z*43.0)*.023;
      c+=grain;
      c+=water*(.036*sin(8.0*position.z+sin(position.x*.9)+time*3.0)+.025*sin(6.0*position.x-time*1.5));
      c+=flash*vec3(.50,.30,.1);
      gl_FragColor=vec4(mix(c,fog,(1.0-viewModel)*smoothstep(23.0,145.0,depth)*.86),1.);
    }`;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = Object.fromEntries('eye right up forward pivot turn aspect viewModel fog time water flash'.split(' ').map(name => [name, gl.getUniformLocation(program,name)]));
  const positionAttribute = gl.getAttribLocation(program,'p');
  const colorAttribute = gl.getAttribLocation(program,'color');
  gl.enableVertexAttribArray(positionAttribute);
  gl.enableVertexAttribArray(colorAttribute);
  gl.enable(gl.DEPTH_TEST);

  let vertices = [];
  let seed = 87;
  function random() {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function face(a,b,c,color) {
    for (const corner of [a,b,c]) vertices.push(...corner,...color);
  }
  function quad(a,b,c,d,color) {
    face(a,b,c,color);
    face(a,c,d,color);
  }
  function shade(color, factor) { return color.map(channel => channel*factor); }
  function box(x,y,z,w,h,d,color) {
    const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;
    quad([a,t,l],[b,t,l],[b,t,r],[a,t,r],shade(color,1.12));
    quad([a,y,l],[b,y,l],[b,t,l],[a,t,l],shade(color,1.02));
    quad([a,y,r],[b,y,r],[b,t,r],[a,t,r],shade(color,.79));
    quad([a,y,l],[a,y,r],[a,t,r],[a,t,l],shade(color,.78));
    quad([b,y,l],[b,y,r],[b,t,r],[b,t,l],shade(color,.92));
    quad([a,y,l],[b,y,l],[b,y,r],[a,y,r],shade(color,.68));
  }
  function cone(x,y,z,r,h,n,color, lean=0) {
    for (let i=0;i<n;i++) {
      const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
      face([x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x+lean,y+h,z],shade(color,.80+.30*(.5+.5*Math.cos(a))));
    }
  }
  function mesh() {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    const result={buffer,count:vertices.length/6};
    vertices=[];
    return result;
  }

  const stone=[.55,.45,.33], iron=[.22,.19,.16], ochre=[.62,.36,.13];
  const bridgeStart=23, bridgeEnd=39, gate=55;
  function ground(z) {
    if (z < bridgeStart) return Math.max(.35, 2.15-z*.08);
    if (z < bridgeEnd) return .35;
    return .35+(z-bridgeEnd)*.08;
  }
  function land(x,z) {
    const slope=Math.min(1,Math.max(0,(Math.abs(x)-3.2)/7));
    return ground(z)+slope*(Math.sin(x*.49+z*.25)*1.2+Math.cos(z*.38)*.6+.31);
  }
  for (let z=-8;z<78;z++) {
    if (z>=bridgeStart && z<bridgeEnd) continue;
    for (let x=-31;x<31;x++) {
      const path=Math.abs(x+.5)<2.5;
      quad([x,land(x,z),z],[x+1,land(x+1,z),z],[x+1,land(x+1,z+1),z+1],[x,land(x,z+1),z+1],
        shade(path?[.48,.37,.26]:[.24,.33,.23],.86+random()*.25));
    }
  }
  for(let i=0;i<25;i++) {
    const x=(i-12)*9, z=81+random()*29, h=13+random()*32, r=11+random()*12;
    cone(x,-5,z,r,h,5,[.35,.42,.44],(random()-.5)*12);
    cone(x,h*.68-5,z,r*.32,h*.32,5,[.76,.76,.69]);
  }
  for(let i=0;i<220;i++) {
    const x=(random()-.5)*65, z=random()*77-6;
    if(Math.abs(x)<4 || (z>=23 && z<39) || (z>47 && Math.abs(x)<16)) continue;
    const y=land(x,z),h=1.2+random()*4.2;
    box(x,y,z,.14,h*.55,.14,iron);
    cone(x,y+h*.2,z,h*.32,h*.83,6,[.16,.29,.22]);
    cone(x,y+h*.51,z,h*.23,h*.68,6,[.19,.34,.25]);
  }
  for(let z=bridgeStart;z<bridgeEnd;z+=.31) {
    box(0,.18,z,4.95,.17,.295,shade([.48,.32,.19],.87+random()*.22));
  }
  for(const x of [-2.5,2.5]) {
    box(x,1.03,31,.19,.16,16.1,stone);
    for(let z=23;z<40;z+=2) box(x,.26,z,.3,.93,.3,stone);
  }
  for(const z of [25,31,37]) box(0,-1.8,z,4.75,2.04,.86,stone);
  for(const x of [-5,5,-12,12]) {
    const h=Math.abs(x)===5?11:8;
    box(x,1.25,gate,5,h,6,stone);
    box(x,h+1.25,gate,5.36,.32,6.36,shade(stone,1.1));
    for(let i=-2;i<=2;i++) {
      for (const z of [gate-2.85,gate+2.85]) box(x+i,h+1.55,z,.55,.65,.48,stone);
    }
    for(let y=2;y<h+1;y+=.45) {
      for(let i=0;i<7;i++) {
        const offset=(Math.round(y/.45)%2)*.15;
        box(x-2.18+i*.68+offset,y,gate-3.016,.64,.405,.035,shade(stone,.89+random()*.23));
      }
    }
    for(const y of [5.2,8]) if(y<h) {
      box(x,y,gate-3.06,.46,1.23,.06,iron);
      box(x,y-.15,gate-3.10,.74,.17,.3,stone);
    }
  }
  box(0,8,gate,5.4,1.7,5.8,stone);
  box(0,1.5,gate+1,5.25,6.6,.25,[.14,.15,.13]);
  for(const x of [-2.65,2.65]) {
    box(x,1.5,gate-3.18,.49,5.9,1,stone);
    box(x*.75,8.8,gate-3.48,.45,1.55,.57,ochre);
  }
  const lantern=[1.48,1.84,31.5], wheelCenter=[0,11.15,51.22];
  box(lantern[0],.35,lantern[2],.15,2,.15,iron);
  box(lantern[0],1.59,lantern[2],.38,.08,.38,iron);
  box(lantern[0],2.06,lantern[2],.42,.13,.42,iron);
  const landscape=mesh();

  quad([-38,-1.16,23],[38,-1.16,23],[38,-1.16,39],[-38,-1.16,39],[.22,.44,.48]);
  const river=mesh();
  box(lantern[0],1.67,lantern[2],.30,.39,.30,[.72,.38,.095]);
  const flame=mesh();

  for(let i=0;i<48;i++) {
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
    function point(angle,radius) {
      return [wheelCenter[0]+radius*Math.cos(angle),wheelCenter[1]+radius*Math.sin(angle),wheelCenter[2]];
    }
    quad(point(a,2.12),point(b,2.12),point(b,2.35),point(a,2.35),shade(ochre,1.17));
    if(i%4===0) {
      quad(point(a,.32),point(a-.025,2.15),point(a+.09,2.15),point(a+.28,.32),shade(ochre,1.32));
    }
    quad(point(a,.07),point(b,.07),point(b,.47),point(a,.47),shade(ochre,1.5));
  }
  const wheel=mesh();
  face([.415,-.42,.70],[.51,-.42,.74],[.12,-.10,1.05],[.49,.27,.13]);
  face([.415,-.42,.70],[.12,-.10,1.05],[.422,-.46,.77],[.25,.12,.06]);
  quad([.35,-.35,.76],[.41,-.35,.76],[.392,-.331,.80],[.331,-.331,.80],[.70,.47,.21]);
  const wand=mesh();

  const storageKey='wanderfull-sunwheel-checkpoint-v1';
  function readCheckpoint() {
    try { return ['bridge','lit'].includes(localStorage.getItem(storageKey)) ? localStorage.getItem(storageKey) : ''; }
    catch { return ''; }
  }
  let checkpoint=readCheckpoint(), active=false, lit=checkpoint==='lit';
  let x=0,z=checkpoint?22:0,yaw=0,pitch=.035,castAt=-10,last=0,now=0;
  if(checkpoint) play.textContent='Continue';
  function save(next) {
    checkpoint=next;
    try { localStorage.setItem(storageKey,next); } catch { /* Play remains available in private or restricted storage. */ }
  }

  const goal=byId('goal'), reticle=byId('reticle'), cast=byId('cast'), stick=byId('stick');
  const keys=new Set();
  let move=null, look=null, mx=0,mz=0;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function toggle(playing) {
    active=playing;
    byId('menu').hidden=playing;
    for(const control of [reticle,cast,stick,byId('pause')]) control.hidden=!playing;
    if(!playing) {
      goal.textContent='';
      keys.clear();
      look=null;
      clearMove();
      play.textContent='Resume';
    }
  }
  play.onclick=()=>toggle(true);
  byId('pause').onclick=()=>toggle(false);
  window.addEventListener('blur',()=>{if(active) toggle(false);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && active) toggle(false);});
  const controls=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Escape'];
  window.addEventListener('keydown',event=>{
    if(!active || !controls.includes(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
    if(event.code==='Escape') toggle(false);
    if(event.code==='Space' && !event.repeat) fire();
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  function clearMove() {
    move=null; mx=0; mz=0;
    stick.firstElementChild.style.transform='';
  }
  function stickMove(event) {
    const rect=stick.getBoundingClientRect();
    mx=clamp((event.clientX-rect.left-rect.width/2)/30,-1,1);
    mz=clamp((rect.top+rect.height/2-event.clientY)/30,-1,1);
    stick.firstElementChild.style.transform='translate('+mx*22+'px,'+(-mz*22)+'px)';
  }
  stick.onpointerdown=event=>{
    if(!active || move!==null) return;
    move=event.pointerId;
    stick.setPointerCapture(move);
    stickMove(event);
  };
  stick.onpointermove=event=>{if(event.pointerId===move) stickMove(event);};
  stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=event=>{if(event.pointerId===move) clearMove();};
  const lookZone=byId('look');
  lookZone.onpointerdown=event=>{
    if(!active || look || event.clientX<innerWidth*.42 && event.pointerType!=='mouse') return;
    look={id:event.pointerId,x:event.clientX,y:event.clientY};
    lookZone.setPointerCapture(look.id);
  };
  lookZone.onpointermove=event=>{
    if(!look || look.id!==event.pointerId) return;
    const sensitivity=Number(byId('sensitivity').value)*.00083;
    yaw+=(event.clientX-look.x)*sensitivity;
    pitch=clamp(pitch-(event.clientY-look.y)*sensitivity,-1.1,1.1);
    look.x=event.clientX; look.y=event.clientY;
  };
  lookZone.onlostpointercapture=lookZone.onpointercancel=lookZone.onpointerup=event=>{if(look?.id===event.pointerId) look=null;};
  cast.onpointerdown=event=>{
    if(event.pointerType==='mouse' && event.button!==0) return;
    event.preventDefault();
    fire();
  };
  cast.onclick=event=>{if(event.detail===0) fire();};
  function forward() {
    return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  }
  function targetReady() {
    const delta=[lantern[0]-x,lantern[1]-(ground(z)+1.58),lantern[2]-z];
    const distance=Math.hypot(...delta);
    const f=forward();
    return distance<10 && distance>.02 && delta.reduce((sum,value,index)=>sum+value*f[index],0)/distance>.94;
  }
  function fire() {
    if(!active || now-castAt<.15) return;
    castAt=now;
    if(!lit && targetReady()) {
      lit=true;
      save('lit');
    }
  }

  function draw(model,angle=0,pivot=[0,0,0],water=0,flash=0,viewModel=0) {
    gl.bindBuffer(gl.ARRAY_BUFFER,model.buffer);
    gl.vertexAttribPointer(positionAttribute,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(colorAttribute,3,gl.FLOAT,false,24,12);
    gl.uniform3fv(uniform.pivot,pivot);
    gl.uniform2f(uniform.turn,Math.cos(angle),Math.sin(angle));
    gl.uniform1f(uniform.water,water);
    gl.uniform1f(uniform.flash,flash);
    gl.uniform1f(uniform.viewModel,viewModel);
    gl.drawArrays(gl.TRIANGLES,0,model.count);
  }
  function frame(ms) {
    now=ms*.001;
    const dt=Math.min(.05,now-last);
    last=now;
    if(active) {
      yaw+=(keys.has('ArrowRight')-keys.has('ArrowLeft'))*dt*1.7;
      pitch=clamp(pitch+(keys.has('ArrowUp')-keys.has('ArrowDown'))*dt*1.35,-1.1,1.1);
      const side=clamp(mx+keys.has('KeyD')-keys.has('KeyA'),-1,1);
      const ahead=clamp(mz+keys.has('KeyW')-keys.has('KeyS'),-1,1);
      const step=dt*3.2/Math.max(1,Math.hypot(side,ahead));
      const newZ=clamp(z+step*(ahead*Math.cos(yaw)-side*Math.sin(yaw)),-3,49.5);
      const span=(newZ>=23 && newZ<=39 || z>=23 && z<=39)?2.17:3.1;
      x=clamp(x+step*(side*Math.cos(yaw)+ahead*Math.sin(yaw)),-span,span);
      z=newZ;
      if(!checkpoint && z>=21) save('bridge');
      const ready=targetReady() && !lit;
      reticle.classList.toggle('ready',ready);
      cast.classList.toggle('ready',ready);
      const message=lit?'Sunwheel Keep is awake':ready?'Cast at the lantern':'Follow the trail to the bridge';
      if(goal.textContent!==message) goal.textContent=message;
    }
    const scale=Math.min(devicePixelRatio||1,1.35,1450/Math.max(canvas.clientWidth,1));
    const w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
    if(canvas.width!==w || canvas.height!==h) {
      canvas.width=w; canvas.height=h; gl.viewport(0,0,w,h);
    }
    const f=forward();
    const fog=[.68,.73,.71];
    gl.clearColor(.61,.70,.74,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uniform.eye,[x,ground(z)+1.58,z]);
    gl.uniform3fv(uniform.forward,f);
    gl.uniform3fv(uniform.right,[Math.cos(yaw),0,-Math.sin(yaw)]);
    gl.uniform3fv(uniform.up,[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)]);
    gl.uniform3fv(uniform.fog,fog);
    gl.uniform1f(uniform.aspect,w/h);
    gl.uniform1f(uniform.time,now%(4*Math.PI));
    draw(landscape);
    draw(river,0,undefined,1);
    draw(flame,0,undefined,0,lit?.65:0);
    draw(wheel,lit?now*.45:0,wheelCenter,0,lit?.55:0);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const pulse=Math.max(0,1-(now-castAt)*3);
    draw(wand,-pulse*.30,[.44,-.43,.73],0,pulse,1);
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    toggle(false);
    byId('intro').textContent='The graphics session was interrupted. Reload to resume from your checkpoint.';
    play.textContent='Reload';
    play.onclick=()=>location.reload();
  });
  requestAnimationFrame(frame);
}
