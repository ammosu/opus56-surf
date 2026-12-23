// 場景對照：每個場景同五個機位，拼成 shots/lab/scenes.jpg。用法 node tools/scenes.js [場景,場景|all] [寬]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs'),cp=require('child_process');
const [,,w='all',WW='800']=process.argv,W=+WW,H=Math.round(W*9/16);const K=w==='all'?['reef','dusk','tahiti','storm']:w.split(',');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});
 const o=path.resolve(__dirname,'../shots/lab/sc');fs.mkdirSync(o,{recursive:true});
 await Promise.all(K.map(async k=>{const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>{console.log(k,'ERR',e.message.slice(0,600));process.exit(1)});p.on('console',m=>{if(m.type()==='error')console.log(k,m.text().slice(0,900))});
  await p.addInitScript(()=>{let a=2026;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.requestAnimationFrame=f=>{window.__cb=f;return 1}});
  const t0=Date.now();await p.goto('file://'+path.resolve(__dirname,'../game/index.html')+'?scene='+k);await p.waitForFunction(()=>window.__game&&__game.ready,null,{timeout:20000,polling:100});const ms=Date.now()-t0;
  await p.evaluate(()=>{document.getElementById('title').style.display='none';const g=__game,S=g.S,G=g.Game;Coach.on=false;g.step=1/60;let c=0;window.RUN=n=>{for(let i=0;i<n;i++){c+=16.667;__cb(c)}};
   window.SET=(d,u,th,v,ai)=>{G.reset(false);document.getElementById('hud').style.display='none';S.x=600;g.Wave.t=60;S.mode='ride';S.prone=0;S.standing=false;S.u=u;S.th=th;S.v=v;g.Wave.xp=S.x-d+g.Wave.sec(S.x);Anim.reset();g.Cam.init=true;g.Cam.free=null;const T0=S.time;G.input=()=>ai(S,S.time)}});
  const shot=async n=>fs.writeFileSync(`${o}/${k}_${n}.jpg`,Buffer.from(await p.evaluate(()=>new Promise(r=>{RUN(1);document.getElementById('c').toBlob(async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(const x of u)s+=String.fromCharCode(x);r(btoa(s))},'image/jpeg',.93)})),'base64'));
  await p.evaluate(()=>{SET(20,13.8,0,14,S=>({x:S.th<-.05?-1:S.th>.05?1:0,y:0,j:false}));RUN(100)});await shot(0);
  await p.evaluate(()=>{const g=__game,x=g.S.x;g.Cam.free={p:[x+18,2.2,27],t:[x-6,3.4,0],fov:.80}});await shot(1);
  await p.evaluate(()=>{const g=__game,x=g.S.x;g.Cam.free={p:[x-26,9,24],t:[x+60,3,14],fov:.85}});await shot(2);
  await p.evaluate(()=>{SET(3,14,0,11,s=>{const x=s.u>14.6?.3:s.u<13.6?-.3:.02;return{x:s.th<x-.1?-1:s.th>x+.1?1:0,y:s.d>-6?(s.v>9.5?-1:0):s.d<-9?1:0,j:false}});RUN(200);const g=__game,S=g.S,r=g.Wave.frame(S.x-3.7,14.3);g.Cam.free={p:V.mad(r.P,r.N,.95),t:V.add(S.pos,[2.6,1,.25]),fov:.92}});await shot(3);
  await p.evaluate(()=>{SET(16,13.4,1.05,17,(s,t)=>({x:0,y:0,j:t<.5||t>.8&&t<2}));RUN(72);const g=__game,q=g.S.pos;g.Cam.free={p:[q[0]+3.4,q[1]-.5,q[2]+4.2],t:[q[0],q[1]+.65,q[2]],fov:.64}});await shot(4);
  // 配件近照：把鏡頭移到第一個同類物件旁
  if(process.env.PROPS)for(const n of await p.evaluate(()=>[...new Set(Props.list.map(o=>o.g)),...(Props.skis.length?['ski']:[]),...(SC.props.light?['light']:[])])){await p.evaluate(n=>{const g=__game;g.Cam.free={p:[600,6,40],t:[700,3,30],fov:.8};SET(20,13.8,0,14,S=>({x:S.th<-.05?-1:S.th>.05?1:0,y:0,j:false}));RUN(90);const c=g.Cam.p;let q,r=1;if(n==='ski')q=[Props.skis[0].p[0],Props.skis[0].y,Props.skis[0].p[1]];else if(n==='light'){q=[c[0]+Props.light[0],Props.light[1]+20,Props.light[2]];r=26}else{const o=Props.list.find(o=>o.g===n&&(n!=='yacht'||o.z>0));q=o.w;r=n==='yacht'?5:n==='boat'?2.4:1}
   const sd=q[2]>0?1:-1;g.Cam.free={p:[q[0]-4.2*r,q[1]+1.7*r,q[2]+3.6*r],t:[q[0],q[1]+(n==='yacht'?5:.5),q[2]],fov:n==='light'?.9:.8}},n);await shot('p_'+n)}
  console.log(k,'載入',ms,'ms');await p.close()}));await b.close();
 cp.execSync(`ffmpeg -y -loglevel error ${K.flatMap(k=>[0,1,2,3,4].map(i=>`-i ${o}/${k}_${i}.jpg`)).join(' ')} -filter_complex "${K.map((_,r)=>[0,1,2,3,4].map(i=>`[${r*5+i}]`).join('')+`hstack=5[r${r}]`).join(';')};${K.length>1?K.map((_,r)=>`[r${r}]`).join('')+`vstack=${K.length},`:'[r0]'}scale=2400:-1" -q:v 2 ${o}/../scenes.jpg`)})();
