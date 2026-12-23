// 場景選單：標題畫面點選、數字鍵、N 鍵、不存在的名稱；另存標題畫面截圖
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']});const p=await b.newPage({viewport:{width:1920,height:1080}});let er=0,bad=0;p.on('pageerror',e=>{er++;console.log(e.message)});
 const U='file://'+path.resolve(__dirname,'../game/index.html'),rdy=()=>p.waitForFunction(()=>window.__game&&__game.ready,null,{timeout:20000}),is=async(n,k)=>{await p.waitForFunction(k=>typeof SCK!=='undefined'&&SCK===k&&window.__game&&__game.ready,k,{timeout:20000}).then(()=>console.log('通過',n),()=>{bad++;console.log('失敗',n)})};
 await p.goto(U);await is('預設晴日外島','reef');await p.waitForTimeout(700);await p.screenshot({path:'shots/lab/menu_reef.png'});
 await p.click('#scenes button:nth-child(2)');await is('點選黃昏','dusk');console.log(await p.evaluate(()=>__game.S.demo)?'通過 點選後仍在標題':(bad++,'失敗 點選後開始了'));await p.waitForTimeout(700);await p.screenshot({path:'shots/lab/menu_dusk.png'});
 await p.keyboard.press('3');await is('數字鍵 3','tahiti');await p.keyboard.press('Enter');await p.waitForTimeout(500);await p.keyboard.press('4');await p.waitForTimeout(600);await is('遊戲中按 4 不換','tahiti');await p.keyboard.press('n');await is('遊戲中按 N','storm');await p.keyboard.press('n');await is('N 繞回第一個','reef');
 await p.goto(U+'?scene=__proto__');await is('不存在的名稱退回預設','reef');console.log('錯誤',er,'失敗',bad);await b.close()})();
