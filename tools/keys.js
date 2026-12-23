// 其他按鍵、視窗縮放與長時間執行的檢查
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1280,height:720}});let errs=0;p.on('console',m=>{if(m.type()!=='log'){errs++;console.log(m.text())}});p.on('pageerror',e=>{errs++;console.log(e.stack)});
 await p.goto('file://'+path.resolve(__dirname,'../game/index.html')+(process.env.SCENE?'?scene='+process.env.SCENE:''));await p.waitForFunction(()=>window.__game&&__game.ready);const g=f=>p.evaluate(f);const ok=(n,v)=>console.log(v?'ok  ':'FAIL',n);
 await p.waitForTimeout(9000);ok('標題展示執行中',await g(()=>__game.S.demo));
 await p.keyboard.press('Enter');await p.waitForTimeout(300);ok('Enter 開始',await g(()=>!__game.S.demo&&__game.S.mode==='paddle'));
 await p.keyboard.press('KeyP');const t1=await g(()=>__game.S.time);await p.waitForTimeout(500);ok('P 暫停',await g(()=>__game.S.paused)&&t1===await g(()=>__game.S.time));await p.keyboard.press('KeyP');await p.waitForTimeout(200);ok('P 繼續',await g(()=>!__game.S.paused));
 await p.keyboard.press('KeyM');ok('M 靜音',await g(()=>Snd.mute));await p.keyboard.press('KeyC');ok('C 換鏡頭',await g(()=>__game.Cam.mode===1));await p.keyboard.press('KeyF');ok('F 幀率',await g(()=>!document.getElementById('fps').hidden));
 await p.waitForFunction(()=>__game.S.mode==='wipe',null,{timeout:45000});ok('不起乘會被浪頂捲走：'+await g(()=>__game.S.why),true);
 await p.keyboard.press('KeyR');await p.waitForTimeout(200);ok('R 重來',await g(()=>__game.S.mode==='paddle'&&__game.S.score===0&&!document.getElementById('res').className));
 await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(400);ok('視窗縮放',await g(()=>__game.W===1920));await p.screenshot({path:path.resolve(__dirname,'../shots/keys_far.png')});console.log('errors',errs);await b.close()})();
