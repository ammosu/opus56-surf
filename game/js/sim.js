'use strict';
// 遊戲邏輯。騎乘狀態以浪面參數座標 (x,u) 積分：u 沿橫截面，x 沿浪峰線；騰空時改為 3D 彈道。
const S={mode:'title',time:0,x:0,u:12,th:0,v:9,pos:[0,0,0],F:[1,0,0],N:[0,1,0],bankN:[0,1,0],roll:0,crouch:.4,carve:0,charge:0,prone:0,air:0,grab:0,score:0,mult:1,comboT:0,best:0,tubeT:0,tube:0,d:20,p:.2,H:8,
 vel:[0,0,0],yaw:0,flip:0,airT:0,wipeT:0,tT:0,trail:[],shake:0,wet:0,paused:false,demo:true,vp:10.5,ride:0,maxAir:0,longTube:0,scale:1,pump:0,falls:0,body:null,fade:1,msgs:[]};
try{S.best=+localStorage.getItem('surfBest')||0}catch(e){}
const Keys={};
const Part={N:14000,i:0,data:null,dirty:[],add(p,v,life,size,kind,al){const o=this.i*12,d=this.data;d[o]=p[0];d[o+1]=p[1];d[o+2]=p[2];d[o+3]=Wave.t+rnd(.012);d[o+4]=v[0];d[o+5]=v[1];d[o+6]=v[2];d[o+7]=life;d[o+8]=size;d[o+9]=kind;d[o+10]=al;d[o+11]=Math.random();this.dirty.push(this.i);this.i=(this.i+1)%this.N}};
Part.data=new Float32Array(Part.N*12).fill(-99);
// splash crown: droplets leave in fingers from a ring, fast ones thin, slow ones thick
function burst(p,base,n,pow,size){n=Math.round(n*2.6);const ph=rnd(6.283),nf=4+Math.floor(rnd(4));for(let i=0;i<n;i++){const a=rnd(6.283),fg=.42+.58*Math.pow(Math.abs(Math.sin(a*nf*.5+ph+.6*Math.sin(a*2+ph))),1.6),t=Math.sqrt(rnd(.04,1)),rg=.45+.10*pow,k=i%14?1:0,ca=Math.cos(a),sa=Math.sin(a),j=pow*.07;
 const sp=pow*fg*t,v=[base[0]+ca*sp*.62+rnd(-j,j),base[1]+sp*.95+rnd(-j,j),base[2]+sa*sp*.62+rnd(-j,j)];Part.add(V.add(p,[ca*rg*rnd(.5,1),rnd(0,.15),sa*rg*rnd(.5,1)]),k?v:V.mul(v,.6),rnd(.55,1.5),k?rnd(.10,.36)*size*(1.25-.5*t):rnd(.4,.9)*size,k,k?.9:.075)}}
const Hud={pop(t,s,c){},hint(t){},result(){}};
const Game={
 reset(demo){const s=S;s.demo=!!demo;s.mode=demo?'ride':'paddle';s.time=0;s.tT=0;s.ride=0;s.score=0;s.mult=1;s.comboT=0;s.tubeT=0;s.longTube=0;s.maxAir=0;s.trail.length=0;s.body=null;s.wipeT=0;s.air=0;s.grab=0;s.charge=0;s.roll=0;s.carve=0;s.yaw=s.flip=0;s.paused=false;s.wet=0;s.aiUp=false;
  s.x=rnd(0,2000);Wave.xp=s.x-(demo?6:46)+Wave.sec(s.x);s.u=demo?12.5:10.6;s.th=demo?-.3:0;s.v=demo?12:8;s.vp=10;s.prone=demo?0:1;s.crouch=.4;s.yawR=0;s.F=[1,0,0];s.N=[0,1,0];s.pos=Wave.pos(s.x,s.u);Cam.init=true;Anim.reset();s.blend=1;Hud.start&&Hud.start(demo)},
 add(pts,name,cls){const s=S;const g=Math.round(pts*s.mult);s.score+=g;if(!s.demo){Hud.pop(name,'+'+g+(s.mult>1?'　×'+s.mult.toFixed(1):''),cls);Snd.ding(clamp(1+(pts/300|0),1,4))}s.mult=Math.min(6,s.mult+.2+pts/5000);s.comboT=6},
 input(){const s=S;if(!s.demo)return{x:(Keys.ArrowRight||Keys.KeyD?1:0)-(Keys.ArrowLeft||Keys.KeyA?1:0),y:(Keys.ArrowUp||Keys.KeyW?1:0)-(Keys.ArrowDown||Keys.KeyS?1:0),j:!!Keys.Space||!!s.tap};
  return Game.ai()},
 ai(){const s=S;let x=0,y=0,j=false;if(s.mode==='ride'){
   if(s.u>14.4)s.aiUp=true;if(s.u<11.2||(s.p>.5&&s.u<13.6))s.aiUp=false;if(s.time%9<.02)s.aiAir=true;let t=s.aiUp?(s.d>16?1.35:.72):-.62;if(s.d>20)t=s.aiUp?1.8:-1.2;
   if(s.d<5){t=s.u>14.2?.35:-.12;y=1}if(s.d>18)y=-1;else if(s.v<13)y=1;const e=s.th-t;x=Math.abs(e)>.1?clamp(e*2.2,-1,1):0;
   if(s.aiAir&&s.aiUp&&s.d>6){j=s.u>11;}}
  else if(s.mode==='air'){j=s.airT<1}
  return{x,y,j}},
 step(dt){const s=S;if(s.paused)return;
  const slow=s.mode==='air'?.86:s.tube>.5?.88:1;s.scale=damp(s.scale,slow,5,dt);dt*=s.scale;s.time+=dt;s.tT+=dt;Wave.t+=dt;
  const surge=s.mode==='wipe'?0:Math.min(s.ride*.012,2.2);
  s.vp=damp(s.vp,10.2+1.3*Math.sin(s.time*.23)+.8*Math.sin(s.time*.57+1)+surge,2,dt);if(s.mode==='paddle')s.vp=9.5;
  Wave.xp+=s.vp*dt;const I=this.input();s.I=I;
  s.shake=damp(s.shake,0,3.5,dt);s.wet=damp(s.wet,0,.7,dt);
  if(s.comboT>0){s.comboT-=dt;if(s.comboT<=0)s.mult=1}
  for(const t of s.trail){const f=t.mu;t.u-=4.2*dt/f;t.age+=dt}while(s.trail.length&&(s.trail[0].age>7||s.trail[0].x<s.x-75))s.trail.shift();
  if(s.mode==='paddle')this.paddle(dt,I);else if(s.mode==='ride')this.rideStep(dt,I);else if(s.mode==='air')this.airStep(dt,I);else if(s.mode==='wipe')this.wipeStep(dt,I);
  s.jPrev=I.j;s.tap=false;Anim.update(dt)},
 orient(fr,dt,k=12){const s=S;s.blend=Math.min(1,s.blend+dt*4);k*=lerp(.6,1,s.blend);let f=V.norm(V.add(V.mul(fr.Tx,Math.cos(s.th)),V.mul(fr.Tu,-Math.sin(s.th))));if(s.yawR){f=V.rot(f,fr.N,s.yawR);s.yawR=Math.abs(s.yawR)<.01?0:damp(s.yawR,0,4.2,dt)}s.F=V.norm(V.lerp(s.F,f,1-Math.exp(-k*dt)));s.N=V.norm(V.lerp(s.N,fr.N,1-Math.exp(-k*dt)));s.N=V.norm(V.mad(s.N,s.F,-V.dot(s.N,s.F)));s.bankN=V.rot(s.N,s.F,s.roll)},
 meas(){const s=S;s.d=Wave.d(s.x);s.p=Wave.ph(s.d);s.H=Wave.h(s.x,s.d)},
 paddle(dt,I){const s=S;Game.meas();const fr=Wave.frame(s.x,s.u);s.v=damp(s.v,7.5,1,dt);s.x+=s.v*dt*.72;s.u=damp(s.u,s.standing?12.2:10.7,1,dt);s.th=damp(s.th,s.standing?-.75:-.12,3,dt);s.roll=0;s.pos=V.mad(fr.P,fr.N,.05);this.orient(fr,dt);s.crouch=.75;
  if(s.standing){s.prone=Math.max(0,s.prone-dt*1.75);if(s.prone<=0){s.mode='ride';s.standing=false;s.v=11;const q=s.d;Game.add(q<14?300:q<24?200:100,q<14?'深位起乘！':q<24?'漂亮起乘':'起乘');Hud.hint('ride')}}
  else{if(I.j&&!s.jPrev&&s.tT>.25){if(s.d<40){s.standing=true;Snd.splash(.35)}else if(!s.demo)Hud.pop('還太早','等浪壁立起來')}
   if(Math.random()<dt*22)Part.add(V.add(s.pos,[rnd(.2,.8),.1,rnd(-.5,.5)]),[rnd(4,8),rnd(1,2.5),rnd(-1.5,1.5)],.6,rnd(.12,.3),1,.6);
   if(s.d<3)this.wipe('太晚起乘，被浪頂捲走')}
 },
 rideStep(dt,I){const s=S;s.ride+=dt;Game.meas();const fr=Wave.frame(s.x,s.u),steep=clamp(1-fr.N[1],0,1);
  // steering
  const auth=clamp(s.v/9,.25,1.15);s.carve=damp(s.carve,I.x,9,dt);s.roll=damp(s.roll,s.carve*(.42+.25*auth),9,dt);
  s.dth=s.carve*2.75*auth;s.th-=s.dth*dt;const v0=s.v;s.th=wrapA(s.th);if(!I.x)s.th=damp(s.th,s.u>16?.12:0,.75,dt);
  // forces
  const F=V.norm(V.add(V.mul(fr.Tx,Math.cos(s.th)),V.mul(fr.Tu,-Math.sin(s.th))));
  let a=-9.8*F[1]*.92+7.8*Math.sqrt(steep)*clamp(1-Math.abs(s.th)*.35,.1,1)*(s.u<16.2?1:.3)-.0215*s.v*s.v-.25;
  s.pump=I.y>0?1:0;if(I.y>0)a+=(3.6+1.2*Math.sin(s.time*9))*(steep>.06?1:.35);if(I.y<0)a-=8.5;
  a-=Math.abs(s.carve)*s.v*.10;s.v=clamp(s.v+a*dt,I.y<0?Math.min(s.v,5.5):1.5,27);s.dv=(s.v-v0)/dt;
  if(I.j){s.charge=Math.min(1,s.charge+dt*1.7)}
  const tc=I.j?.35+.65*s.charge:I.y>0?.55+.3*Math.sin(s.time*9):I.y<0?.6:.38+.25*Math.abs(s.carve)+(s.tube>.3?.4:0);s.crouch=damp(s.crouch,tc,10,dt);
  // integrate on the surface
  const px=s.x;s.x+=s.v*Math.cos(s.th)*dt*clamp(V.dot(fr.Tx,[1,0,0]),.6,1);
  let vu=-s.v*Math.sin(s.th)+Math.max(0,1-s.v/9)*steep*7;if(I.y<0)vu-=1.2;s.u+=vu/fr.mu*dt;if(s.u>18.2)s.u=18.2;
  let f2=Wave.frame(s.x,s.u),over=false;for(let i=0;i<60&&f2.N[1]<.10&&s.u<15&&s.u>8.5;i++){over=true;s.u+=.06;f2=Wave.frame(s.x,s.u)}s.pos=V.mad(f2.P,f2.N,.045);this.orient(f2,dt,14);
  s.fr=f2;s.vel=V.mul(s.F,s.v);
  // spray & trail
  const cut=Math.abs(s.carve)*clamp(s.v/12,0,1.6),rt=V.cross(s.F,s.N),sd=Math.sign(s.carve)||1;
  s.cut=cut;const nsp=(cut*cut*620+s.v*6+(I.y<0?90:0))*dt;for(let i=0;i<nsp;i++){if(i+Math.random()>nsp)break;const big=cut>.55,tt=Math.sqrt(rnd(.03,1)),out=(.12+.88*tt)*(big?.60:.25)*s.v*cut+rnd(.5),up=(.10+.90*tt)*rnd(.82,1.1)*(big?.52:.20)*s.v*Math.max(cut,.35);
   const p=V.add(V.mad(V.mad(s.pos,s.F,rnd(-.95,.1)),rt,sd*.2),[0,0,0]);let v=V.mad(V.mad(V.mul(s.F,s.v*rnd(.45,.8)),rt,-sd*out),s.N,up);v[1]+=rnd(.6);const k=Math.random()<.92?1:0;Part.add(p,v,rnd(.5,1.2),k?rnd(.10,.40)*(1.3-.6*tt):rnd(.35,.9)*(.6+cut*.6),k,k?.85:.14)}
  const dg=Anim.st.drag;if(dg&&dg.w>.45&&dg.d<.16)for(let i=0;i<3;i++)if(Math.random()<dt*130){const q=V.add(dg.p,[rnd(-.05,.05),rnd(-.03,.03),rnd(-.05,.05)]),k=Math.random()<.93?1:0;Part.add(q,V.add(V.mad(V.mul(s.F,s.v*rnd(.45,.85)),s.N,rnd(.6,2.8)),[0,rnd(.2,1.2),rnd(-.3,.7)]),rnd(.3,.75),k?rnd(.06,.20):rnd(.15,.3),k,k?.85:.12)}
  this.addTrail(s,f2,clamp(.62+cut*.45,0,1),.24+cut*.26);
  // carve scoring
  if(cut>.75){s.cutA=(s.cutA||0)+Math.abs(s.carve*2.75*auth*dt)}else{if((s.cutA||0)>1.9&&s.v>7){const cb=s.cutA>2.9;Game.add(cb?260:120,cb?'大迴轉切浪':'切浪')}s.cutA=0}
  // tube
  const tip=Wave.pos(s.x,9),inT=s.p>.545&&s.u>11.9&&s.u<16.9&&tip[2]>s.pos[2]+.2&&tip[1]<s.pos[1]+6.2;
  s.tube=damp(s.tube,inT?1:0,5,dt);if(inT){s.tubeT+=dt;s.score+=dt*160*s.mult;s.comboT=Math.max(s.comboT,2);if(!s.demo)Hud.tube(s.tubeT)}
  else if(s.tubeT>0){if(s.tubeT>.6){s.longTube=Math.max(s.longTube,s.tubeT);Game.add(250+s.tubeT*320,'管浪 '+s.tubeT.toFixed(1)+' 秒')}s.tubeT=0;Hud.tube(0)}
  if(!inT)s.score+=dt*s.v*.8*(s.d<18?1.6:.6);
  // dangers
  const headY=s.pos[1]+1.1;
  if(s.p>.6&&Math.hypot(tip[1]-headY,tip[2]-s.pos[2])<.75)return this.wipe('被浪唇砸中');
  if(s.p>.79)return this.wipe('被白浪吞沒');
  if(s.p>.6&&s.u<11.4&&s.u>8)return this.wipe('卡進浪頂');
  if(s.p>.62&&s.u<=8)return this.wipe('從浪頂翻落');
  if(s.d>115||(s.v<2.6&&s.d>40))return this.wipe('離開浪壁，浪跑掉了');
  // lip / launch
  const lipU=s.p<.5?9.6:12.3;
  if(s.u<lipU||(over&&s.th>.12)){const up=s.v*Math.sin(s.th);const ch=s.charge;
   if(up>4.2&&s.p<.56||(ch>.25&&up>2)){this.launch(ch,up)}
   else{s.u=Math.max(s.u,lipU);if(up>1.2){s.th=-Math.abs(s.th)*.55-.25;burst(s.pos,[s.v*.4,1,-1],26,4,.8);if(s.p>.3){Game.add(150,'浪唇反彈')}}else s.th=Math.min(s.th,-.2)}}
  else if(!I.j&&s.charge>.2){if(s.v*Math.sin(s.th)>1.5&&s.u<12.2){this.launch(s.charge,s.v*Math.sin(s.th))}s.charge=0}
  else if(!I.j)s.charge=0;
 },
 addTrail(s,fr,str,w){const l=s.trail[s.trail.length-1];if(l&&Math.hypot(s.x-l.x,(s.u-l.u)*fr.mu)<.3)return;s.trail.push({x:s.x-.6*Math.cos(s.th),u:s.u+.6*Math.sin(s.th)/fr.mu,mu:fr.mu,age:0,str,w})},
 launch(ch,up){const s=S;s.mode='air';s.airT=0;s.yawR=0;s.N=s.bankN.slice();s.roll=0;s.yawV=0;s.flipV=0;s.tw=0;s.blend=0;s.yaw=0;s.flip=0;s.grabT=0;s.charge=0;const vy=clamp(Math.max(up*.62,s.F[1]*s.v*.8)+.9+ch*3.2+s.p*4.2,4.5,13);
  s.vel=[Math.max(s.v*Math.cos(s.th),s.vp*.92),vy,1.5+vy*.06+Math.max(0,s.p-.3)*13];s.airBase=s.pos[1];s.maxY=0;s.airTh=s.th;s.yaw0=0;burst(s.pos,[s.vel[0]*.6,2,-1.5],60,5,1);Snd.splash(.5);if(!s.demo)Hud.hint('air');s.aiSpin=Math.random()<.5?-1:1;s.aiWant=0;s.aiAir=false},
 airStep(dt,I){const s=S;s.airT+=dt;s.ride+=dt;Game.meas();const g=8.6;s.vel[1]-=g*dt;s.pos=V.mad(s.pos,s.vel,dt);s.x=s.pos[0];s.maxY=Math.max(s.maxY,s.pos[1]-s.airBase);
  if(s.demo)I.x=Math.abs(s.yaw)<s.aiWant-.6?s.aiSpin:0;
  const T=Math.PI;if(I.x)s.yawV=damp(s.yawV,-I.x*8*(1-.2*s.grab),9,dt);else{const n=Math.round((s.yaw+s.yawV*.10)/T)*T;s.yawV+=((n-s.yaw)*42-s.yawV*11.5)*dt}s.yaw+=s.yawV*dt;
  if(I.y)s.flipV=damp(s.flipV,-I.y*7.3,9,dt);else{const n=Math.round((s.flip+s.flipV*.10)/(2*T))*2*T;s.flipV+=((n-s.flip)*42-s.flipV*11.5)*dt}s.flip+=s.flipV*dt;
  s.grab=damp(s.grab,I.j?1:0,12,dt);if(I.j)s.grabT+=dt;s.tw=damp(s.tw||0,I.j&&s.vel[1]>-5?Math.sin(clamp((s.airT-.45)*1.7,0,Math.PI)):0,7,dt);s.air=damp(s.air,1,7,dt);s.crouch=damp(s.crouch,.62+.25*s.grab,8,dt);s.carve=damp(s.carve,I.x*.4,6,dt);s.roll=damp(s.roll,0,5,dt);s.tube=damp(s.tube,0,5,dt);s.cut=0;
  // orientation: horizontal travel dir, then spin/flip
  let f=V.norm([s.vel[0],s.vel[1]*.45,s.vel[2]*.4]),n=V.norm(V.mad([0,1,0],f,-f[1]));n=V.norm(V.add(n,[0,0,.35]));n=V.norm(V.mad(n,f,-V.dot(n,f)));const hs=Wave.height(s.x,s.pos[2]),al2=sstep(2.6,.2,s.pos[1]-hs.y)*sstep(0,-2,s.vel[1]);if(al2>0){const q=Wave.frame(s.x,clamp(hs.u,10.3,17.5)),lf=V.norm(V.add(V.mul(q.Tx,.9),V.mul(q.Tu,.43)));f=V.norm(V.lerp(f,lf,al2*.75));n=V.lerp(n,q.N,al2*.75);n=V.norm(V.mad(n,f,-V.dot(n,f)))}
  f=V.rot(f,n,s.yaw+.30*(s.tw||0));n=V.rot(n,f,-.38*(s.tw||0));const r=V.cross(f,n);const f3=V.rot(f,r,s.flip),n3=V.rot(n,r,s.flip);s.blend=Math.min(1,s.blend+dt*3.2);const k=1-Math.exp(-lerp(.6,20,s.blend*s.blend*(3-2*s.blend))*dt);s.F=V.norm(V.lerp(s.F,f3,k));s.N=V.norm(V.lerp(s.N,n3,k));s.N=V.norm(V.mad(s.N,s.F,-V.dot(s.N,s.F)));s.bankN=s.N;
  if(Math.random()<dt*40&&s.airT<.6)Part.add(s.pos,V.mul(s.vel,.6),.8,rnd(.08,.25),1,.8);
  const h=Wave.height(s.x,s.pos[2]);
  if(s.airT>.15&&s.vel[1]<0&&s.pos[1]<h.y+.05){const ye=Math.abs(wrapA(s.yaw)),fe=Math.abs(wrapA(s.flip)),al=Math.min(ye,Math.PI-ye);
   burst([s.pos[0],h.y+.1,s.pos[2]],[s.vel[0]*.5,1,2],90,6,1.1);Snd.splash(.9);s.shake=.6;s.wet=Math.max(s.wet,.35);
   if(al>.95||fe>.95)return this.wipe(fe>.95?'空翻沒轉完':'落板角度歪了');
   if(s.p>.66&&!(h.u>12.5))return this.wipe('落進碎浪區');
   s.mode='ride';s.blend=0;s.yawR=wrapA(s.yaw);if(Math.abs(s.yawR)>1.57&&s.yawR*s.yaw>0)s.yawR-=Math.sign(s.yaw)*2*Math.PI;s.air=0;s.grab=0;s.u=clamp(h.u,10.3,17.5);s.th=-.45;s.v=Math.max(11,Math.hypot(s.vel[0],s.vel[1]*.5));s.crouch=1;
   const rot=Math.round(Math.abs(s.yaw)/Math.PI)*180,fl=Math.round(Math.abs(s.flip)/(2*Math.PI)),fk=s.flip<0?'前':'後';let nm='',pt=140+s.airT*150+s.maxY*45;
   if(fl){nm+=(fl>1?fl+'周':'')+fk+'空翻 ';pt+=650*fl}if(rot){nm+=rot+'° ';pt+=rot*1.6}if(s.grabT>.25){nm+='抓板 ';pt+=180+s.grabT*160}s.maxAir=Math.max(s.maxAir,s.maxY);if(al<.25&&fe<.3){pt*=1.25;nm+=nm?'・完美落板':''}Game.add(pt,nm||('騰空 '+s.maxY.toFixed(1)+' m'),pt>700?'big':'');if(!s.demo)Hud.hint('ride')}
  if(s.airT>5)this.wipe('飛出浪外')},
 wipe(why){const s=S;if(s.mode==='wipe')return;s.mode='wipe';s.why=why;s.wipeT=0;s.shake=1.3;s.wet=1;s.longTube=Math.max(s.longTube,s.tubeT);s.tube=0;s.tubeT=0;Hud.tube(0);s.grab=0;s.air=0;s.cut=0;s.wx=s.x;
  const v=s.vel&&V.len(s.vel)>1?s.vel:[s.v,0,0];s.body={p:V.add(s.pos,[0,.9,0]),v:[v[0]*.55,5.5,7],F:s.F.slice(),N:s.bankN.slice(),ax:V.norm([rnd(-1,1),rnd(-.5,.5),rnd(-1,1)])};
  s.N=s.bankN.slice();s.roll=0;s.bv=[v[0]*.45,7.5,1.5];s.bax=V.norm([.5,rnd(-1,1),1]);burst(s.pos,[v[0]*.4,1,2],240,8,1.5);Snd.splash(1);Snd.splash(.7);
  if(!s.demo){const nb=s.score>s.best;if(nb){s.best=s.score;try{localStorage.setItem('surfBest',Math.round(s.best))}catch(e){}}s.newBest=nb}},
 wipeStep(dt,I){const s=S;s.wipeT+=dt;s.x=s.body.p[0];Game.meas();const b=s.body;b.v[1]-=9.8*dt;b.p=V.mad(b.p,b.v,dt);const h=Wave.height(b.p[0],b.p[2]).y+sstep(.68,.85,s.p)*1.1;
  const sn=(x,z)=>{const g=.35,H=(a,c)=>Wave.height(a,c).y;return V.norm([(H(x-g,z)-H(x+g,z))/(2*g),1,(H(x,z-g)-H(x,z+g))/(2*g)])};
  // plunge under, then bob up to chest depth; depth is measured along the surface normal so it also works on the steep face
  if(b.p[1]<h+.1||b.wt){if(!b.wt&&b.v[1]<-1.5)burst([b.p[0],h,b.p[2]],[2,2.5,1],240,6.5,1.5);b.wt=(b.wt||0)+dt;const n=sn(b.p[0],b.p[2]),wt=b.wt,dp=.75*Math.exp(-wt*1.9)*sstep(0,.25,wt)+(.25+.06*Math.sin(wt*3.1))*sstep(.2,1.1,wt);b.p[1]=damp(b.p[1],h-dp/Math.max(.4,n[1]),7,dt);const up=1-Math.exp(-6*sstep(.2,.8,wt)*dt);b.N=V.norm(V.lerp(b.N,[.03,1,.02],up));b.F=V.norm(V.mad(b.F,b.N,-V.dot(b.F,b.N)));b.v=[damp(b.v[0],3,2,dt),Math.max(b.v[1],-1),damp(b.v[2],3.5,2,dt)]}
  const w=7*Math.exp(-s.wipeT*.8-(b.wt||0)*2.2);b.F=V.norm(V.rot(b.F,b.ax,w*dt));b.N=V.norm(V.rot(b.N,b.ax,w*dt));
  s.bv[1]-=9.8*dt;s.pos=V.mad(s.pos,s.bv,dt);const h2=Wave.height(s.pos[0],s.pos[2]).y;if(s.pos[1]<h2+.05){s.pos[1]=h2+.05;s.bv=[damp(s.bv[0],3,3,dt),Math.abs(s.bv[1])*.3,1];const n=sn(s.pos[0],s.pos[2]);s.N=V.norm(V.lerp(s.N,s.N[0]*n[0]+s.N[1]*n[1]+s.N[2]*n[2]<-.2?V.mul(n,-1):n,1-Math.exp(-3*sstep(.4,1.2,s.wipeT)*dt)));s.F=V.norm(V.mad(s.F,s.N,-V.dot(s.F,s.N)))}
  {const J=Anim.out.J;if(J[16]&&s.wipeT>.15){const k=Anim.ptW(Anim.world(s),J[16]),b=V.mad(s.pos,s.F,-.9),e=V.sub(k,b),l=V.len(e);if(l>1.65){const c=V.mul(e,(l-1.65)/l);s.pos=V.mad(s.pos,c,1-Math.exp(-14*dt));s.bv=V.mad(s.bv,c,18*dt)}}}
  s.F=V.norm(V.rot(s.F,s.bax,w*1.2*dt));s.N=V.norm(V.rot(s.N,s.bax,w*1.2*dt));s.bankN=s.N;s.x=b.p[0];
  if(s.wipeT<1.6&&Math.random()<dt*40)burst(b.p,[2,1,1],5,4,1.3);
  if(s.wipeT>1.5&&!s.shown){s.shown=true;if(s.demo){s.shown=false;Game.reset(true)}else Hud.result(true)}
  if(!s.demo&&s.shown&&I.j&&!s.jPrev)Game.restart()},
 restart(){S.shown=false;S.standing=false;Hud.result(false);Game.reset(false);Hud.hint('paddle')}
};
const Cam={p:[0,5,0],t:[0,0,0],init:true,fov:.95,mode:0,
 update(dt){const s=S;const foc=s.mode==='wipe'?s.body.p:s.pos;let off,look,fov=.92;const tb=s.tube;
  if(this.free){this.p=this.free.p;this.t=this.free.t;this.fov=this.free.fov||.9;return}
  if(s.demo&&!this.demoChase){const a=s.time*.11,x=Wave.xp-Wave.sec(s.x);const tp=[x+2+16*Math.sin(a),4.6+1.2*Math.sin(a*1.7),31-5*Math.cos(a)],tt=[x+7+4*Math.sin(a),4.5,0];if(this.init){this.p=tp;this.t=tt;this.init=false}const k=1-Math.exp(-3*dt);this.p[0]+=s.vp*dt;this.t[0]+=s.vp*dt;this.p=V.lerp(this.p,tp,k);this.t=V.lerp(this.t,tt,k);this.fov=.86;return}
  if(s.mode==='paddle'){off=[-5.2,2.3,4.6];look=[5,.6,-.6]}
  else if(s.mode==='air'){off=[-5.5,2.0,6.3];look=[2.4,-.5,-.6];fov=.98}
  else if(s.mode==='wipe'){const q=sstep(1.1,2.4,s.wipeT);off=V.lerp([3.5,3.6,10.5],[2.2,2.5,6.4],q);look=V.lerp([-.5,.2,-.5],[-.2,-1.25,-.2],q)}
  else{off=[-5.5,1.85,3.95];look=[5.2,.9,-.7];
   const b=[-4.9,.7,.5],l=[7,1.0,.1];off=V.lerp(off,b,tb);look=V.lerp(look,l,tb);const sp=clamp((s.v-11)/12,0,1);fov=.90+.20*sp+.12*tb;off=V.mul(off,1+.12*sp)}
  if(this.mode===1&&s.mode!=='wipe'){off=V.mul(off,1.75);off[1]+=1}
  if(this.mode===2&&s.mode==='ride'){off=[5.4,1.25,3.7];look=[-1.6,.85,-.7]}
  let tp=V.add(foc,off),tt=V.add(foc,look);
  if(this.init){this.p=tp;this.t=tt;this.fov=fov;this.init=false}
  const vx=s.mode==='wipe'?s.body.v[0]:s.mode==='air'?s.vel[0]:s.v*Math.cos(s.th);this.p[0]+=vx*dt*s.scale;this.t[0]+=vx*dt*s.scale;
  const k=s.mode==='air'?4:5;this.p=[damp(this.p[0],tp[0],k,dt),damp(this.p[1],tp[1],k*.8,dt),damp(this.p[2],tp[2],k*.9,dt)];this.t=[damp(this.t[0],tt[0],8,dt),damp(this.t[1],tt[1],7,dt),damp(this.t[2],tt[2],7,dt)];
  this.fov=damp(this.fov,fov,3,dt);
  // stay above the front water and in front of the lip
  let lo=-1e9;for(let u=12.5;u<=19;u+=.5){const a=Wave.pos(this.p[0],u),b=Wave.pos(this.p[0],Math.min(19,u+.5));if((a[2]-this.p[2])*(b[2]-this.p[2])<=0){lo=Math.max(lo,lerp(a[1],b[1],(this.p[2]-a[2])/((b[2]-a[2])||1)))}}
  // never let the pitching lip swallow the chase camera
  if(s.mode!=='paddle'||1){let mz=-1e9;const cp=Wave.ph(Wave.d(this.p[0]));if(cp>.36&&cp<.9)for(let u=7;u<=11;u+=.5){const q=Wave.pos(this.p[0],u);if(this.p[1]>q[1]-2.2)mz=Math.max(mz,q[2])}
   if(mz>-1e8&&this.mode!==2){const w=mz+1.7;if(this.p[2]<w)this.p[2]=lerp(w,this.p[2],clamp(tb*1.5,0,1))}}
  if(lo>-1e8)this.p[1]=Math.max(this.p[1],lo+.75);else this.p[1]=Math.max(this.p[1],1)
 }};
