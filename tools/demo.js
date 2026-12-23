// demo 影片：分鏡、逐格算繪、離線重算聲音。每個鏡頭各開一頁並行。
// 用法 node tools/demo.js <輸出資料夾> <高度> <每幾格存一張> [鏡頭,鏡頭|all] [直式]
// 環境變數 CUT=2 用第二版分鏡（參考衝浪片的拍法：管內剪影開場、板上視角、水中定點慢動作）
// 高度指短邊；直式為 9:16，鏡頭用 VCAM 的取景
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const [,,out,HH='360',EV='6',only,vert]=process.argv,H=vert?Math.round(HH*16/9/2)*2:+HH,W=vert?+HH:Math.round(HH*16/9/2)*2,ev=+EV;fs.mkdirSync(out,{recursive:true});
// init 起始狀態；pre 不拍的暖身秒數；len 片長；ctl 每步輸入；cam 相對衝浪手的鏡頭（省略＝遊戲追尾鏡頭）
const steer=`const go=t=>s.th<t-.1?-1:s.th>t+.1?1:0;`;
let SHOTS=[
 {n:'open',demo:1,pre:6.6,len:3.0,cam:`({p:[13-1.2*t,1.6,15.5],t:[-3,1.4,0],f:.80})`},
 {n:'takeoff',init:{paddle:1},pre:1.7,len:4.2,ctl:`T<2.3?[0,0,0]:T<2.4?[0,0,1]:T<4.1?[0,1,0]:[go(.35),1,0]`,cam:`({p:[-5.0+.5*t,1.7,4.6],t:[2.4,.5,-.4],f:.80})`},
 {n:'turns',init:{d:17,u:13.2,th:-.6,v:15},pre:.6,len:3.4,ctl:`(s.u>14.7&&(s.q=1),s.u<12.7&&(s.q=0),s.q?[go(.95),1,0]:[go(-1.15),0,0])`,cam:`({p:[-4.9,1.9,4.7],t:[2.2,.45,-.4],f:.82,k:10})`},
 {n:'tube',init:{d:3,u:14,th:0,v:11},pre:1.6,len:4.8,tube:1},
 {n:'tubefront',init:{d:3,u:14,th:0,v:11},pre:3.6,len:3.0,tube:1,front:1},
 {n:'spin',init:{d:16,u:13.4,th:1.05,v:17.5},pre:.25,len:4.9,ctl:`T<.5?[0,0,1]:s.mode==='air'?(Math.abs(s.yaw)<5.4?[1,0,0]:[0,0,0]):[go(-.3),1,0]`,cam:`({p:[-4.9,1.1,5.4],t:[1.5,.5,-.3],f:.80,k:9})`},
 {n:'grab',init:{d:16,u:13.4,th:1.05,v:17},pre:.3,len:4.8,ctl:`T<.5?[0,0,1]:T<.8?[0,0,0]:T<2.0?[0,0,1]:s.mode==='air'?[0,0,0]:[go(-.2),1,0]`,cam:`({p:[4.2-.5*t,.8,5.6],t:[0,.6,0],f:.70,k:9})`},
 {n:'end',init:{d:14,u:13.6,th:0,v:14},pre:1.0,len:3.8,ctl:`[go(.12*Math.sin(T*2)),1,0]`,cam:`({p:[3.4-.3*t,1.15,4.3],t:[-.4,.75,0],f:.62})`}];
// rig(s,t,g)：直接回傳世界座標鏡頭 {p,t,f}；slow 慢動作倍率；V＝直式
const V_=!!vert,WP=`const at=(x,u,h)=>{const r=g.Wave.frame(x,u);return V.mad(r.P,r.N,h)};const S0=s.mode==='wipe'?s.body.p:s.pos;`;
if(process.env.CUT==='2')SHOTS=[
 {n:'c1inside',init:{d:3,u:14,th:0,v:11},pre:3.0,len:3.4,slow:.6,tube:1,rig:`({p:at(s.x-3.9+.25*t,14.3,.95),t:V.add(S0,[2.6,${V_?1.5:1.0},.25]),f:${V_?1.12:.92},k:9})`},
 {n:'c2wide',demo:1,pre:6.65,len:3.1,rig:`({p:V.add([s.x,0,S0[2]],[${V_?'13-1.5*t,1.7,25':'20-1.5*t,1.7,26'}]),t:[s.x-${V_?4:5},${V_?4.2:3.2},0],f:${V_?.92:.66},k:3})`},
 {n:'c3takeoff',init:{paddle:1},pre:2.0,len:3.3,ctl:`T<2.3?[0,0,0]:T<2.4?[0,0,1]:T<4.1?[0,1,0]:[go(.35),1,0]`,cam:V_?`({p:[-4.6+.4*t,1.8,4.4],t:[.5,.75,-.3],f:.98})`:`({p:[-5.0+.5*t,1.7,4.6],t:[2.4,.5,-.4],f:.80})`},
 {n:'c4turns',init:{d:17,u:13.2,th:-.6,v:15},pre:.6,len:3.2,ctl:`(s.u>14.7&&(s.q=1),s.u<12.7&&(s.q=0),s.q?[go(.95),1,0]:[go(-1.15),0,0])`,cam:V_?`({p:[-4.7,2.0,4.7],t:[.5,.7,-.3],f:1.0,k:10})`:`({p:[-4.9,1.9,4.7],t:[2.2,.45,-.4],f:.82,k:10})`},
 {n:'c6spin',init:{d:16,u:13.4,th:1.05,v:17.5},pre:.25,len:4.6,ctl:`T<.5?[0,0,1]:s.mode==='air'?(Math.abs(s.yaw)<5.4?[1,0,0]:[0,0,0]):[go(-.3),1,0]`,cam:V_?`({p:[-4.4,1.0,5.3],t:[.3,.6,-.2],f:.98,k:9})`:`({p:[-4.9,1.1,5.4],t:[1.5,.5,-.3],f:.80,k:9})`},
 {n:'c7grab',init:{d:16,u:13.4,th:1.05,v:17},pre:.45,len:4.4,slow:.42,ctl:`T<.5?[0,0,1]:T<.8?[0,0,0]:T<2.0?[0,0,1]:s.mode==='air'?[0,0,0]:[go(-.2),1,0]`,cam:`({p:[3.9-.35*t,-.9,4.6],t:[0,.65,0],f:${V_?.86:.64},k:30})`},
 {n:'c5nose',init:{d:3,u:14,th:0,v:11},pre:3.5,len:3.4,slow:.8,tube:1,rig:`(()=>{const w=Anim.world(s),J=Anim.out.J,c=J[2]?Anim.ptW(w,J[2]):s.pos;return{p:V.mad(V.mad(s.pos,s.F,${V_?1.9:1.75}),s.bankN,.92),t:V.add(c,[-.25,${V_?-.05:-.12},0]),f:${V_?1.15:.95},k:0}})()`},
 {n:'c8lens',init:{d:3,u:14,th:0,v:11},pre:3.0,len:7.2,slow:.34,tube:1,fix:18.5,rig:`(()=>{const p=at(s.fx,14.5,.6);return{p,t:V.add(S0,[0,${V_?1.15:.85},0]),f:${V_?1.0:.74},k:0}})()`}];
// 每鏡場景：SCN="c1inside:tahiti,c4turns:storm"
const SCN=Object.fromEntries((process.env.SCN||'').split(',').filter(Boolean).map(x=>x.split(':')));
if(!vert)for(const s of SHOTS)if(s.n==='c4turns'&&SCN[s.n]==='storm')s.cam=`({p:[-5.6,2.5,4.5],t:[4.6,1.0,1.9],f:.84,k:10})`; // 往前看，帶到岬角和燈塔
const VCAM={open:`({p:[8.5-1.0*t,2.2,16],t:[-3.1,2.2,0],f:.98})`,takeoff:`({p:[-4.6+.4*t,1.8,4.4],t:[.5,.75,-.3],f:.98})`,turns:`({p:[-4.7,2.0,4.7],t:[.5,.7,-.3],f:1.0,k:10})`,
 spin:`({p:[-4.4,1.0,5.3],t:[.3,.6,-.2],f:.98,k:9})`,grab:`({p:[3.6-.5*t,.8,5.4],t:[0,.6,0],f:.92,k:9})`,end:`({p:[3.2-.3*t,1.15,4.4],t:[0,.85,0],f:.80})`};
if(vert&&process.env.CUT!=='2')for(const s of SHOTS){if(s.n==='tube'){s.pre=2.25;s.len=4.3} // 直式會拍到鏡頭穿過浪頂，跳過
 if(VCAM[s.n])s.cam=VCAM[s.n];s.v=1}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});
 const one=async sh=>{const p=await b.newPage({viewport:{width:W,height:H}});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text()));
  await p.addInitScript(()=>{let a=2026;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.requestAnimationFrame=f=>{window.__cb=f;return 1}});
  await p.goto('file://'+path.resolve(__dirname,'../game/index.html')+(SCN[sh.n]||process.env.SCENE?'?scene='+(SCN[sh.n]||process.env.SCENE):''));await p.waitForFunction(()=>window.__game&&__game.ready,null,{timeout:60000,polling:100});
  await p.evaluate(([sh,steer,WP])=>{const g=__game,S=g.S,G=g.Game,C=g.Cam;g.step=(sh.slow||1)/60;Coach.on=false;window.LOG={pops:[],snd:[]};window.FR=-1;Hud.pop=(t,s,c)=>LOG.pops.push([FR,t,s||'',c||'']);
   Snd.splash=k=>LOG.snd.push([FR,'splash',k]);Snd.ding=n=>LOG.snd.push([FR,'ding',n]);Snd.update=s=>LOG.snd.push([FR,'update',{...s}]);
   G.reset(!!sh.demo);S.x=600;g.Wave.t=60;const i=sh.init;if(sh.demo)g.Wave.xp=S.x-6+g.Wave.sec(S.x);else if(i.paddle)g.Wave.xp=S.x-46+g.Wave.sec(S.x);else{S.mode='ride';S.prone=0;S.standing=false;S.u=i.u;S.th=i.th;S.v=i.v;g.Wave.xp=S.x-i.d+g.Wave.sec(S.x)}Anim.reset();C.init=true;let T=0;
   const tube=s=>{const x=s.u>14.6?.3:s.u<13.6?-.3:.02;return[s.th<x-.1?-1:s.th>x+.1?1:0,s.d>-6?(s.v>9.5?-1:0):s.d<-9?1:0,0]};
   if(!sh.demo){const f=sh.tube?tube:new Function('s','T',steer+'return '+sh.ctl);G.input=()=>{const c=f(S,T);T+=S.scale/120||1/120;return{x:c[0],y:c[1],j:!!c[2]}}}
   if(sh.v&&sh.tube&&!sh.front){const up=C.update.bind(C);let k=null;C.update=dt=>{if(k){C.t=k.t;C.fov=k.f}up(dt);k={t:C.t,f:C.fov};C.t=V.lerp(C.t,V.add(S.pos,[1.2,1.3,.2]),.62);C.fov=1.12}}
   const rg=sh.rig&&new Function('s','t','g',WP+'return '+sh.rig);let rs=null;
   const cf=sh.cam&&new Function('t','return '+sh.cam);let sm=null;
   window.STEP=fr=>{FR=fr;if(sh.fix&&fr<=0)S.fx=S.x+sh.fix;if(rg){const c=rg(S,Math.max(0,fr)/60,g),q=k=>c.k?1-Math.exp(-c.k/60):1,a=q();
     if(!rs||a===1)rs={p:c.p,t:c.t};else{const dx=S.x-rs.x;rs={p:V.lerp(V.add(rs.p,[dx,0,0]),c.p,a),t:V.lerp(V.add(rs.t,[dx,0,0]),c.t,a)}}rs.x=S.x;const h=g.Wave.height(rs.p[0],rs.p[2]);C.free={p:rs.p.slice(),t:rs.t.slice(),fov:c.f}}
    if(sh.front){const r=g.Wave.frame(S.x+5.2-Math.max(0,fr)/60*.35,14.9);let c=V.mad(r.P,r.N,1.15);sm=sm?[c[0],damp(sm[1],c[1],5,1/60),damp(sm[2],c[2],5,1/60)]:c;C.free={p:sm.slice(),t:V.add(S.pos,[sh.v?-1.3:-.6,sh.v?1.1:.85,0]),fov:sh.v?1.02:.82}}if(cf){const c=cf(Math.max(0,fr)/60),q=S.mode==='wipe'?S.body.p:S.pos;sm=sm?[q[0],damp(sm[1],q[1],c.k||5,1/60),damp(sm[2],q[2],c.k||5,1/60)]:q.slice();C.free={p:V.add(sm,c.p),t:V.add(sm,c.t),fov:c.f};
     // 鏡頭不低於水面
     const h=g.Wave.height(C.free.p[0],C.free.p[2]);C.free.p[1]=Math.max(C.free.p[1],h.y+.55)}
    const t=(window.CLK=(window.CLK||performance.now())+16.6667);const cb=__cb;cb(t)};
   window.GRAB=()=>new Promise(r=>document.getElementById('c').toBlob(async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));r(btoa(s))},'image/jpeg',.96))},[sh,steer,WP]);
  await p.evaluate(n=>{for(let i=-n;i<0;i++)STEP(i)},Math.round(sh.pre*60));
  const N=Math.round(sh.len*60),st=[];let k=0;for(let i=0;i<N;i++){const r=await p.evaluate(async([i,cap])=>{STEP(i);return[cap?await GRAB():0,S.mode,S.tube]},[i,i%ev===0]);if(r[0])fs.writeFileSync(`${out}/${sh.n}_${String(k++).padStart(4,'0')}.jpg`,Buffer.from(r[0],'base64'));if(st[st.length-1]!==r[1])st.push(r[1])}
  const log=await p.evaluate(()=>LOG);fs.writeFileSync(`${out}/${sh.n}.json`,JSON.stringify({n:sh.n,frames:N,...log}));
  console.log(sh.n,N,'格',st.join('→'),log.pops.filter(x=>x[0]>=0).map(x=>x[0]+':'+x[1]).join(' '),er.length?'錯誤 '+er[0]:'');await p.close();if(er.length)process.exitCode=1};
 const L=SHOTS.filter(s=>!only||only==='all'||only.split(',').includes(s.n));fs.writeFileSync(`${out}/order.json`,JSON.stringify(SHOTS.map(s=>s.n)));await Promise.all(L.map(one));await b.close()})();
