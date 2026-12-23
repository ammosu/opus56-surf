// 表情檢查：每個控制量單獨拉滿，拍正面與側面，拼成 shots/lab/face_grid.jpg。用法 node tools/face.js
const {chromium}=require('playwright');const path=require('path'),fs=require('fs'),cp=require('child_process');
const Z={jaw:0,gr:0,sm:0,sq:0,br:0,wd:0,bl:0,gx:0,gy:0},T=[{},{jaw:1},{gr:1},{sm:1},{sq:1},{br:1},{br:-1},{wd:1},{bl:1},{gx:.42},{gx:-.42},{gy:.2},{gy:-.28},{jaw:.34,gr:.2,sm:.5,sq:.12,wd:.35},{jaw:.42,gr:.45,sm:1,sq:.45},{jaw:.7,gr:.45,sq:1,br:-.2}];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({viewport:{width:480,height:480}});p.on('pageerror',e=>console.log('ERR',e.stack));p.on('console',m=>{if(m.type()!=='log')console.log(m.text().slice(0,900))});
 await p.goto('file://'+path.resolve(__dirname,'../game/index.html')+(process.env.SCENE?'?scene='+process.env.SCENE:''));await p.waitForFunction(()=>window.__game&&__game.ready);
 const o=path.resolve(__dirname,'../shots/lab/face');fs.rmSync(o,{recursive:true,force:true});fs.mkdirSync(o,{recursive:true});
 await p.evaluate(()=>{for(const i of['title','hud'])document.getElementById(i).style.display='none';const g=__game,S=g.S;g.freeze=true;g.noFx=true;g.Game.reset(false);S.mode='ride';S.prone=0;S.standing=true;S.x=600;S.u=13.6;S.th=0;S.v=14;g.Wave.t=60;g.Wave.xp=S.x-12+g.Wave.sec(S.x);g.Game.input=()=>({x:0,y:0,j:false});Anim.reset();for(let i=0;i<90;i++)g.Game.step(1/120)});
 let k=0;for(const t of T){await p.evaluate(t=>{Anim.face.test=t;const g=__game;g.Game.step(1/120);g.S.wet=0},{...Z,...t});
  for(const h of[[.12,.0,.66],[.58,.0,.30]]){await p.evaluate(h=>{const g=__game,H=Anim.headP(Anim.world(g.S)),c=H.c.slice();for(let a=0;a<3;a++)c[a]+=-H.A[1][a]*.04;const q=c.slice();for(let i=0;i<3;i++)for(let a=0;a<3;a++)q[a]+=H.A[i][a]*h[i];g.Cam.free={p:q,t:c,fov:.36}},h);await p.waitForTimeout(70);await p.screenshot({path:`${o}/${String(k++).padStart(2,'0')}.png`})}}
 await b.close();cp.execSync(`ffmpeg -y -loglevel error -i ${o}/%02d.png -vf "scale=300:-1,tile=8x4" -frames:v 1 -q:v 2 ${o}/../face_grid.jpg`);console.log(T.map((t,i)=>i+':'+JSON.stringify(t)).join(' '))})();
