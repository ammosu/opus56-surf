'use strict';
// 新手提示：一次教一招，玩家做到才換下一招；危險時改顯示警告。進度記在 localStorage，H 鍵關閉或重新開始。
const Coach={on:true,done:{},need:{},key:'',hold:0,ok:0,
 steps:[
  {id:'up',t:'按住 <b>↑</b> 加速',f:(s,I)=>I.y>0,n:.8},
  {id:'climb',t:'按住 <b>←</b> 往浪頂爬',f:(s,I)=>I.x<0&&s.th>.25,n:.15},
  {id:'drop',t:'按住 <b>→</b> 往下衝，速度會變快',f:(s,I)=>I.x>0&&s.th<-.25,n:.15},
  {id:'air',t:'按住 <b>空白鍵</b> 蓄力，再按 <b>←</b> 衝出浪頂',f:s=>s.mode==='air',n:0},
  {id:'tube',t:'鑽進管浪',f:s=>s.tubeT>.6,n:0}],
 tips:{'太晚起乘，被浪頂捲走':'看到「就是現在」就按空白鍵','落板角度歪了':'落水前放開 ← →，板子會自己轉正','空翻沒轉完':'跳得夠高再空翻，落水前放開 ↑ ↓','落進碎浪區':'離白浪遠一點再起跳','被浪唇砸中':'進管後待在浪壁中段，別太靠近浪頂','被白浪吞沒':'左下角的白點靠近紅色時，按住 ↑ 加速','卡進浪頂':'浪頂快蓋下來時，按 → 往下避開','從浪頂翻落':'浪頂快蓋下來時，按 → 往下避開','離開浪壁，浪跑掉了':'跑太前面時按 ↓ 減速，等浪追上來','飛出浪外':'起跳時別衝得太斜'},
 load(){try{const v=JSON.parse(localStorage.getItem('surfCoach'));if(v){this.on=v.on!==false;this.done=v.done||{}}}catch(e){}},
 save(){try{localStorage.setItem('surfCoach',JSON.stringify({on:this.on,done:this.done}))}catch(e){}},
 toggle(){this.on=!this.on;if(this.on){this.done={};this.need={}}this.key='';this.hold=0;this.ok=0;this.save();return this.on},
 // 管浪要看位置：先放慢等浪追上，再待在浪壁中段（浪頭在身後約 3–10 公尺時會蓋過頭頂）
 tubeTip(s){const c=this.key,k=(a,h)=>c===a?h:0;
  if(s.d<8&&s.u>15.2-k('tUp',.7))return['tUp','按 <b>←</b> 往上一點'];if(s.d<8&&s.u<12.9+k('tDown',.5))return['tDown','按 <b>→</b> 往下一點'];
  if(s.d>-3&&s.v>9.5-k('tBrake',.8))return['tBrake','按住 <b>↓</b> 減速，讓浪追上來'];return s.d>-3?['tWait','放開 <b>↓</b>，等浪蓋過頭頂']:['tIn','按住 <b>↑</b>，待在浪裡']},
 next(){return this.steps.find(p=>!this.done[p.id])},
 warn(s){
  if(s.mode==='air')return s.vel[1]<-1&&(Math.abs(s.yawV)>2.5||Math.abs(s.flipV)>2.5)&&s.pos[1]-s.airBase<1.5?['wAir','快落水了，放開方向鍵']:null;
  if(s.mode!=='ride'||s.ride<1)return null;
  if(s.p>.56&&s.u<11.9)return['wLip','浪頂要蓋下來了，按 <b>→</b> 往下'];
  if(s.p>(s.u>15?.55:.64)&&s.v<s.vp+1)return s.u>14.9&&s.th<.1?['wFoam2','白浪追上來了！按住 <b>↑</b>，輕點 <b>←</b>']:['wFoam','白浪追上來了！按住 <b>↑</b>'];
  if(s.d>68)return['wFar','跑太前面了，按 <b>↓</b> 等浪'];
  if(s.v<6&&!(s.I&&s.I.y<0))return s.u>14.9&&s.th<.1?['wSlow2','快沒速度了，按住 <b>↑</b>，輕點 <b>←</b>']:s.u>14.9?['wSlow3','快沒速度了，按住 <b>↑</b>']:['wSlow','快沒速度了，按 <b>→</b> 往下衝'];return null},
 // 回傳 {k,cls,label,html}；沒有要顯示的回傳 null
 tick(dt){const s=S,I=s.I||{x:0,y:0};if(s.demo||s.paused)return this.cur;let r=null;
  if(s.mode==='ride'||s.mode==='air')for(const p of this.steps)if(!this.done[p.id]&&(p===this.next()||p.n===0)&&p.f(s,I)){this.need[p.id]=(this.need[p.id]||0)+dt;
   if(this.need[p.id]>=p.n){const shown=this.on&&(this.key===p.id||p.id==='tube');this.done[p.id]=true;this.save();if(shown){this.ok=.9;this.okT=p.t}}}
  this.hold-=dt;this.ok-=dt;
  if(s.mode==='paddle'&&!s.standing)r=s.d<40?{k:'go',cls:'go',html:'就是現在！按 <b>空白鍵</b> 起乘'}:{k:'wait',html:'浪來了，準備按 <b>空白鍵</b> 起乘'};
  else if(this.on&&s.mode!=='wipe'&&s.mode!=='paddle'){const w=this.warn(s);
   if(w)r={k:w[0],cls:'warn',html:w[1]};
   else if(this.hold>0&&this.cur&&this.cur.cls==='warn')r=this.cur;
   else if(s.mode==='air')r=s.airT<2.2?{k:'inAir',html:'<b>← →</b> 轉板　<b>↑ ↓</b> 空翻　<b>空白鍵</b> 抓板'}:null;
   else if(this.ok>0)r={k:'ok',cls:'ok',html:'✓ '+this.okT};
   else{const p=this.next(),q=p&&p.id==='tube'?this.tubeTip(s):null;if(p)r={k:q?q[0]:p.id,label:'提示 '+(this.steps.indexOf(p)+1)+' / '+this.steps.length,html:q?q[1]:p.t}}}
  if(r&&r.cls==='warn'&&r.k!==this.key)this.hold=.8;
  this.key=r?r.k:'';return this.cur=r}
};
Coach.load();
