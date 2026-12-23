'use strict';
// 角色動畫：關鍵姿勢混合 → 「裝配目標」(髖、脊椎、手腳) → 二階彈簧 (上身先動、髖後到) → IK 骨架 → 髮絲模擬
// 板座標：[前, 上(板面法線), 右]。角色右腳在前，面向板子左側（浪壁）。
const Anim=(function(){
// h 髖高, hx 前移, hb 臀後移, flex 前彎, side 前傾, py/cy/hy 骨盆/胸/頭轉向(0=朝浪壁, 1.57=朝前), roll 肩傾,
// 前手(前,上,朝浪), 後手, kd 後膝內收, curl 手指, hp 低頭
// 姿勢依真人影片逐格對照調整：手低而微彎 (伸展比約 .7–.8)、上身從髖部前折、後膝內扣；轉向分「壓低→伸展」兩段
const K={
 TRIM:[.77,-.02,.06,.66,.34,.50,.92,1.40,.04, .29,-.35,.15, -.33,-.20,.03, .66,.38,.02],
 LOW:[.62,-.01,.10,.92,.40,.50,.95,1.42,.06, .31,-.33,.16, -.35,-.14,.04, .74,.34,.02],
 BOT:[.42,.03,.12,1.02,.24,.50,.72,.78,-.10,.33,-.17,.22,-.24,-.32,.20,.50,.25,.02],
 BOT2:[.68,.05,.05,.60,.30,.42,.52,.50,-.16, .36,.00,.22, -.30,-.24,.14, .55,.25,.04],
 CUT:[.45,-.06,.17,.92,.04,.62,1.20,2.05,.08, .36,-.16,.10, -.22,-.24,.18, .7,.3,.02],
 CUT2:[.68,-.07,.13,.50,.00,.78,1.50,2.25,.14, .38,-.12,-.20, -.40,-.10,.14, .45,.22,.02],
 PUP:[.82,.01,.04,.42,.28,.5,.92,1.38,-.04, .33,-.20,.20, -.32,-.14,.10, .5,.3,0],
 PDN:[.52,.00,.14,.98,.34,.5,.90,1.36,.02, .25,-.36,.16, -.33,-.24,.02, .78,.4,.04],
 STALL:[.58,-.17,.12,.50,-.16,.4,.80,1.30,-.12, .34,-.08,.16, -.22,-.30,.28, .6,.25,0],
 TUBE:[.41,.00,.17,1.04,.14,.5,.92,1.42,.05, .34,-.18,.14, -.30,-.10,.30, .85,.3,-.02],
 CHARGE:[.40,.01,.17,1.08,.30,.45,.82,1.25,0,.28,-.34,.15,-.38,-.12,-.04,.70,.5,.04],
 AUP:[.78,.02,.03,.38,.18,.5,.88,1.25,-.10,.33,-.10,.24,-.36,-.18,.08,.55,.2,.04],
 TUCK:[.47,.02,.12,1.04,.40,.55,.92,1.35,.06,.30,-.34,.20,-.37,-.14,.10,.85,.28,-.10],
 GRAB:[.37,.00,.12,1.08,.04,.5,.75,1.30,.12, .38,.02,-.14, -.10,-.4,.2, .7,.35,-.08],
 ADN:[.76,.02,.06,.66,.34,.5,.88,1.25,.02,.33,-.27,.20,-.37,-.12,.12,.80,.22,-.28],
 LAND:[.36,.03,.17,1.14,.36,.5,.88,1.32,0,.30,-.30,.18,-.38,-.12,.08,.70,.2,.0],
 POP:[.41,.03,.13,1.10,.22,.55,.92,1.35,.02,.16,-.36,.19,-.12,-.35,.22,.70,.35,.04]};
// rig channels: 24 vec3
const C={hip:0,sp:1,sp2:2,pf:3,cs:4,hf:5,hu:6,aF:7,aB:8,dF:9,dB:10,kF:11,kB:12,wF:13,wB:14,eF:15,eB:16,nF:17,nB:18,gF:19,gB:20,mx:21};
const NC=22,X=new Float64Array(NC*3),VX=new Float64Array(NC*3),W0=new Float64Array(NC).fill(13),ZZ=new Float64Array(NC).fill(.85);
const sp=(k,w,z)=>{W0[C[k]]=w;ZZ[C[k]]=z};
sp('hip',13,.72);sp('sp',12,.8);sp('sp2',11,.7);sp('pf',10,.85);sp('cs',13,.75);sp('hf',15,.9);sp('hu',12,.9);sp('wF',10.5,.55);sp('wB',9.5,.52);sp('eF',9,.8);sp('eB',9,.8);
for(const k of['aF','aB','dF','dB'])sp(k,26,1);for(const k of['kF','kB'])sp(k,14,.9);for(const k of['nF','nB','gF','gB','mx'])sp(k,13,.9);
const st={init:true,cv:0,pump:0,ph:0,stall:0,chg:0,land:0,mode:'',cvH:0,cvL:0,tp:0,ts:0,rise:0,airW:0,yawV:0,spinL:0,acc:[0,0,0],lastV:null,U:[0,1,0],t:0,q:1};
const bl=(a,b,w)=>{if(w<=0)return a;const o=new Array(a.length);for(let i=0;i<a.length;i++)o[i]=a[i]+(b[i]-a[i])*w;return o};
// 逐欄權重混合：頭先轉、胸跟上、髖最後
const blc=(a,b,w,lead,lag)=>{const o=a.slice();for(let i=0;i<a.length;i++){const k=i===7?lead:i<3||i===5||i===15?lag:w;o[i]=a[i]+(b[i]-a[i])*clamp(k,0,1)}return o};
const v3=(f,u,w,B)=>[B.F[0]*f+B.U[0]*u+B.W[0]*w,B.F[1]*f+B.U[1]*u+B.W[1]*w,B.F[2]*f+B.U[2]*u+B.W[2]*w];
function standRig(P,U,wu,n){const Fd=V.norm(V.mad([1,0,0],U,-U[0])),W=V.cross(U,Fd),B={F:Fd,U,W};
 const[h,hx,hb,flex,side,py,cy,hy,roll,fx,fy,fz,bx,by,bz,kd,curl,hp]=P;const R={};
 const yaw=a=>v3(Math.sin(a),0,Math.cos(a),B);
 R.hip=V.add([-.02,.045,.02],v3(hx+n(0)*.012,h+n(1)*.010,-hb+n(2)*.012,B));
 R.sp=v3(side*.6,Math.cos(flex*.62),Math.sin(flex*.62),B);R.sp2=v3(side*1.4+.24*Math.sin(cy),Math.cos(flex*1.12),Math.sin(flex*1.12),B);
 R.pf=yaw(py);
 // shoulder axis (person's right = front), tilted by roll
 const cf=yaw(cy),up2=V.norm(R.sp2);let sd=V.norm(V.cross(cf,up2));R.cs=V.norm(V.mad(sd,up2,-roll));
 const hd=yaw(hy);R.hf=V.norm(V.mad(hd,U,hp));R.hu=V.norm(V.add(V.mul(wu,.62),V.mul(U,.5)));
 R.aF=[.33,.117,.045];R.aB=[-.37,.115,.055];R.dF=V.norm([.50,0,-1]);R.dB=V.norm([.02,0,-1]);
 R.kF=v3(.62,.15,.85,B);R.kB=v3(.10+kd*1.05,.42-kd*.75,.85-kd*.40,B);
 // hand targets are stored relative to the shoulders; resolved after the torso
 R.wF=v3(fx,fy+n(3)*.018,fz+n(4)*.015,B);R.wB=v3(bx,by+n(5)*.022,bz+n(6)*.015,B);
 R.eF=v3(-.25,-.62,-.75,B);R.eB=v3(-.30,-.50,-.80,B);
 R.nF=v3(-.05,-1,.18,B);R.nB=v3(-.1,-1,.10,B);R.gF=[curl,.35,0];R.gB=[curl*.9,.4,0];R.mx=[1,0,0];return R}
// 肢段長度取自人體模型
const{SH,UA,FA,TH,CA,hipW:HW}=Body.L,T_SP=Body.L.spine*.49,T_SP2=Body.L.spine*.51;
function torso(R){const s1=V.norm(R.sp),s2=V.norm(R.sp2),waist=V.mad(R.hip,s1,T_SP*.62),mid=V.mad(R.hip,s1,T_SP),chest=V.mad(mid,s2,T_SP2);let cs=V.norm(V.mad(R.cs,s2,-V.dot(R.cs,s2)));const cf=V.cross(s2,cs);
 return{s1,s2,waist,mid,chest,cs,cf,shF:V.add(V.mad(V.mad(chest,cs,SH),s2,.030),V.mul(cf,.012)),shB:V.add(V.mad(V.mad(chest,cs,-SH),s2,.030),V.mul(cf,.012))}}
const ab=(R,o)=>{const t=torso(R);R.wF=V.sub(o.wF,t.shF);R.wB=V.sub(o.wB,t.shB);return R};
// absolute key rigs for paddling and the pop-up
function proneRig(t){const R={hip:[-.24,.165,0],sp:[1,.16,0],sp2:[1,.42,0],pf:[.05,-1,0],cs:[0,0,1],hf:[1,.05,0],hu:[-.15,1,0],aF:[-1.165,.15,.085],aB:[-1.16,.145,-.085],dF:[-1,.12+.10*Math.sin(t*4),.05],dB:[-1,.12-.1*Math.sin(t*4),-.05],kF:[0,-1,.1],kB:[0,-1,-.1],eF:[-.35,.75,.7],eB:[-.35,.75,-.7],nF:[-.6,-.7,0],nB:[-.6,-.7,0],gF:[.18,.05,0],gB:[.18,.05,0],mx:[1,0,0]};
 const s=t*4.0,p=(a,s1)=>[.34+.46*Math.cos(a),.02+(Math.sin(a)>0?.30:.24)*Math.sin(a),(.33+.05*Math.sin(a))*s1];return ab(R,{wF:p(-s,1),wB:p(-s+Math.PI,-1)})}
const push=()=>ab({hip:[-.24,.27,0],sp:[1,.34,0],sp2:[1,.72,0],pf:[.35,-1,0],cs:[0,0,1],hf:[1,-.02,0],hu:[-.1,1,0],aF:[-1.13,.14,.09],aB:[-1.12,.14,-.09],dF:[-.25,-1,0],dB:[-.25,-1,0],kF:[0,-1,.1],kB:[0,-1,-.1],eF:[-.9,.25,.5],eB:[-.9,.25,-.5],nF:[0,-1,0],nB:[0,-1,0],gF:[.02,.3,1],gB:[.02,.3,1],mx:[1,0,0]},{wF:[.30,.085,.20],wB:[.30,.085,-.20]});
const plant=()=>ab({hip:[-.27,.50,.01],sp:[1,.10,-.05],sp2:[1,.16,-.05],pf:[.30,-.95,-.12],cs:[.12,.05,1],hf:[1,.02,0],hu:[-.05,1,0],aF:[-.80,.30,.10],aB:[-.44,.115,-.03],dF:[-.6,-.8,-.1],dB:[.1,-.35,-.9],kF:[.5,-.8,.35],kB:[.6,-.5,-.5],eF:[-.8,.25,.6],eB:[-.8,.25,-.6],nF:[0,-1,0],nB:[0,-1,0],gF:[.02,.3,1],gB:[.02,.3,1],mx:[1,0,0]},{wF:[.30,.085,.20],wB:[.30,.085,-.20]});
const pike=()=>ab({hip:[-.14,.55,.04],sp:[.95,.18,-.12],sp2:[1,-.02,-.12],pf:[.25,-.8,-.5],cs:[.30,.1,1],hf:[1,-.05,-.1],hu:[0,1,0],aF:[.06,.20,.03],aB:[-.39,.10,.02],dF:[.6,-.15,-.8],dB:[.05,-.15,-.95],kF:[1,.35,.25],kB:[.5,-.6,-.6],eF:[-.6,.2,.8],eB:[-.5,.2,-.8],nF:[0,-1,0],nB:[0,-1,0],gF:[.03,.3,1],gB:[.03,.3,1],mx:[1,0,0]},{wF:[.34,.085,.20],wB:[.32,.085,-.20]});
const mixR=(a,b,w)=>{const o={};for(const k in C)o[k]=V.lerp(a[k],b[k],w);return o};
const toLocal=(v,w)=>[V.dot(v,w.F),V.dot(v,w.N),V.dot(v,w.R)];
function world(s){const wipe=s.mode==='wipe',F=wipe?s.body.F:s.F,bN=wipe?s.body.N:s.bankN,R=V.norm(V.cross(F,bN)),N=V.cross(R,F);return{F,N,R,org:wipe?V.mad(s.body.p,N,-.75):s.pos}}
function target(dt){const s=S,I=s.I||{x:0,y:0,j:false},t=st.t,w=world(s);const wu=toLocal([0,1,0],w);
 const n=i=>Math.sin(t*(1.3+i*.37)+i*2.1)*.6+Math.sin(t*(2.9+i*.53)+i*4.7)*.4;
 if(s.mode!==st.mode){if(st.mode==='air'&&s.mode==='ride'){st.land=1;st.kick=1}if(st.mode==='paddle'&&s.mode==='ride')st.rise=1;if(s.mode==='air')st.airT=0;st.mode=s.mode}
 if(st.kick>.002){const q=st.kick*(1-Math.exp(-30*dt));st.kick-=q;VX[C.hip*3+1]-=3.4*q;VX[C.wF*3+1]-=2.6*q;VX[C.wB*3+1]-=2.6*q} // landing impact, spread over ~60 ms
 st.cv=damp(st.cv,s.mode==='ride'?I.x:0,11,dt);{const x=s.mode==='ride'?I.x:0;st.cvH=damp(st.cvH,x,20,dt);st.cvL=damp(st.cvL,x,7,dt);if(x&&x!==st.ts){st.ts=x;st.tp=0}st.tp=x?st.tp+dt:st.tp+dt*.6;st.rise*=Math.exp(-dt*2.6)}
 st.pump=damp(st.pump,s.mode==='ride'&&I.y>0?1:0,6,dt);st.stall=damp(st.stall,s.mode==='ride'&&I.y<0?1:0,6,dt);
 st.chg=damp(st.chg,s.mode==='ride'&&I.j?clamp(.4+s.charge,0,1):0,9,dt);st.ph+=dt*8.2;st.land*=Math.exp(-dt*2.9);st.airW=damp(st.airW,s.mode==='air'?1:0,14,dt);
 // balance: the body lines up with apparent gravity, not with the deck
 let U=[0,1,0];
 if(s.mode==='ride'){const ac=(s.dth||0)*s.v*.17;let g=V.add(V.mul(wu,9.8),[-(s.dv||0)*.35,3+.4*Math.abs(ac),ac]);g=V.norm(g);let ang=Math.acos(clamp(g[1],-1,1)),mx=.58;if(ang>mx){const ax=V.norm([g[0],0,g[2]]);g=V.add([0,Math.cos(mx),0],V.mul(ax,Math.sin(mx)))}U=g;U[0]=clamp(U[0],-.30,.30);U=V.norm(U)}
 st.U=V.norm(V.lerp(st.U,U,1-Math.exp(-7*dt)));
 if(s.mode==='wipe'){const R=standRig(K.AUP,[0,1,0],[0,1,0],n),f=(i,k)=>Math.sin(t*(4.4+i*.7)+i*1.9)*k,e=Math.exp(-s.wipeT*.35);
  R.hip=[0,.75,0];R.sp=[f(0,.4),1,f(1,.4)];R.sp2=[f(2,.6),1,f(3,.6)-.3];R.hf=[.6,-.2+f(4,.4),-.8];R.hu=[f(5,.3),1,-.1];
  R.aF=[.30+f(6,.28),.10+f(7,.22)*e+.08,f(8,.3)-.1];R.aB=[-.32+f(9,.28),.14+f(10,.22)*e+.08,f(11,.3)-.05];R.dF=[.4,-.7,-.7];R.dB=[-.2,-.8,-.6];R.wF=[.35+f(12,.2),.15+f(13,.35),f(14,.35)-.1];R.wB=[-.35+f(15,.2),.15+f(16,.35),f(17,.35)-.1];R.gF=[.3,.6,0];R.gB=[.3,.6,0];return R}
 let P=K.TRIM;
 if(s.mode==='air'){const h=Wave.height(s.pos[0],s.pos[2]).y,cl=s.pos[1]-h,vy=s.vel[1],up=Math.exp(-s.airT*5.2),tl=cl/Math.max(-vy,1.5),op=.38*sstep(0,-5.5,vy),dn=op+(1-op)*sstep(1.5,-3,vy)*(1-sstep(.14,.72,tl));
  P=bl(K.TUCK,K.AUP,up);P=bl(P,K.GRAB,s.grab);P=bl(P,K.ADN,dn*(1-.6*s.grab));const yv=clamp((s.yawV||0)*.10,-.75,.75);P=P.slice();P[6]+=-yv*.8;P[7]+=-yv*1.2;P[9]-=Math.abs(yv)*.22;P[12]+=Math.abs(yv)*.22;P[11]+=Math.max(0,yv)*.2;P[14]+=Math.max(0,-yv)*.2;
  const fv=clamp(Math.abs(s.flipV||0)*.12,0,1);P=bl(P,K.TUCK,fv*.8).slice();P[0]-=fv*.07;
  // keep the rider alive during long hang time: arms balance in counter-phase, knees breathe, grabs get tweaked
  const a=s.airT,q=(1-fv*.8)*sstep(.25,.8,a),fr=1-s.grab,w1=Math.sin(a*3.4),w2=Math.sin(a*3.4+2.2),tw=s.tw||0;P[0]+=.035*Math.sin(a*2.6)*q*fr;P[8]+=.13*w1*q*fr;P[6]+=.16*Math.sin(a*2.1+1)*q*fr;P[10]+=(.10*w1)*q;P[9]+=.08*Math.cos(a*3.4)*q;P[13]+=.17*w2*q*fr;P[12]+=.09*Math.cos(a*3.4+2.2)*q*fr;
  P[1]-=.13*tw;P[5]+=.35*tw;P[6]-=.35*tw;P[8]+=.20*tw;P[9]-=.14*tw;P[10]+=.07*tw}
 else{P=bl(P,K.LOW,sstep(10,20,s.v)*.55).slice();{const a=Math.sin(t*1.9)+.5*Math.sin(t*3.1+1),b=Math.sin(t*2.3+2);P[0]+=.022*a;P[1]+=.028*b;P[6]+=.09*a;P[5]-=.05*a;P[8]+=.05*b;P[10]+=.045*Math.sin(t*2.7);P[13]+=.055*Math.sin(t*2.2+1.7);P[12]-=.03*a}P=bl(P,bl(K.PDN,K.PUP,.5+.5*Math.sin(st.ph)),st.pump*.8);P=bl(P,K.STALL,st.stall*(1-s.tube));P=bl(P,K.TUBE,clamp(s.tube*1.1,0,1));const ex=sstep(.22,.75,st.tp),q=1-.45*s.tube;P=blc(P,bl(K.BOT,K.BOT2,ex),-st.cv*q,-st.cvH*q,-st.cvL*q);P=blc(P,bl(K.CUT,K.CUT2,ex),st.cv*q,st.cvH*q,st.cvL*q);P=bl(P,K.CHARGE,st.chg*(1-.35*Math.abs(st.cv)));P=bl(P,K.LAND,sstep(0,.75,st.land)*(1-.4*Math.abs(st.cv)));P=bl(P,K.POP,sstep(.05,.85,st.rise))}
 let R=standRig(P,st.U,wu,n);
 if(s.mode==='air'&&s.grab>.01){const tr=torso(R),g=V.sub([.02,.115,-.275],tr.shB);R.wB=V.lerp(R.wB,g,s.grab);R.nB=V.lerp(R.nB,[0,.2,1],s.grab);R.gB=V.lerp(R.gB,[1.0,.1,0],s.grab);R.eB=V.lerp(R.eB,[-.5,.2,-.9],s.grab)}
 // trailing hand reaches for the wave face in bottom turns and inside the tube
 st.drag=null;if(s.mode==='ride'){const dw=Math.max(sstep(.15,.85,-st.cv)*.95,sstep(.3,.9,s.tube)*.9)*(1-.7*st.chg);if(dw>.01){const tr=torso(R),sh=ptW(w,tr.shB),des=ptW(w,V.add(tr.shB,V.add(R.wB,[-.05,-.02,-.12]))),cost=u=>{const P=Wave.pos(des[0],u),r=V.len(V.sub(P,sh));return V.len(V.sub(P,des))+Math.max(0,r-.49)*5+Math.max(0,.30-r)*3};
  let b=s.u,bc=1e9;for(let u=s.u-3.2;u<=s.u+.3;u+=.25){const c=cost(u);if(c<bc){bc=c;b=u}}let h=.125;for(let i=0;i<7;i++){const a=cost(b-h),c=cost(b+h);if(a<bc&&a<=c){bc=a;b-=h}else if(c<bc){bc=c;b+=h}h*=.6}
  const P=Wave.pos(des[0],b);let l=V.sub(toLocal(V.mad(V.sub(P,w.org),s.N,.035),w),tr.shB);const L=V.len(l);if(L>.52)l=V.mul(l,.52/L);R.wB=V.lerp(R.wB,l,dw);R.nB=V.lerp(R.nB,V.mul(toLocal(s.N,w),-1),dw*.7);R.gB=V.lerp(R.gB,[.10,.75,0],dw);const wr=ptW(w,out.J[63]||out.J[10]||[0,0,0]);st.drag={p:wr,w:dw,d:V.len(V.sub(wr,P))}}}
 if(s.mode==='paddle'){const q=1-s.prone,a=proneRig(t);if(!s.standing)return a;const b=push(),d=plant(),c=pike(),l=standRig(K.POP,[0,1,0],wu,n);
  if(q<.22)return mixR(a,b,sstep(0,.22,q));if(q<.44)return mixR(b,d,sstep(.22,.44,q));if(q<.70)return mixR(d,c,sstep(.44,.70,q));return mixR(c,l,sstep(.70,1,q))}
 return R}
const out={J:[],guides:null};
// ---- 表情與視線：依狀態決定目標值，再平滑過去；眨眼時刻由遊戲時間決定，可重現 ----
const F0={jaw:.1,gr:.1,sm:0,sq:.3,br:.5,wd:0,bl:0,gy:0,gx:0},face={...F0},fs={joy:0,air:0,bt:1.6,bn:0};
function faceStep(dt,w){const f=face,s=S,cv=Math.min(1,Math.abs(s.carve||0)),t=st.t,g={jaw:.10+.16*cv,gr:.12+.50*cv,sm:0,sq:.30+.35*cv,br:.55+.40*cv,wd:0};
 const mx=(o,k)=>{for(const n in g)g[n]+=((o[n]||0)-g[n])*k};
 if(s.mode==='paddle'||s.prone>.5)mx({jaw:.22,gr:.35,sq:.35,br:.65},1);
 if(s.mode==='air'){fs.air+=dt;mx({jaw:.70,gr:.25,sm:.35,br:-.45,wd:.60},1);mx({jaw:.30,gr:.55,sm:.45,sq:.30,br:.30},clamp(s.grab||0,0,1))}
 else if(s.mode==='wipe'){fs.joy=0;fs.air=0;mx({jaw:.70,gr:.45,sq:1,br:-.2},1)}
 else{if(fs.air>.35)fs.joy=2;fs.air=0;const tb=clamp(s.tube||0,0,1),jq=clamp((Math.sin(t*1.25+2.6)+.35)/.8,0,1),jy=jq*jq*(3-2*jq);mx({jaw:.28,gr:.30,sm:.10,sq:.25,br:.55,wd:.15},tb);mx({jaw:.80,gr:.60,sm:1,sq:.40,br:.22,wd:.10},tb*jy);fs.joy=Math.max(0,fs.joy-dt);mx({jaw:.75,gr:.60,sm:1,sq:.45,br:.15},Math.min(1,fs.joy*1.4))}
 g.jaw+=.05*Math.sin(t*2.1)+.03*Math.sin(t*5.3);g.br+=.10*Math.sin(t*1.3+1);g.sq+=.06*Math.sin(t*1.9+2);
 for(const n in g)f[n]+=(g[n]-f[n])*(1-Math.exp(-dt*(n==='wd'||n==='jaw'?9:6)));
 if(t>fs.bt+.20){fs.bn++;fs.bt=t+1.7+2.4*Math.abs(Math.sin(fs.bn*12.9898)*43758.5453%1)}const b=(t-fs.bt)/.20;f.bl=b>0&&b<1?Math.min(1,1.35*Math.sin(Math.PI*Math.pow(b,.7))):0;
 // 視線：看行進方向（騰空時看落點），加上小幅度的掃視
 const J=out.J;if(!J[25])return;let d=s.mode==='air'?V.norm(V.add(s.vel,[0,-5,0])):s.mode==='wipe'?dirW(w,J[25]):V.norm(V.add(s.F,[0,s.tube>.5?.10:-.06,0]));
 const a=V.dot(d,dirW(w,J[23])),u=V.dot(d,dirW(w,J[24])),z=Math.max(.05,V.dot(d,dirW(w,J[25]))),q=Math.floor(t*1.1),n=k=>Math.sin(q*k)*.05,gx=clamp(Math.atan2(a,z),-.42,.42)+n(12.7),gy=clamp(Math.atan2(u,Math.hypot(a,z))-.06,-.28,.07)+n(7.3)*.5,k=1-Math.exp(-dt*22);
 f.gx+=(gx-f.gx)*k;f.gy+=(gy-f.gy)*k;if(face.test)Object.assign(f,face.test)}
// Bend direction with memory: when the pole hint is nearly parallel to the limb the elbow/knee keeps its last plane instead of flipping
const bend={};
function limb(id,a,b,l1,l2,pole,dt,rate){const ax=V.norm(V.sub(b,a)),Lm=(l1+l2)*.995,so=(l1+l2)*(rate<20?.07:.025),D=V.len(V.sub(b,a));if(D>Lm-so)b=V.mad(a,ax,Lm-so*Math.exp(-(D-Lm+so)/so)); // soft reach limit
 const p=V.norm(pole),t=V.mad(p,ax,-V.dot(p,ax)),m=V.len(t);let d=bend[id];if(!d||!dt)d=m>1e-4?V.norm(t):[0,1,0];else{d=V.norm(V.mad(d,ax,-V.dot(d,ax)));const c=m>1e-4?clamp(V.dot(d,t)/m,-1,1):1,an=Math.acos(c);if(an>1e-4){const k=1-Math.exp(-rate*Math.min(1,m*1.6)*dt),st1=Math.min(an*k,(rate>20?8:11)*dt);let s=V.cross(d,V.mul(t,1/m));let l=V.dot(s,ax)>=0?1:-1;d=V.rot(d,ax,l*st1)}}
 bend[id]=d;return ik(a,b,l1,l2,d)}
// knees never sink into the deck: near it the leg opens outwards around the hip-ankle axis
function leg(id,a,b,pole,out,dt){const r=limb(id,a,b,TH,CA,pole,dt,26);if(S.mode==='wipe')return r;const ax=V.norm(V.sub(r[1],a)),x=V.dot(V.sub(r[0],a),ax),c=V.mad(a,ax,x),q=V.sub(r[0],c),h=V.len(q),fl=.095,k=.04,y=r[0][1],o=Math.max(k-Math.abs(y-fl),0)/k,yd=Math.max(y,fl)+o*o*k*.25,m=Math.sqrt(Math.max(1e-6,1-ax[1]*ax[1]));if(yd-y<1e-5||h<1e-4)return r;
 const e1=V.norm(V.mad([0,1,0],ax,-ax[1]));let e2=V.cross(ax,e1);if(e2[2]*out<0)e2=V.mul(e2,-1);const cs=clamp((yd-c[1])/(h*m),-1,1),sg=V.dot(q,e2)<-.35*h?-1:1,d=V.add(V.mul(e1,cs),V.mul(e2,sg*Math.sqrt(1-cs*cs)));bend[id]=d;return[V.mad(c,d,h),r[1]]}
function solve(dt=0){const g=k=>{const i=C[k]*3;return[X[i],X[i+1],X[i+2]]},R={};for(const k in C)R[k]=g(k);const J=out.J,t=torso(R);
 // pelvis frame
 const pu=t.s1;let pf=V.norm(V.mad(R.pf,pu,-V.dot(R.pf,pu)));const ps=V.cross(pf,pu);const hipF=V.add(V.mad(R.hip,ps,HW),V.mul(pu,-.035)),hipB=V.add(V.mad(R.hip,ps,-HW),V.mul(pu,-.035));
 const lF=leg('kF',hipF,R.aF,R.kF,1,dt),lB=leg('kB',hipB,R.aB,R.kB,-1,dt);
 const wF=V.add(t.shF,R.wF),wB=V.add(t.shB,R.wB),aF=limb('eF',t.shF,wF,UA,FA,R.eF,dt,18),aB=limb('eB',t.shB,wB,UA,FA,R.eB,dt,18);
 const neck=V.mad(V.mad(t.chest,t.s2,Body.L.neck),t.cf,.005);let hu=V.norm(V.add(R.hu,V.mul(t.s2,.35))),hf=V.norm(V.mad(R.hf,hu,-V.dot(R.hf,hu)));
 // 頭部小幅轉動，管浪裡微微抬頭
 if(S.mode!=='wipe'){const t=st.t,hy=.12*clamp(S.tube||0,0,1)+.035*Math.sin(t*1.7),r=V.cross(hf,hu),yw=.07*Math.sin(t*1.1)+.03*Math.sin(t*2.9+1);hf=V.norm(V.add(hf,V.add(V.mul(hu,hy),V.mul(r,yw))));hu=V.norm(V.mad(hu,hf,-V.dot(hu,hf)))}
 // neck limit: never look further than ~80 deg from the chest
 const cd=V.dot(hf,t.cf);if(cd<.15){hf=V.norm(V.mad(hf,t.cf,.15-cd))}const hs=V.cross(hf,hu);const head=V.add(V.mad(neck,V.norm(V.add(V.mul(t.s2,.6),V.mul(hu,.6))),.084),V.add(V.mul(hu,.045),V.mul(hf,.042)));
 J[0]=R.hip;J[1]=t.waist;J[2]=t.chest;J[3]=neck;J[4]=head;J[5]=t.shF;J[6]=aF[0];J[7]=aF[1];J[8]=t.shB;J[9]=aB[0];J[10]=aB[1];J[11]=hipF;J[12]=lF[0];J[13]=lF[1];J[14]=hipB;J[15]=lB[0];J[16]=lB[1];
 J[17]=ps;J[18]=pu;J[19]=pf;J[20]=t.cs;J[21]=t.s2;J[22]=t.cf;J[23]=hs;J[24]=hu;J[25]=hf;
 const foot=(d,kn,an)=>{d=V.norm(d);const sh=V.norm(V.sub(kn,an));let u=[0,1,0];if(Math.abs(d[1])>.35)u=V.norm(V.mad(sh,d,-V.dot(sh,d)));else u=V.norm(V.mad(u,d,-d[1]));return[d,u]};
 const f1=foot(R.dF,J[12],J[13]),f2=foot(R.dB,J[15],J[16]);J[26]=f1[0];J[27]=f1[1];J[28]=f2[0];J[29]=f2[1];
 hand(J,30,J[6],J[7],R.nF,R.gF,1);hand(J,52,J[9],J[10],R.nB,R.gB,-1)}
// hand: dir, palm normal, then 5 fingers x 4 joints
const FG=[[.030,.030,.040,.032,.026],[.088,.0285,.046,.028,.022],[.092,.0095,.051,.032,.024],[.087,-.0105,.047,.030,.023],[.078,-.0285,.036,.022,.019]];
function hand(J,o,el,wr,nT,g,sd){const fa=V.norm(V.sub(wr,el));let pn=V.norm(V.mad(nT,fa,-V.dot(nT,fa)));let d=fa;
 // flat on the deck / on the rail when g[2]=1, otherwise relaxed wrist
 const ex=g[2];if(ex>.01){pn=V.norm(V.lerp(pn,nT,ex));d=V.norm(V.lerp(fa,V.norm(V.mad([1,0,0],pn,-pn[0])),ex*.9));d=V.norm(V.mad(d,pn,-V.dot(d,pn)))}else{d=V.norm(V.mad(fa,pn,-.16));pn=V.norm(V.mad(pn,d,-V.dot(pn,d)))}
 const y=V.mul(V.cross(d,pn),sd);J[o]=d;J[o+1]=pn;const at=(p,a,b,c)=>V.add(p,V.add(V.add(V.mul(d,a),V.mul(y,b)),V.mul(pn,c)));
 for(let f=0;f<5;f++){const q=FG[f],k=o+2+f*4;let p=at(wr,q[0],q[1],f?-.002:.010);J[k]=p;
  if(!f){const c=g[0];let dx=.62-.1*c,dy=.74-.45*c,dz=.18+.55*c;for(let j=0;j<3;j++){const l=Math.hypot(dx,dy,dz);p=at(p,dx/l*q[2+j],dy/l*q[2+j],dz/l*q[2+j]);J[k+1+j]=p;dx+=.22;dy-=.25;dz+=.10+.2*c}continue}
  const wob=.5+.5*Math.sin(st.t*1.7+f*1.3+o),c=g[0]*(1+.13*(f-1))+.05*wob,yw=(2.3-f)*.135*g[1]+(f==4?-.05:0);let an=c*.75;for(let j=0;j<3;j++){const ca=Math.cos(an),L=q[2+j];p=at(p,ca*Math.cos(yw)*L,ca*Math.sin(yw)*L,Math.sin(an)*L);J[k+1+j]=p;an+=c*(j?.75:1.25)}}}
function step(R,dt){let i=0;for(const k in C){const o=C[k],w=W0[o],z=ZZ[o],v=R[k];const dir=k!=='hip'&&k!=='aF'&&k!=='aB'&&k!=='wF'&&k!=='wB'&&k!=='gF'&&k!=='gB'&&k!=='mx';const t=dir?V.norm(v):v;
  for(let a=0;a<3;a++){i=o*3+a;const acc=w*w*(t[a]-X[i])-2*z*w*VX[i];VX[i]+=acc*dt;X[i]+=VX[i]*dt}}}
// ---- hair guides ----
const NG=96,NN=8,G={p:null,q:null,root:[],len:[],fr:[],dat:new Float32Array(NG*NN*4)};
(function(){let k=0,i=0;while(k<NG&&i<20000){const y=1-2*((i*.7548776662+.13)%1),r=Math.sqrt(Math.max(0,1-y*y)),a=i*.569840291*2*Math.PI;i++;const v=[r*Math.cos(a),y,r*Math.sin(a)];if(!scalp(v))continue;G.root.push(v);const fr=v[2]>.36&&v[1]<.86&&Math.sin(k*7.7)>-.35?1:0;G.fr.push(fr);G.len.push((.128+.040*Math.sin(k*12.9))*(fr?(k%3?.55:.80):v[2]>.45?.85:1)*(v[1]<-.1?.62:1));k++}})();
// head-local unit dir [side, up, face] inside the hairline?
function scalp(v,m=0){const a=v[0],y=v[1]-m,z=v[2]+m*.3;const s=Math.abs(a);if(z>.62-.15*s*s&&y<.53+.10*s)return false;if(z>.25&&y<.53+.10*s-(.62-z)*1.05)return false;if(z>-.12&&y<.02)return false;return y>-.52}
const HR=Body.HR; // skull radii
function headP(w){const J=out.J,A=[23,24,25].map(i=>dirW(w,J[i])),c=V.mad(V.mad(ptW(w,J[4]),A[1],Body.HC[0]),A[2],Body.HC[1]);return{c,A}}
const dirW=(w,p)=>[w.F[0]*p[0]+w.N[0]*p[1]+w.R[0]*p[2],w.F[1]*p[0]+w.N[1]*p[1]+w.R[1]*p[2],w.F[2]*p[0]+w.N[2]*p[1]+w.R[2]*p[2]];
const ptW=(w,p)=>V.add(w.org,dirW(w,p));
const hl=(H,v,m)=>{const x=v[0]*HR[0]*m,y=v[1]*HR[1]*m,z=v[2]*HR[2]*m,A=H.A;return[H.c[0]+A[0][0]*x+A[1][0]*y+A[2][0]*z,H.c[1]+A[0][1]*x+A[1][1]*y+A[2][1]*z,H.c[2]+A[0][2]*x+A[1][2]*y+A[2][2]*z]};
let lastH=null;
function hairStep(w,dt){const H=headP(w),s=S;const fresh=!G.p||!lastH||V.len(V.sub(H.c,lastH.c))>.8;const nk=ptW(w,out.J[3]);
 if(fresh){G.p=[];G.q=[];for(let i=0;i<NG;i++){const v=G.root[i],a=hl(H,v,1.0),L=G.len[i]/(NN-1);const down=V.norm(V.add(V.mul(H.A[1],-1),V.mul(H.A[2],-.25)));const nd=V.norm(V.sub(a,H.c));for(let j=0;j<NN;j++){const p=V.add(V.mad(a,nd,Math.min(j,2)*L*.6),V.mul(down,Math.max(0,j-1)*L*.9));G.p.push(p);G.q.push(p.slice())}}}
 lastH=H;const vel=s.mode==='air'?s.vel:s.mode==='wipe'?s.body.v:V.mul(s.F,s.v);
 // apparent wind; gusts keep it alive
 const gu=.75+.35*Math.sin(st.t*2.3)+.2*Math.sin(st.t*5.1),wx=-vel[0]*.72*gu,wy=-vel[1]*.30+.4,wz=-vel[2]*.55-3.0*gu;const h2=dt*dt,drag=s.mode==='wipe'?3.5:2.4;
 for(let i=0;i<NG;i++){const v=G.root[i],L=G.len[i]/(NN-1),b=i*NN,r=hl(H,v,1.0),nd=V.norm(V.sub(r,H.c));G.p[b]=r;G.q[b]=r.slice();
  // styled direction: back and down, following the scalp
  const fr=G.fr[i],sg=v[0]+.12>0?1:-1,st0=fr?V.norm(V.add(V.add(V.mul(nd,.75),V.mul(H.A[0],sg*(.55+.25*Math.sin(v[1]*9+v[0]*7)))),V.mul(H.A[1],-.62+.40*Math.sin(v[0]*10+1.2)))):V.norm(V.add(V.add(V.mul(nd,.80),V.mul(H.A[2],-.55)),V.mul(H.A[1],-.18)));
  for(let j=1;j<NN;j++){const p=G.p[b+j],q=G.q[b+j],e=1-j/NN;const tx=r[0]+st0[0]*L*j,ty=r[1]+st0[1]*L*j,tz=r[2]+st0[2]*L*j,k=(j===1?520:j===2?(fr?380:210):(fr?230:40)*e);const fl=Math.sin(st.t*9+i*1.7+j*.6)*2.2;
   const vx=(p[0]-q[0])/dt,vy=(p[1]-q[1])/dt,vz=(p[2]-q[2])/dt,m=Math.exp(-drag*dt);
   const ax=(wx-vx+vel[0]*0)*drag+(tx-p[0])*k,ay=-9.8+(wy)*drag*.6+(ty-p[1])*k+fl,az=(wz)*drag+(tz-p[2])*k+fl;
   // velocities are measured in the moving frame of the head so the wave-frame motion does not tear the hair
   const n=[p[0]+(p[0]-q[0])*m+(ax+vx*drag)*h2,p[1]+(p[1]-q[1])*m+ay*h2,p[2]+(p[2]-q[2])*m+az*h2];G.q[b+j]=p;G.p[b+j]=n}
  for(let it=0;it<4;it++)for(let j=1;j<NN;j++){const a=G.p[b+j-1],p=G.p[b+j];let d=V.sub(p,a),l=V.len(d)||1e-6,c=(l-L)/l;if(j===1){p[0]-=d[0]*c;p[1]-=d[1]*c;p[2]-=d[2]*c}else{const k=.5*c;p[0]-=d[0]*k*1.3;p[1]-=d[1]*k*1.3;p[2]-=d[2]*k*1.3;a[0]+=d[0]*k*.7;a[1]+=d[1]*k*.7;a[2]+=d[2]*k*.7}
   // skull ellipsoid and neck
   const e=V.sub(p,H.c),x=V.dot(e,H.A[0])/HR[0],y=V.dot(e,H.A[1])/HR[1],z=V.dot(e,H.A[2])/HR[2],r2=Math.hypot(x,y,z),mn=1.04+(j===1?.045:.075);if(r2<mn){const f=mn/(r2||1);const q=hl(H,[x,y,z],f);p[0]=q[0];p[1]=q[1];p[2]=q[2]}
   const e2=V.sub(p,nk),l2=V.len(e2);if(l2<.075){const f=.075/(l2||1);p[0]=nk[0]+e2[0]*f;p[1]=nk[1]+e2[1]*f;p[2]=nk[2]+e2[2]*f}}}}
function update(dt){st.t+=dt;const R=target(dt),w=world(S);if(st.init){for(const k in C){const v=(k==='hip'||k[0]==='a'||k[0]==='w'||k[0]==='g'||k==='mx')?R[k]:V.norm(R[k]);for(let a=0;a<3;a++){X[C[k]*3+a]=v[a];VX[C[k]*3+a]=0}}st.init=false;for(const k in bend)delete bend[k]}
 step(R,dt);solve(dt);faceStep(dt,w);
 // keep the hair in step with the head's own translation (the whole scene moves at ~15 m/s)
 if(G.p&&lastH){const H=headP(w),d=V.sub(H.c,lastH.c);if(V.len(d)<.8){const v=S.mode==='air'?S.vel:S.mode==='wipe'?S.body.v:null,k=1;for(let i=0;i<G.p.length;i++){const p=G.p[i],q=G.q[i];for(let a=0;a<3;a++){p[a]+=d[a]*k;q[a]+=d[a]*k}}lastH.c=H.c}}
 hairStep(w,dt);ropeStep(w,dt)}
// ---- leash: verlet rope from the rear ankle to the tail plug ----
const RN=18,RLM=1.65/(RN-1),rope={p:null,q:null};let ropeO=null;
function ropeStep(w,dt){const s=S,J=out.J,kn=V.norm(V.sub(J[15],J[16])),a=ptW(w,V.add(V.mad(J[16],kn,.035),V.mul(J[28],-.042))),bR=V.norm(V.cross(s.F,s.bankN)),bN=V.cross(bR,s.F),wipe=s.mode==='wipe',b=V.add(s.pos,V.add(V.mul(s.F,-.90),V.mul(bN,.075)));
 if(!rope.p){rope.p=[];rope.q=[];for(let i=0;i<RN;i++){const t=i/(RN-1),p=V.add(V.lerp(a,b,t),V.add(V.mul(bR,.30*Math.sin(t*3.14)),V.mul(bN,.03)));rope.p.push(p);rope.q.push(p.slice())}ropeO=a}
 const RL=RLM*(wipe?1:.82-.37*clamp(s.prone||0,0,1));const d=V.sub(a,ropeO);ropeO=a;const far=V.len(d)>1.5,ship=far||!wipe||1;const vel=s.mode==='air'?s.vel:wipe?s.body.v:V.mul(s.F,s.v),dr=wipe?4:1.6,m=Math.exp(-dr*dt),h2=dt*dt;
 for(let i=0;i<RN;i++){const p=rope.p[i],q=rope.q[i];if(ship)for(let k=0;k<3;k++){p[k]+=d[k];q[k]+=d[k]}const n=[0,0,0];for(let k=0;k<3;k++)n[k]=p[k]+clamp((p[k]-q[k])*m,-.12,.12)+(-vel[k]*dr*.55-(k===1?9.8:0))*h2;rope.q[i]=p;rope.p[i]=n}
 for(let it=0;it<10;it++){rope.p[0]=a.slice();rope.p[RN-1]=b.slice();for(let i=2;i<RN;i++){const u=rope.p[i-2],v=rope.p[i],e=V.sub(v,u),l=V.len(e)||1e-6,mn=RL*1.72;if(l>=mn)continue;const c=(l-mn)/l*.30;for(let k=0;k<3;k++){const h=e[k]*c;u[k]+=h;v[k]-=h}}for(let i=1;i<RN;i++){const u=rope.p[i-1],v=rope.p[i],e=V.sub(v,u),l=V.len(e)||1e-6;if(l<RL*.9)continue;const c=(l-RL)/l*.5,A=i===1?0:i===RN-1?2:1,B=2-A;for(let k=0;k<3;k++){u[k]+=e[k]*c*A;v[k]-=e[k]*c*B}}
  // rest on the deck, or on the water beside it
  if(it>5&&!wipe)for(let i=1;i<RN-1;i++){const e=V.sub(rope.p[i],s.pos),f=V.dot(e,s.F),r=V.dot(e,bR),y=V.dot(e,bN),lo=f>-1.02&&Math.abs(r)<.25?.052:s.mode==='air'?-9:-.01;if(y<lo){const k=lo-y;rope.p[i]=V.mad(rope.p[i],bN,k);rope.q[i]=V.lerp(V.mad(rope.q[i],bN,k),rope.p[i],.12)}}}
 rope.p[0]=a.slice();rope.p[RN-1]=b.slice()}
const LS=68,ropeD=new Float32Array(LS*2*8);
function ropeData(){if(!rope.p)return ropeD;const R=rope.p;for(let i=0;i<LS;i++){const t=i/(LS-1)*(RN-1),k=Math.min(RN-2,t|0),f=t-k,p0=R[Math.max(0,k-1)],p1=R[k],p2=R[k+1],p3=R[Math.min(RN-1,k+2)],P=[0,0,0],T=[0,0,0];for(let a=0;a<3;a++){const A=-p0[a]+p2[a],B=2*p0[a]-5*p1[a]+4*p2[a]-p3[a],D=-p0[a]+3*p1[a]-3*p2[a]+p3[a];P[a]=.5*(2*p1[a]+A*f+B*f*f+D*f*f*f);T[a]=.5*(A+2*B*f+3*D*f*f)}
  for(let e=0;e<2;e++)ropeD.set([P[0],P[1],P[2],e*2-1,T[0],T[1],T[2],i/(LS-1)],(i*2+e)*8)}return ropeD}
return{update,out,face,bend,ropeData,LS,rope,NG,NN,G,HR,scalp,world,headP,ptW,dirW,st,reset(){st.init=true;st.mode=S.mode;st.land=0;st.kick=0;st.cv=st.cvH=st.cvL=st.tp=st.ts=st.rise=0;st.U=[0,1,0];st.t=0;G.p=null;rope.p=null;Object.assign(face,F0);fs.joy=fs.air=fs.bn=0;fs.bt=1.6},
 guideData(o){if(!G.p)update(1/120);const d=G.dat;for(let i=0;i<NG*NN;i++){const p=G.p[i];d[i*4]=p[0]-o[0];d[i*4+1]=p[1]-o[1];d[i*4+2]=p[2]-o[2];d[i*4+3]=1}return d}};
})();
window.Anim=Anim;
