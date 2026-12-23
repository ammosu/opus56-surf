'use strict';
// 水上與岸上的配件：帆船、觀浪船、水上摩托車、等浪的人、燈塔。全部用簡單幾何體程式產生，+x 是船頭。
const Props=(function(){
const mesh=()=>{const v=[],ix=[];const add=(p,n,c)=>(v.push(...p,...n,...c),v.length/9-1);
 const m={v,ix,
  // 一圈一圈的截面接成曲面；ring(i) 回傳點陣列
  loft(R,c,cap=true){const N=R[0].length,ce=R.map(r=>r.reduce((a,p)=>V.mad(a,p,1/N),[0,0,0]));const id=R.map((r,i)=>r.map((p,j)=>{const a=R[Math.max(0,i-1)][j],b=R[Math.min(R.length-1,i+1)][j],q=r[(j+1)%N],w=r[(j+N-1)%N];let n=V.norm(V.cross(V.sub(b,a),V.sub(w,q)));if(V.dot(n,V.sub(p,ce[i]))<0)n=V.mul(n,-1);return add(p,n,typeof c==='function'?c(p):c)}));
   for(let i=0;i<R.length-1;i++)for(let j=0;j<N;j++){const k=(j+1)%N;ix.push(id[i][j],id[i][k],id[i+1][j],id[i][k],id[i+1][k],id[i+1][j])}
   if(cap)for(const e of[0,R.length-1]){const n=V.norm(V.sub(ce[e],ce[e?e-1:1])),o=add(ce[e],n,typeof c==='function'?c(ce[e]):c),q=R[e].map(p=>add(p,n,typeof c==='function'?c(p):c));for(let j=0;j<N;j++)ix.push(o,q[j],q[(j+1)%N])}return m},
  box(o,s,c){const[x,y,z]=s.map(k=>k/2);for(let a=0;a<3;a++)for(const g of[-1,1]){const n=[0,0,0];n[a]=g;const u=(a+1)%3,w=(a+2)%3,h=[x,y,z],q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const p=o.slice();p[a]+=g*h[a];p[u]+=i*h[u];p[w]+=j*h[w];return add(p,n,c)});ix.push(q[0],q[1],q[2],q[0],q[2],q[3])}return m},
  tube(a,b,r0,r1,c,N=8){const d=V.norm(V.sub(b,a)),e=V.norm(V.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),f=V.cross(d,e),r=(p,k)=>Array.from({length:N},(_,i)=>{const t=i/N*2*Math.PI;return V.add(p,V.add(V.mul(e,Math.cos(t)*k),V.mul(f,Math.sin(t)*k)))});return m.loft([r(a,r0),r(b,r1)],c)},
  ball(o,s,c,N=10){const R=[];for(let i=0;i<=6;i++){const t=(.04+.92*i/6)*Math.PI;R.push(Array.from({length:N},(_,j)=>{const a=j/N*2*Math.PI;return[o[0]+s[0]*Math.sin(t)*Math.cos(a),o[1]-s[1]*Math.cos(t),o[2]+s[2]*Math.sin(t)*Math.sin(a)]}))}return m.loft(R,c)},
  hull(L,W,H,c,c2){const R=[];for(let i=0;i<=14;i++){const t=i/14,x=-L/2+L*t,w=W/2*Math.pow(Math.max(.02,1-Math.pow(Math.max(0,t*1.45-.45),2.2)),.7),top=H*(.72+.55*t*t*t),k=-.30*H*(1-t*t*t);R.push([[x,top,w],[x,top*.45,w*.93],[x,k*.3,w*.55],[x,k,0],[x,k*.3,-w*.55],[x,top*.45,-w*.93],[x,top,-w],[x,top*.93,0]])}return m.loft(R,p=>c2&&p[1]>H*.62?c2:c)},
  // 人：p 腳或臀的位置，h 坐／站，arm 手勢 0 垂下 1 舉高 2 握把
  man(p,sit,arm,skin,top,pant){const q=(x,y,z)=>[p[0]+x,p[1]+y,p[2]+z],b=sit?0:.82;
   for(const s of[-1,1]){if(sit){m.tube(q(0,.06,.10*s),q(.36,.10,.20*s),.075,.06,pant);m.tube(q(.36,.10,.20*s),q(.32,-.32,.22*s),.055,.04,skin)}else m.tube(q(0,0,.12*s),q(0,.84,.09*s),.05,.08,pant);
    const sh=q(.02,b+.50,.19*s),el=arm===1?q(.10,b+.76,.34*s):arm===2?q(.22,b+.32,.26*s):q(.04,b+.24,.27*s),ha=arm===1?q(.06,b+1.05,.26*s):arm===2?q(.48,b+.36,.20*s):q(.16,b+.04,.25*s);m.tube(sh,el,.05,.04,arm===2?top:skin,6);m.tube(el,ha,.04,.03,skin,6)}
   m.ball(q(.01,b+.30,0),[.13,.32,.20],top);m.ball(q(.05,b+.74,0),[.10,.125,.09],skin);m.ball(q(.035,b+.785,0),[.105,.10,.097],[.03,.02,.015]);return m}};return m};
const SK=[.42,.24,.15],SK2=[.52,.33,.22],WH=[.78,.79,.78],BK=[.02,.022,.026];
const build={
 yacht(m){m.hull(14,3.8,1.5,WH,[.10,.16,.26]);m.box([-.6,1.55,0],[5.2,.7,2.1],WH);m.box([-.4,1.62,0],[4.2,.26,2.14],BK);m.tube([.8,1,0],[.8,18.5,0],.11,.07,[.6,.6,.6]);m.tube([.8,3,0],[-5.4,2.9,0],.20,.17,[.10,.17,.32]);for(const e of[[6.8,1.7,0],[-6.8,1.4,0],[.8,1.3,1.8],[.8,1.3,-1.8]])m.tube([.8,18.3,0],e,.022,.022,[.4,.4,.4],4);m.tube([.8,17.6,0],[6.6,1.9,0],.12,.16,WH,6);m.man([-4.6,1.3,.5],0,0,SK,[.6,.12,.08],BK)},
 boat(m){m.hull(8.6,2.6,1.05,WH,[.05,.32,.42]);m.box([-.2,.62,0],[6.2,.08,1.9],[.5,.46,.40]);for(const x of[-2.4,1.2])for(const z of[-1,1])m.tube([x,.7,z],[x,2.75,z],.03,.03,[.6,.6,.6],5);m.box([-.6,2.80,0],[4.4,.09,2.5],[.80,.78,.70]);m.box([-4.35,.95,0],[.5,.9,.45],BK);
  const T=[[.65,.10,.07],[.75,.72,.66],[.08,.25,.55],[.85,.55,.08],[.06,.07,.08],[.10,.45,.35]];[[-2.9,-.4,0],[-1.7,.5,1],[-.7,-.5,0],[.3,.55,1],[1.7,-.35,1],[2.5,.3,0]].forEach(([x,z,a],i)=>m.man([x,.66,z],0,a,i%2?SK:SK2,T[i],i%3?[.05,.08,.16]:[.4,.36,.28]))},
 ski(m){m.hull(3.3,1.15,.62,[.03,.035,.04],[.70,.10,.05]);m.loft([[-1.35,.55,.30],[-.7,.80,.26],[.1,.86,.24],[.6,1.02,.30],[1.05,.66,.22]].map(([x,y,w])=>[[x,.35,w*1.3],[x,y*.86,w],[x,y,w*.5],[x,y,-w*.5],[x,y*.86,-w],[x,.35,-w*1.3]]),p=>p[0]>.35?[.70,.10,.05]:BK);m.tube([.42,1.18,.36],[.42,1.18,-.36],.03,.03,BK,5);m.tube([.42,1.18,0],[.7,.9,0],.05,.07,BK,5);m.man([-.18,.84,0],1,2,SK,[.62,.36,.03],BK);m.box([-2.35,.12,0],[1.5,.16,1.0],[.75,.45,.05])},
 surfer(m){m.loft([[-1.0,.13],[-.6,.23],[0,.26],[.6,.20],[.95,.05]].map(([x,w])=>[[x,.13,w],[x,.16,w*.6],[x,.16,-w*.6],[x,.13,-w],[x,.09,0]]),WH);m.man([-.28,.16,0],1,0,SK,BK,BK)},
 surfer2(m){m.loft([[-1.0,.13],[-.6,.23],[0,.26],[.6,.20],[.95,.05]].map(([x,w])=>[[x,.13,w],[x,.16,w*.6],[x,.16,-w*.6],[x,.13,-w],[x,.09,0]]),[.78,.62,.16]);m.man([-.28,.16,0],1,1,SK2,SK2,[.10,.20,.42])},
 light(m){m.box([0,1,0],[34,10,22],[.50,.47,.42]);m.box([-24,2,0],[16,9,12],WH);m.loft([[-32,9.6],[-16,9.6]].map(([x,w])=>[[x,6.4,6.6],[x,10,0],[x,6.4,-6.6]]),[.45,.12,.08]);for(let i=0;i<5;i++)m.tube([4,6+i*7,0],[4,13+i*7,0],5-i*.38,4.62-i*.38,i%2?[.62,.10,.07]:WH,16);m.tube([4,41,0],[4,42.2,0],4.6,4.6,BK,16);m.tube([4,42.2,0],[4,47,0],2.5,2.5,[.95,.86,.55],12);m.tube([4,47,0],[4,51,0],3.2,.2,[.62,.10,.07],12)}};
const G={};let list=[],skis=[],LT=null;
const need={yacht:['yacht'],boat:['boat'],surfer:['surfer','surfer2'],ski:['ski'],light:['light']};
return{list,skis,get light(){return LT},init(ih,rot){
  // 燈塔：讀島的高度圖，站在岬角尖端的地面上
  if(SC.light){const f=fbo(ih),px=new Float32Array(4),[ax,az]=SC.light,I=SC.size;gl.readPixels(Math.floor(ax*ih.w),Math.floor(az*ih.h),1,1,gl.RGBA,gl.FLOAT,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);
   const x=(ax-.5)*I[0],z=(az-.5)*I[2],c=Math.cos(rot),s=Math.sin(rot);LT=[SC.at[0][0]+x*c-z*s,px[0]*I[1]-3,SC.at[0][2]+x*s+z*c]}
  for(const k in SC.props)for(const n of need[k]){const m=mesh();build[n](m);const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.STATIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.ix),gl.STATIC_DRAW);G[n]={vao,n:m.ix.length}}
  gl.bindVertexArray(null);const h=(i,k)=>{const q=Math.sin(i*12.9898+k*78.233)*43758.5453;return q-Math.floor(q)},P=SC.props;
  // 停在水上的：每種各自在一段長度裡循環，衝浪手會真的經過它們
  for(let i=0;i<(P.yacht||0);i++)list.push({g:'yacht',per:2600,x:i*2600/P.yacht+500*h(i,1),z:(i%2?1:-1)*(330+260*h(i,2)),yaw:h(i,3)*6.28,far:1});
  for(let i=0;i<(P.boat||0);i++)list.push({g:'boat',per:560,x:i*80+34*h(i,1),z:74+62*h(i,2),yaw:-1.57+(h(i,3)-.5)*1.5});
  for(let i=0;i<(P.surfer||0);i++)list.push({g:h(i,4)>.6?'surfer2':'surfer',per:330,x:i*330/P.surfer+22*h(i,1),z:i%3?44+34*h(i,2):-(34+30*h(i,2)),yaw:-1.57+(h(i,3)-.5)*1.4});
  for(let i=0;i<(P.ski||0);i++)skis.push({g:'ski',off:i?[118,-40]:[62,29],i,p:null})},
 reset(){for(const s of skis)s.p=null},
 step(dt){const t=Wave.t;for(const k of skis){const q=[S.x+k.off[0]+9*Math.sin(t*.31+k.i*2),k.off[1]+5*Math.sin(t*.47+k.i)];if(!k.p||Math.abs(k.p[0]-q[0])>160)k.p=q.slice();const o=k.p.slice();k.p[0]=damp(k.p[0]+(S.vp||12)*dt,q[0],1.4,dt);k.p[1]=damp(k.p[1],q[1],1.4,dt);const vx=(k.p[0]-o[0])/Math.max(dt,1e-4),vz=(k.p[1]-o[1])/Math.max(dt,1e-4);k.v=[vx,vz];
   if(vx>5&&dt>0)for(let i=0;i<4;i++)if(Math.random()<dt*52){const y=k.y||0,sd=Math.random()<.5?-1:1,mist=Math.random()<.16;Part.add([k.p[0]-2.1+rnd(-.4,.2),y+.15,k.p[1]+sd*rnd(.1,.5)],[vx*rnd(.05,.45),rnd(.8,mist?1.6:3.4),sd*rnd(.6,2.6)-1],rnd(.5,1.2),mist?rnd(.4,.8):rnd(.12,.32),mist?0:1,mist?.12:.8)}}},
 draw(P,X,cp,isl){const t=Wave.t,D=[];const put=(g,p,yaw,n,k=1)=>{const f0=[Math.cos(yaw),0,Math.sin(yaw)],f=V.norm(V.mad(f0,n,-V.dot(f0,n))),r=V.cross(f,n);D.push([g,new Float32Array([...V.mul(f,k),0,...V.mul(n,k),0,...V.mul(r,k),0,...p,1])])};
  // 畫面上的水面：浪形範圍內查浪形，外面延伸邊緣高度＋長浪，浪後再加三道湧浪（和 waveBase 同一組數字）
  const surf=(x,z)=>{const a=Wave.pos(x,0),b=Wave.pos(x,19);let y;if(z<=a[2])y=a[1]-Wave.swell(x,a[2])+Wave.swell(x,z);else if(z>=b[2])y=b[1]-Wave.swell(x,b[2])+Wave.swell(x,z);else y=Wave.height(x,z).y;
   const zr=z-Wave.zo(Wave.d(x));if(zr<-60){const q=-zr-135-12*Math.sin(x*.011);y+=sstep(60,90,-zr)*(3.2*Math.exp(-q*q/700)+2.8*Math.exp(-((q-125)**2)/800)+2.4*Math.exp(-((q-260)**2)/900))}return y};
  for(const o of list){const x=cp[0]+((o.x-cp[0]+o.per*.35)%o.per+o.per)%o.per-o.per*.35,y=surf(x,o.z),e=o.far?5:1.6;const n=V.norm([-(surf(x+e,o.z)-surf(x-e,o.z))/(2*e)+.03*Math.sin(t*.9+o.x),1,-(surf(x,o.z+e)-surf(x,o.z-e))/(2*e)+.04*Math.sin(t*.7+o.x)]);o.w=[x,y,o.z];put(o.g,[x,y-(o.g[0]==='s'?.02:0),o.z],o.yaw+.12*Math.sin(t*.2+o.x),n)}
  for(const k of skis)if(k.p){const[x,z]=k.p,y=surf(x,z),e=1.4;k.y=y;const n=V.norm([-(surf(x+e,z)-surf(x-e,z))/(2*e)-.16-.05*Math.sin(t*5+k.i),1,-(surf(x,z+e)-surf(x,z-e))/(2*e)+.10*Math.sin(t*1.3)]);put('ski',[x,y+.02+.08*Math.sin(t*5.3+k.i),z],Math.atan2(k.v[1],Math.max(4,k.v[0])),n)}
  if(LT)put('light',[cp[0]+LT[0],LT[1],LT[2]],-.4,[0,1,0],1.6);
  gl.disable(gl.CULL_FACE);for(const[g,M]of D){use(P,Object.assign(X,{uM:M}));gl.bindVertexArray(G[g].vao);gl.drawElements(gl.TRIANGLES,G[g].n,gl.UNSIGNED_SHORT,0)}}};
})();
