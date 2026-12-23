'use strict';
// 蒙皮人體：把 anim.js 算出的關節（out.J，板座標）對應到 MakeHuman 骨頭，每根骨頭輸出一個 3×4 矩陣。
// 綁定姿勢與動作姿勢用同一個 frames() 求座標系，兩者相除就是蒙皮矩陣。資料在 bodydata.js（CC0，見 ASSETS.md）。
const Body=(function(){
const B=BODY.bones,NB=B.length,I={};B.forEach((b,i)=>I[b]=i);
const j=(s,n)=>BODY.J[(s==='F'?'r-':'l-')+n];
// ---- 旋轉：3 個欄向量組成的座標系、四元數 ----
const fr=(a,k)=>{a=V.norm(a);k=V.norm(V.mad(k,a,-V.dot(k,a)));return[a,k,V.cross(a,k)]};
const quat=(P,Q)=>{const m=(r,c)=>P[0][r]*Q[0][c]+P[1][r]*Q[1][c]+P[2][r]*Q[2][c],a=m(0,0),b=m(1,1),c=m(2,2),t=a+b+c;let q;
 if(t>0){const s=Math.sqrt(t+1)*2;q=[(m(2,1)-m(1,2))/s,(m(0,2)-m(2,0))/s,(m(1,0)-m(0,1))/s,s/4]}
 else if(a>b&&a>c){const s=Math.sqrt(1+a-b-c)*2;q=[s/4,(m(0,1)+m(1,0))/s,(m(0,2)+m(2,0))/s,(m(2,1)-m(1,2))/s]}
 else if(b>c){const s=Math.sqrt(1+b-a-c)*2;q=[(m(0,1)+m(1,0))/s,s/4,(m(1,2)+m(2,1))/s,(m(0,2)-m(2,0))/s]}
 else{const s=Math.sqrt(1+c-a-b)*2;q=[(m(0,2)+m(2,0))/s,(m(1,2)+m(2,1))/s,s/4,(m(1,0)-m(0,1))/s]}return q};
const slerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1}let u=1-t,v=t;if(d<.9995){const o=Math.acos(d),n=Math.sin(o);u=Math.sin(u*o)/n;v=Math.sin(v*o)/n}
 const q=[0,1,2,3].map(i=>a[i]*u+b[i]*v*s),l=Math.hypot(...q);return q.map(x=>x/l)};
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qv=(q,v)=>{const t=V.mul(V.cross(q,v),2);return V.add(V.mad(v,t,q[3]),V.cross(q,t))};
const arc=(a,b)=>{const c=V.cross(a,b),w=1+V.dot(a,b);if(w<1e-4)return[1,0,0,0];const l=Math.hypot(...c,w);return[c[0]/l,c[1]/l,c[2]/l,w/l]};
// ---- 綁定姿勢 ----
const X=[-1,0,0],Y=[0,1,0],Z=[0,0,1],up=(p,k)=>[p[0],p[1]+k,p[2]];
const mid=(a,b)=>V.lerp(a,b,.5),shM=mid(j('F','shoulder'),j('B','shoulder')),hpM=mid(j('F','upper-leg'),j('B','upper-leg'));
const L={hipW:V.len(V.sub(j('F','upper-leg'),hpM)),SH:V.len(V.sub(j('F','shoulder'),shM)),UA:V.len(V.sub(j('F','elbow'),j('F','shoulder'))),FA:V.len(V.sub(j('F','hand'),j('F','elbow'))),TH:V.len(V.sub(j('F','knee'),j('F','upper-leg'))),CA:V.len(V.sub(j('F','ankle'),j('F','knee')))};
const bH=up(hpM,.035),bC=up([0,shM[1],shM[2]-.012],-.030),bN=BODY.J.neck,b4=BODY.J.J4;L.spine=V.len(V.sub(bC,bH));L.neck=bN[1]-bC[1];
const bind={};for(const s of'FB'){const sd=s==='F'?1:-1,S0=j(s,'shoulder'),E=j(s,'elbow'),W=j(s,'hand'),H=j(s,'upper-leg'),K=j(s,'knee'),A=j(s,'ankle');
 const ax=V.norm(V.sub(W,S0)),eb=V.sub(E,S0),kc=[2,3,4,5].map(f=>j(s,`finger-${f}-1`)),hd=V.norm(V.sub(kc.reduce((a,b)=>V.mad(a,b,.25),[0,0,0]),W));let sideY=V.sub(kc[0],kc[3]);sideY=V.norm(V.mad(sideY,hd,-V.dot(sideY,hd)));
 bind[s]={S:S0,E,W,H,K,A,eb:V.norm(V.mad(eb,ax,-V.dot(eb,ax))),hd,pn:V.mul(V.cross(sideY,hd),sd),sideY,sd,f:[1,2,3,4,5].map(f=>[1,2,3,4].map(k=>j(s,`finger-${f}-${k}`)))}}
const M=new Float32Array(NB*12),Q=new Array(NB),O=new Array(NB),BO=new Array(NB);
const set=(n,q,o,b)=>{const i=I[n];Q[i]=q;O[i]=o;BO[i]=b};
const via=(n,p)=>{const i=I[n];return V.add(qv(Q[i],V.sub(p,BO[i])),O[i])};
// 共用：由座標系算出相對綁定姿勢的旋轉
const G=(a,k,ba,bk)=>quat(fr(a,k),fr(ba,bk));
// 表情：臉部骨頭疊在頭骨上。f 的各項 0–1（br 可為負＝揚眉），gy 是視線上下
const rx=a=>[Math.sin(a/2),0,0,Math.cos(a/2)],rz=a=>[0,0,Math.sin(a/2),Math.cos(a/2)],P1=BODY.J.jaw,PM=BODY.J.mouth;
function face(qH,f){const put=(n,ql,b,mv,pa='head')=>{const o=V.add(via(pa,b),qv(Q[I[pa]],mv));set(n,qm(Q[I[pa]],ql),o,b)},id=[0,0,0,1],ja=f.jaw*.30;
 put('fcJaw',rx(ja),P1,[0,0,0]);const lip=[0,PM[1],PM[2]+.09];
 put('fcTL',id,lip,[0,.0045*f.gr+.0015*f.jaw,-.0015*f.sm]);put('fcBL',id,lip,[0,.0004*f.sm-.0050*f.gr,.0004*f.sm],'fcJaw');
 for(const s of'FB'){const x=s==='F'?-1:1,n=k=>k+'.'+s,e=BODY.J[(s==='F'?'r':'l')+'-eyeball'],cl=Math.max(f.bl,0),up=.42*cl+.13*f.sq-.16*f.wd-.35*f.gy*(1-cl),lo=-.10*cl-.17*f.sq-.05*f.sm-.12*f.gy*(1-cl);
  put(n('fcLU'),rx(up),e,[0,0,0]);put(n('fcLD'),rx(lo),e,[0,0,0]);
  put(n('fcBR'),rz(x*(.16*f.br)),[e[0]+x*.02,e[1]+.017,e[2]+.02],[-x*.0022*Math.max(f.br,0),-.0072*f.br,.0008*f.br]);
  const cx=x*(.0085*f.sm+.0050*f.gr),cy=.0080*f.sm-.0015*f.gr,c=[e[0]*.75,lip[1],lip[2]-.02];
  put(n('fcTC'),rx(ja*.30),P1,[cx*.8,cy*.85+.0012*f.gr,-.003*f.sm]);put(n('fcBC'),rx(-ja*.25),P1,[cx*1.3,cy*1.75+.0004*f.gr,-.004*f.sm],'fcJaw');
  put(n('fcCH'),rx(ja*.35),P1,[x*(.0030*f.sm+.002*f.gr),.0060*f.sm+.0020*f.sq,.0030*f.sm]);put(n('fcLV'),rx(ja*.55),P1,[cx*.5,cy*.6+.002*f.gr,.0015*f.sm])}
}
function pose(J,bd){
 const qP=G(J[18],J[19],Y,Z),qC=G(J[21],J[22],Y,Z),qH=G(J[24],J[25],Y,Z);
 set('pelvis',qP,J[0],bH);set('chest',qC,J[2],bC);
 // 脊椎：旋轉平均分給兩節，末端誤差攤平，胸口位置不變
 const p1=[0,BODY.J['spine-4'][1]-.02,BODY.J['spine-4'][2]*.5],p2=[0,BODY.J['spine-3'][1]+.02,p1[2]],q1=slerp(qP,qC,.34),q2=slerp(qP,qC,.70),o1=via('pelvis',p1);
 set('spA',q1,o1,p1);let o2=via('spA',p2);set('spB',q2,o2,p2);const er=V.sub(J[2],via('spB',bC));set('spA',q1,V.mad(o1,er,.25),p1);set('spB',q2,V.mad(o2,er,.65),p2);
 set('nk1',slerp(qC,qH,.33),J[3],bN);const n2=V.lerp(bN,b4,.45);set('nk2',slerp(qC,qH,.70),V.lerp(J[3],J[4],.45),n2);set('head',qH,J[4],b4);face(qH,Anim.face);
 for(const s of'FB'){const b=bind[s],a=s==='F'?5:8,l=s==='F'?11:14,h=s==='F'?30:52,ft=s==='F'?26:28,n=x=>x+'.'+s;
  // 手臂
  const eb=bd['e'+s],u=V.sub(J[a+1],J[a]),w=V.sub(J[a+2],J[a+1]),bu=V.sub(b.E,b.S),bw=V.sub(b.W,b.E);
  const full=G(u,eb,bu,b.eb),swing=qm(arc(V.norm(qv(qC,V.norm(bu))),V.norm(u)),qC);
  set(n('clav'),slerp(qC,swing,.10),via('chest',j(s,'clavicle')),j(s,'clavicle'));const sc=j(s,'scapula');set(n('sho'),slerp(qC,swing,.38),V.lerp(via(n('clav'),sc),J[a],.25),sc);
  // 肩寬固定，靠近肩頭的骨頭直接落在關節上
  O[I[n('sho')]]=V.add(O[I[n('sho')]],V.mul(V.sub(J[a],via(n('sho'),b.S)),.6));
  set(n('ua1'),slerp(swing,full,.35),J[a],b.S);set(n('ua2'),slerp(swing,full,.85),J[a],b.S);
  const f0=G(w,eb,bw,b.eb),pn=J[h+1],hq=G(J[h],pn,b.hd,b.pn),tw=G(w,V.mad(pn,V.norm(w),-V.dot(pn,V.norm(w))*.999),bw,b.pn);
  set(n('elH'),slerp(full,f0,.5),J[a+1],b.E);set(n('fa1'),slerp(f0,tw,.22),J[a+1],b.E);set(n('fa2'),slerp(f0,tw,.72),J[a+1],b.E);set(n('hand'),hq,J[a+2],b.W);
  const Yh=V.mul(V.cross(J[h],pn),b.sd);
  for(let f=0;f<5;f++){let pa=n('hand');for(let k=0;k<3;k++){const i=h+2+f*4+k,d=V.sub(J[i+1],J[i]),bdr=V.sub(b.f[f][k+1],b.f[f][k]),q=f?G(d,Yh,bdr,b.sideY):G(d,pn,bdr,b.pn),nm=n('f'+(f+1)+(k+1));set(nm,q,via(pa,b.f[f][k]),b.f[f][k]);pa=nm}}
  // 腿
  const kd=bd['k'+s],t=V.sub(J[l+1],J[l]),c=V.sub(J[l+2],J[l+1]),bt=V.sub(b.K,b.H),bc=V.sub(b.A,b.K),tf=G(t,kd,bt,Z),ts=qm(arc(V.norm(qv(qP,V.norm(bt))),V.norm(t)),qP);
  set(n('hipH'),slerp(qP,ts,.5),J[l],b.H);set(n('th1'),slerp(ts,tf,.45),J[l],b.H);set(n('th2'),slerp(ts,tf,.92),J[l],b.H);
  const c0=G(c,kd,bc,Z),fq=G(J[ft],J[ft+1],Z,Y),cn=V.norm(c),fx=V.mad(J[ft],cn,-V.dot(J[ft],cn)),ct=V.len(fx)>.2?G(c,fx,bc,Z):c0;
  set(n('knH'),slerp(tf,c0,.5),J[l+1],b.K);set(n('sh1'),slerp(c0,ct,.15),J[l+1],b.K);set(n('sh2'),slerp(c0,ct,.6),J[l+1],b.K);set(n('foot'),fq,J[l+2],b.A);const tp=j(s,'toe-2-1');set(n('toe'),fq,via(n('foot'),tp),tp)}
}
// 膠囊遮蔽：軀幹、兩腿、兩臂、頭；綁定姿勢的量在著色器裡扣掉
const CP=[[0,2,.105],[11,12,.066],[14,15,.066],[12,13,.044],[15,16,.044],[5,6,.043],[8,9,.043],[6,7,.034],[9,10,.034],[3,4,.075]];
const partOf=b=>{const s=b.endsWith('.B')?1:0,n=b.split('.')[0];if(/^(pelvis|sp|chest|clav|sho)/.test(b))return 0;if(/^(nk|head|fc)/.test(b))return 9;if(/^(th|hipH|knH)/.test(n))return 1+s;if(/^(sh1|sh2|foot|toe)/.test(n))return 3+s;if(/^(ua|elH)/.test(n))return 5+s;return 7+s};
const parts=B.map(partOf),bJ=(()=>{const o=[];o[0]=bH;o[2]=bC;o[3]=bN;o[4]=b4;for(const s of'FB'){const b=bind[s],a=s==='F'?5:8,l=s==='F'?11:14;o[a]=b.S;o[a+1]=b.E;o[a+2]=b.W;o[l]=b.H;o[l+1]=b.K;o[l+2]=b.A}return o})();
const caps=f=>{const o=new Float32Array(CP.length*8);CP.forEach(([a,b,r],i)=>{o.set([...f(a),r],i*8);o.set([...f(b),0],i*8+4)});return o};
// 骨頭貼圖：每列一根骨頭 3 個 texel；第 4、5 個 texel 放部位編號
const TX=new Float32Array(NB*4*4);
function bones(w){pose(Anim.out.J,Anim.bend);const F=[w.F,w.N,w.R];for(let i=0;i<NB;i++){const q=Q[i],c=[qv(q,[1,0,0]),qv(q,[0,1,0]),qv(q,[0,0,1])],t=V.sub(O[i],qv(q,BO[i]));
  for(let r=0;r<3;r++){const k=i*16+r*4;for(let a=0;a<3;a++)TX[k+a]=F[0][r]*c[a][0]+F[1][r]*c[a][1]+F[2][r]*c[a][2];TX[k+3]=F[0][r]*t[0]+F[1][r]*t[1]+F[2][r]*t[2]}TX[i*16+12]=parts[i]}return TX}
const dec=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
return{NB,L,bones,caps,bindCaps:caps(i=>bJ[i]),NC:CP.length,data:()=>({v:dec(BODY.v),x:dec(BODY.x),i:new Uint16Array(dec(BODY.i).buffer)}),lo:BODY.lo,sz:V.sub(BODY.hi,BODY.lo),bC,bH,b4,eyeF:BODY.J['r-eyeball'],eyeR:BODY.J.Rr[0],HR:BODY.hr,HC:BODY.hc,ankle:bind.F.A[1],
 image(){const m=new Image();m.src=BODY.tex;return m.decode().then(()=>m)},Q,O,BO,I};
})();
