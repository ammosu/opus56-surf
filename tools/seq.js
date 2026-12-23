// 連續動作：固定亂數，追尾鏡頭裁切衝浪手，每 dt 秒一格。node tools/seq.js <標籤> → /tmp/seq_<標籤>.png
const {chromium}=require('playwright');const path=require('path'),fs=require('fs'),cp=require('child_process');const tag=process.argv[2];
const SC=[['pop',{paddle:1},[[0,0,0,0],[2.4,0,0,1],[2.5,0,0,0],[3.6,-1,0,0],[4.0,0,1,0]],2.35,.14],
 ['link',{d:14,u:12.6,th:-.7,v:14},[[0,0,0,0],[.15,-1,0,0],[.85,0,1,0],[1.0,1,0,0],[1.75,0,1,0],[2.0,-1,1,0],[2.5,0,1,0]],.05,.17],
 ['slalom',{d:16,u:13.4,th:0,v:14},[[0,-1,0,0],[.45,1,0,0],[1.0,-1,0,0],[1.55,1,0,0],[2.1,-1,0,0]],.2,.14],
 ['air',{d:15,u:14.0,th:.9,v:17},[[0,0,0,1],[.75,1,0,0],[1.55,0,0,0]],.25,.17],
 ['flip',{d:15,u:14.0,th:.9,v:17},[[0,0,0,1],[.75,0,1,0],[1.7,0,0,0]],.55,.13]];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});const N=16,dir=path.join(__dirname,'../shots/lab');fs.mkdirSync(dir,{recursive:true});
 const run=async list=>{const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
 await p.addInitScript(()=>{let a=777;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
 await p.goto('file://'+path.resolve(__dirname,'../game/index.html')+(process.env.SCENE?'?scene='+process.env.SCENE:''));await p.waitForFunction(()=>window.__game&&__game.ready,null,{timeout:40000});
 for(const[n,i,seq,t0,dt]of list){await p.evaluate(([i,seq])=>{const g=__game,S=g.S,G=g.Game,C=g.Cam;for(const e of['title','hud'])document.getElementById(e).style.display='none';g.freeze=true;S.demo=false;G.reset(false);S.x=600;g.Wave.t=60;if(i.paddle)g.Wave.xp=S.x-46+g.Wave.sec(S.x);else{S.mode='ride';S.prone=0;S.standing=false;S.u=i.u;S.th=i.th;S.v=i.v;g.Wave.xp=S.x-i.d+g.Wave.sec(S.x)}Anim.reset();C.init=true;let t=0,k=0;G.input=()=>{let c=seq[0];for(const e of seq)if(t>=e[0])c=e;return{x:c[1],y:c[2],j:!!c[3]}};g.adv=T=>{while(t<T){G.step(1/120);t+=1/120;if(k++%2){C.free=null;C.update(1/60)}}S.wet=0;S.shake=0;
   const q=S.mode==='wipe'?S.body.p:S.pos,d=V.norm(V.sub([q[0],q[1]+.6,q[2]],C.p));C.free={p:C.p.slice(),t:V.mad(C.p,d,8),fov:.36}}},[i,seq]);
  for(let k=0;k<N;k++){await p.evaluate(T=>__game.adv(T),t0+k*dt);await p.waitForTimeout(50);await p.evaluate(()=>{});await p.screenshot({path:path.join(dir,`${tag}_s${n}_${k}.png`),clip:{x:280,y:0,width:720,height:720}})}}await p.close()};
 await Promise.all([run(SC.slice(0,2)),run(SC.slice(2,4)),run(SC.slice(4))]);await b.close();
 const nm=[];for(const s of SC)for(let k=0;k<N;k++)nm.push(`${tag}_s${s[0]}_${k}`);cp.execFileSync('python3',[path.join(__dirname,'strip.py'),`/tmp/seq_${tag}.png`,'16','240',...nm.slice(0,32)],{cwd:path.join(__dirname,'..')});cp.execFileSync('python3',[path.join(__dirname,'strip.py'),`/tmp/seqa_${tag}.png`,'8','320',...nm.slice(0,32)],{cwd:path.join(__dirname,'..')});cp.execFileSync('python3',[path.join(__dirname,'strip.py'),`/tmp/seqb_${tag}.png`,'8','320',...nm.slice(32,64)],{cwd:path.join(__dirname,'..')})})();
