// 角色實驗室：固定亂數、固定輸入、固定鏡頭，供前後對照。
// 用法 node tools/lab.js <標籤> <still|move|all> [遊戲目錄]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const [,,tag,what='all',gdir]=process.argv;
// init: 起始狀態；seq: [起始秒, x, y, j]；snap: 拍攝秒數；cam: 相對衝浪手的鏡頭
const CAM={back:{p:[-2.3,1.25,2.1],t:[0,.75,0],f:.62},side:{p:[.2,1.0,3.1],t:[0,.75,0],f:.62},front:{p:[2.5,1.1,1.5],t:[0,.8,0],f:.62},wave:{p:[1.2,1.5,-2.6],t:[0,.8,0],f:.62},chase:null,face:{h:[.30,.05,.80],f:.40},prof:{h:[.85,.05,.1],f:.40},nape:{h:[-.35,.15,-.80],f:.40},handF:{k:7,d:.55,f:.40},handB:{k:10,d:.55,f:.40},rail:{p:[1.1,.55,-1.5],t:[0,.3,0],f:.55}};
const R={d:12,u:13.6,th:0,v:14};
const STILL=what==='face'?[['trim',R,[[0,0,0,0]],[1.0],['face','prof','nape','handF','handB']],['grab',{d:16,u:13.4,th:1.05,v:17},[[0,0,0,1]],[1.5],['face','prof','nape','handF','handB']]]:[['trim',R,[[0,0,0,0]],[1.0],['back','side','front']],['up',{...R,th:-.5},[[0,-1,0,0]],[.45],['back','side','front']],['cut',{...R,th:1.1,u:14.2,d:17},[[0,1,0,0]],[.5],['back','side','front']],['grab',{d:16,u:13.4,th:1.05,v:17},[[0,0,0,1]],[1.5],['back','side','front','rail']],['flip',{d:16,u:13.4,th:1.05,v:17},[[0,0,0,1],[.5,0,1,0],[1.3,0,0,0]],[1.05],['back','side','front']],['land',{d:16,u:13.4,th:1.05,v:17},[[0,0,0,1],[.5,0,0,0]],[2.95],['back','side','front']],['prone',{paddle:1},[[0,0,0,0]],[2.0],['back','side','front']],['tube',{d:-9,u:14.2,th:0,v:11},[[0,0,0,0]],[.9],['back','side','front']]];
const MOVE=[['popup',{paddle:1},[[0,0,0,0],[2.5,0,0,1],[2.6,0,0,0]],[2.4,2.55,2.62,2.69,2.76,2.83,2.90,2.98,3.1,3.3]],
 ['turns',{...R,th:-.4,u:13.8},[[0,0,0,0],[.2,-1,0,0],[.75,0,0,0],[.95,1,0,0],[1.6,0,0,0]],[.1,.3,.45,.65,.85,1.0,1.15,1.35,1.55,1.8]],
 ['air',{d:16,u:13.4,th:1.05,v:17},[[0,0,0,1]],[.2,.4,.55,.7,.85,1.05,1.3,1.6,1.9,2.2],1],
 ['spin',{d:16,u:13.4,th:1.05,v:17},[[0,0,0,1],[.5,0,0,0],[.6,1,0,0],[1.35,0,0,0]],[.4,.55,.65,.75,.85,1.0,1.15,1.3,1.5,1.8],1],
 ['land',{d:16,u:13.4,th:1.05,v:17},[[0,0,0,1],[.5,0,0,0]],[2.2,2.4,2.5,2.6,2.7,2.8,2.9,3.0,3.2,3.6],1]];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});
 const out=path.resolve(__dirname,'../shots/lab');fs.mkdirSync(out,{recursive:true});const jobs=[];
 const run=async(W,H,fn)=>{const p=await b.newPage({viewport:{width:W,height:H}});p.on('console',m=>{if(m.type()!=='log')console.log('['+m.type()+']',m.text().slice(0,1500))});p.on('pageerror',e=>console.log('ERR',(e.stack||'').slice(0,900)));
  await p.addInitScript(()=>{let a=12345;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
  await p.goto('file://'+path.resolve(gdir||path.join(__dirname,'../game'),'index.html')+(process.env.SCENE?'?scene='+process.env.SCENE:''));await p.waitForFunction(()=>window.__game&&__game.ready,null,{timeout:40000});
  await p.evaluate(()=>{document.getElementById('title').style.display='none';document.getElementById('hud').style.display='none';const g=__game;g.freeze=true;g.noFx=true;const S=g.S,G=g.Game;
   g.lab={T:0,start(i){S.demo=false;G.reset(false);S.x=600;S.time=0;S.wet=0;g.Wave.t=60;if(i.paddle){g.Wave.xp=S.x-46+g.Wave.sec(S.x)}else{S.mode='ride';S.prone=0;S.standing=false;S.u=i.u;S.th=i.th;S.v=i.v;g.Wave.xp=S.x-i.d+g.Wave.sec(S.x)}document.getElementById('hud').style.display='none';this.T=0;if(typeof Anim!=='undefined')Anim.reset()},
    to(t,seq){let q=null;G.input=()=>{let c=seq[0];for(const e of seq)if(this.T>=e[0])c=e;return{x:c[1],y:c[2],j:!!c[3]}};while(this.T<t-1e-6){G.step(1/120);this.T+=1/120;}S.wet=0;S.shake=0},
    cam(c){if(c.h||c.k){const w=Anim.world(S);let o,p;if(c.h){const H=Anim.headP(w);o=H.c;p=o.slice();for(let i=0;i<3;i++)for(let a=0;a<3;a++)p[a]+=H.A[i][a]*c.h[i]}else{o=Anim.ptW(w,Anim.out.J[c.k===7?41:63]);const a=Anim.dirW(w,Anim.out.J[c.k===7?31:53]);p=[o[0]-a[0]*.3-.25,o[1]-a[1]*.3+.2,o[2]-a[2]*.3+.38]}g.Cam.free={p,t:o,fov:c.f};return}const q=S.mode==='wipe'?S.body.p:S.pos,o=q;g.Cam.free={p:[o[0]+c.p[0],o[1]+c.p[1],o[2]+c.p[2]],t:[o[0]+c.t[0],o[1]+c.t[1],o[2]+c.t[2]],fov:c.f}}}});
  await fn(p);await p.close()};
 if(what!=='move')jobs.push(run(960,960,async p=>{for(const[n,i,seq,sn,cams]of STILL){await p.evaluate(([i,seq,t])=>{const L=__game.lab;L.start(i);L.to(t,seq)},[i,seq,sn[0]]);for(const c of cams){await p.evaluate(c=>__game.lab.cam(c),CAM[c]);await p.waitForTimeout(90);await p.screenshot({path:`${out}/${tag}_${n}_${c}.png`})}}}));
 if(what!=='still'&&what!=='face')jobs.push(run(480,480,async p=>{for(const[n,i,seq,sn]of MOVE){await p.evaluate(i=>__game.lab.start(i),i);for(let k=0;k<sn.length;k++){await p.evaluate(([t,seq,c])=>{__game.lab.to(t,seq);__game.lab.cam(c)},[sn[k],seq,{p:[-3.0,1.5,2.9],t:[0,.7,0],f:.62}]);await p.waitForTimeout(60);await p.screenshot({path:`${out}/${tag}_${n}_${k}.png`})}}}));
 await Promise.all(jobs);await b.close()})();
