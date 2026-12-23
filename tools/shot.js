// 用法: node tools/shot.js <前綴> <情境...>   情境在 SC 內
const {chromium}=require('playwright');const path=require('path');
const SC={
 near:async(p,s)=>{await p.waitForTimeout(2300);await p.evaluate(()=>{document.getElementById('title').style.display='none';const g=__game,q=g.S.pos;g.freeze=true;g.Cam.free={p:[q[0]+2.4,q[1]+1.0,q[2]+2.2],t:[q[0],q[1]+.75,q[2]],fov:.75}});await p.waitForTimeout(250);await s('near0');
  await p.evaluate(()=>{const g=__game,q=g.S.pos;g.Cam.free={p:[q[0]-2.4,q[1]+1.0,q[2]+2.4],t:[q[0],q[1]+.75,q[2]],fov:.75}});await p.waitForTimeout(250);await s('near1');
  await p.evaluate(()=>{const g=__game,q=g.S.pos;g.Cam.free={p:[q[0],12,30],t:[q[0]+80,20,50],fov:.4}});await p.waitForTimeout(250);await s('island')},
 wipe:async(p,s)=>{await p.evaluate(()=>{__game.Cam.demoChase=true});await p.waitForTimeout(2200);await p.evaluate(()=>{document.getElementById('title').style.display='none';__game.Game.wipe('test')});for(let i=0;i<3;i++){await p.waitForTimeout(250);await s('wipe'+i)}},
 title:async(p,s)=>{await p.waitForTimeout(1500);await s('title0');await p.waitForTimeout(9000);await s('title1')},
 // demo ride seen by the chase camera, without title text
 ride:async(p,s)=>{await p.evaluate(()=>{__game.Cam.demoChase=true;document.getElementById('title').style.display='none'});for(let i=0;i<4;i++){await p.waitForTimeout(1700);await s('ride'+i)}},
 // hold the rider in the pocket so the tube camera can be inspected
 tube:async(p,s)=>{await p.evaluate(()=>{document.getElementById('title').style.display='none';const g=__game,S=g.S;g.Cam.demoChase=true;const o=g.Game.step.bind(g.Game);g.Game.ai=()=>({x:0,y:0,j:false});g.Game.step=dt=>{if(S.mode==='ride'){S.u=14.2;S.th=.02;S.v=Math.max(S.vp,11);g.Wave.xp=S.x+g.Wave.sec(S.x)+(S.tt||(S.tt=0))}o(dt);S.tt=Math.min(9,(S.tt||0)+dt*5)}});await p.waitForTimeout(3200);await s('tube0');await p.waitForTimeout(700);await s('tube1')},
 wide:async(p,s)=>{await p.evaluate(()=>{document.getElementById('title').style.display='none'});await p.waitForTimeout(1500);await p.evaluate(()=>{const g=__game;g.freeze=true;const x=g.Wave.xp;g.Cam.free={p:[x-22,5,36],t:[x+4,4,0],fov:.95}});await p.waitForTimeout(300);await s('wideA');
  await p.evaluate(()=>{const g=__game,x=g.Wave.xp;g.Cam.free={p:[x+45,4,20],t:[x-10,4,2],fov:.8}});await p.waitForTimeout(300);await s('wideB');
  await p.evaluate(()=>{const g=__game,x=g.Wave.xp;g.Cam.free={p:[x-14,2.2,5.5],t:[x+20,3.2,1],fov:1.1}});await p.waitForTimeout(300);await s('barrel');
  await p.evaluate(()=>{const g=__game,q=g.S.pos;g.Cam.free={p:[q[0]-2.2,q[1]+1.6,q[2]+3],t:[q[0],q[1]+.75,q[2]],fov:.8}});await p.waitForTimeout(300);await s('closeup')}
};
(async()=>{const[,,pre,...sc]=process.argv;const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});
 for(const k of sc){const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('console',m=>console.log('['+m.type()+']',m.text().slice(0,900)));p.on('pageerror',e=>console.log('PAGEERR',(e.stack||e.message).slice(0,900)));
  await p.goto('file://'+path.resolve(__dirname,'../game/index.html')+(process.env.SCENE?'?scene='+process.env.SCENE:''));try{await p.waitForFunction(()=>window.__game&&__game.ready,null,{timeout:40000})}catch(e){console.log('not ready');continue}
  await SC[k](p,n=>p.screenshot({path:path.resolve(__dirname,'../shots/'+pre+'_'+n+'.png')}));console.log(k,await p.evaluate(()=>JSON.stringify({r:__game.renderer,ms:__game.ms,fps:__game.fps,v:__game.verts,mode:__game.S.mode,d:__game.S.d,u:__game.S.u,why:__game.S.why})));await p.close()}
 await b.close()})();
