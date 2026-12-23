'use strict';
(function(){
const cv=document.getElementById('c');
gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
const fail=m=>{document.getElementById('load').textContent=m};
if(!gl){fail('需要支援 WebGL2 的瀏覽器');return}
if(!gl.getExtension('EXT_color_buffer_float')||!gl.getExtension('OES_texture_float_linear')){fail('顯示卡不支援浮點貼圖，無法執行');return}
const dbg=gl.getExtension('WEBGL_debug_renderer_info');const G=window.__game={S,Wave,Cam,Game,Keys,renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'?',ms:0,fps:0};
emptyVAO=gl.createVertexArray();
const P={};const mk=(n,v,f)=>P[n]=compile(v,f,n);
for(const n of['noise','foam','waven','vol','sky','islH','islN','bg','down','up','post'])mk(n,FSQ,SH[n]);
mk('water',SH.waterV,SH.waterF);mk('waterS','#define SHADOW\n'+SH.waterV,SH.depthF);mk('trail',SH.trV,SH.trF);mk('board',SH.boardV,SH.boardF);mk('boardS',SH.boardV,SH.depthF);
mk('body',SH.bodyV,SH.bodyF);mk('bodyS','#define SHADOW\n'+SH.bodyV,SH.depthF);mk('hair',SH.hairV,SH.hairF);mk('rope',SH.ropeV,SH.ropeF);mk('isl',SH.islV,SH.islF);mk('prop',SH.propV,SH.propF);mk('spray',SH.sprayV,SH.partF);mk('part',SH.partV,SH.partF);
const RGBA=gl.RGBA,HF=gl.HALF_FLOAT,FL=gl.FLOAT,R16=gl.RGBA16F,REP=gl.REPEAT;
// ---- bake ----
gl.disable(gl.DEPTH_TEST);
const bake=(name,w,h,ifmt,o,vals={})=>{const t=tex(w,h,ifmt,RGBA,HF,o),f=fbo(t);bind(f);use(P[name],vals);fsq();if(o.mip){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}return t};
const T={};
T.prof=tex(NU,NP,gl.RGBA32F,RGBA,FL,{data:prof});
T.noise=bake('noise',1024,1024,R16,{mip:1,wrap:REP,aniso:8});
T.foam=bake('foam',2048,2048,gl.RGBA8,{mip:1,wrap:REP,aniso:16});
T.wn=bake('waven',1024,1024,R16,{mip:1,wrap:REP,aniso:16});
const VN=128;T.vol=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,T.vol);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA8,VN,VN,VN);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,REP],[gl.TEXTURE_WRAP_T,REP],[gl.TEXTURE_WRAP_R,REP]])gl.texParameteri(gl.TEXTURE_3D,k,v);
{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,VN,VN);for(let i=0;i<VN;i++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T.vol,0,i);use(P.vol,{uZ:(i+.5)/VN});fsq()}}
const rotA=SC.rot,IR=[Math.cos(rotA),Math.sin(rotA)];const iSun=[SUN[0]*IR[0]+SUN[2]*IR[1],SUN[1],-SUN[0]*IR[1]+SUN[2]*IR[0]];
T.ih=bake('islH',2048,1024,gl.RGBA32F,{});T.in=bake('islN',2048,1024,R16,{mip:1},{uIH:T.ih,uIslSun:iSun});Props.init(T.ih,rotA);
// sky: three rolling panoramas
const SW=6144,SHh=1536,sky=[0,1,2].map(()=>{const t=tex(SW,SHh,R16,RGBA,HF,{mip:1,wrapS:REP});return fbo(t)});
let skyT0=0,sk={a:0,b:1,c:2,tile:0,mix:0,ct:0};const TX=24,TY=12;
const skyTile=(f,ct,i)=>{bind(f);gl.enable(gl.SCISSOR_TEST);gl.scissor((i%TX)*SW/TX,(i/TX|0)*SHh/TY,SW/TX,SHh/TY);use(P.sky,{uVol:T.vol,uNoise:T.noise,uCT:ct});fsq();gl.disable(gl.SCISSOR_TEST)};
const mips=f=>{gl.bindTexture(gl.TEXTURE_2D,f.tex);gl.generateMipmap(gl.TEXTURE_2D)};
const SKYDT=8;for(let k=0;k<2;k++){for(let i=0;i<TX*TY;i++)skyTile(sky[k],k*SKYDT,i);mips(sky[k])}sk.ct=2*SKYDT;
const CLOUDSPD=1.0;
function skyUpdate(dt){if(sk.tile<TX*TY){skyTile(sky[sk.c],sk.ct*CLOUDSPD,sk.tile++);if(sk.tile===TX*TY)mips(sky[sk.c])}sk.mix+=dt/SKYDT;if(sk.mix>=1){if(sk.tile>=TX*TY){const a=sk.a;sk.a=sk.b;sk.b=sk.c;sk.c=a;sk.tile=0;sk.mix-=1;sk.ct+=SKYDT;if(sk.mix>1)sk.mix=0}else sk.mix=1}}
// ---- geometry ----
function grid(xs,ys){const v=new Float32Array(xs.length*ys.length*2);let k=0;for(const y of ys)for(const x of xs){v[k++]=x;v[k++]=y}const W=xs.length,ix=new Uint32Array((W-1)*(ys.length-1)*6);k=0;for(let j=0;j<ys.length-1;j++)for(let i=0;i<W-1;i++){const a=j*W+i;ix[k++]=a;ix[k++]=a+1;ix[k++]=a+W;ix[k++]=a+1;ix[k++]=a+W+1;ix[k++]=a+W}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,FL,false,0,0);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);return{vao,n:ix.length}}
const GS=.2;const xs=[0];{let x=0,s=GS;while(x<11000){if(x>42)s*=1.03;x+=s;xs.push(x);if(x<2500)xs.unshift(-x)}}
const us=[];{let m=0,s=1,e=[];while(m<12000){m+=s;s*=1.12;e.push(m)}for(let i=e.length-1;i>=0;i--)us.push(-e[i]/1000);for(let i=0;i<4*14;i++)us.push(i/14);for(let i=0;i<13*26;i++)us.push(4+i/26);for(let i=0;i<=2*16;i++)us.push(17+i/16);for(const q of e)us.push(19+q/1000)}
const waterG=grid(xs,us);G.verts=xs.length*us.length;
const sx=[];for(let x=-40;x<=70;x+=.35)sx.push(x);const su=[];for(let u=0;u<=19;u+=.09)su.push(u);const waterSG=grid(sx,su);
const ig=(n)=>Array.from({length:n+1},(_,i)=>i/n);const islG=grid(ig(700),ig(300));
const bm=Surfer.boardMesh(),bV=gl.createVertexArray();gl.bindVertexArray(bV);{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,bm.v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,FL,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,FL,false,24,12);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bm.ix,gl.STATIC_DRAW)}
const bodyV=gl.createVertexArray(),bodyD=Body.data();gl.bindVertexArray(bodyV);{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,bodyD.v,gl.STATIC_DRAW);const U16=gl.UNSIGNED_SHORT,U8=gl.UNSIGNED_BYTE,at=(i,n,t,nm,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,24,o)};at(0,3,U16,true,0);at(1,1,U16,false,6);at(2,4,gl.BYTE,true,8);at(3,2,U16,true,12);gl.enableVertexAttribArray(4);gl.vertexAttribIPointer(4,4,U8,24,16);at(5,4,U8,true,20);
 const x=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,x);gl.bufferData(gl.ARRAY_BUFFER,bodyD.x,gl.STATIC_DRAW);gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,2,U8,true,2,0);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bodyD.i,gl.STATIC_DRAW)}
T.bones=tex(4,Body.NB,gl.RGBA32F,RGBA,FL,{near:1});const drawBody=()=>{gl.bindVertexArray(bodyV);gl.drawElements(gl.TRIANGLES,bodyD.i.length,gl.UNSIGNED_SHORT,0)};
const partV=gl.createVertexArray(),partB=gl.createBuffer();gl.bindVertexArray(partV);gl.bindBuffer(gl.ARRAY_BUFFER,partB);gl.bufferData(gl.ARRAY_BUFFER,Part.data,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,FL,false,48,i*16);gl.vertexAttribDivisor(i,1)}
const trV=gl.createVertexArray(),trB=gl.createBuffer(),trD=new Float32Array(8*600);gl.bindVertexArray(trV);gl.bindBuffer(gl.ARRAY_BUFFER,trB);gl.bufferData(gl.ARRAY_BUFFER,trD.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,FL,false,0,0);
// hair strands: every strand blends its three nearest guides
T.guide=tex(Anim.NN,Anim.NG,gl.RGBA32F,RGBA,FL,{near:1});const NHAIR=24000,hairV=gl.createVertexArray();{const d=new Float32Array(NHAIR*12),R=Anim.HR,rt=Anim.G.root;let n=0,i=0;while(n<NHAIR&&i<260000){const y=1-2*((i*.7548776662)%1),r=Math.sqrt(1-y*y),a=i*.569840291*2*Math.PI;i++;const v=[r*Math.cos(a),y,r*Math.sin(a)];const jt=Math.sin(i*91.7)*43758.5453,m=(jt-Math.floor(jt));if(!Anim.scalp(v,-.09+.24*m*m))continue;
 const o=rt.map((g,k)=>[V.len(V.sub(g,v)),k]).sort((p,q)=>p[0]-q[0]).slice(0,3),w=o.map(e=>1/(e[0]*e[0]+.004)),ws=w[0]+w[1]+w[2],k=n*12;for(let e=0;e<3;e++){d[k+e]=o[e][1];d[k+4+e]=w[e]/ws}const h=x=>{const q=Math.sin(n*12.9898+x*78.233)*43758.5453;return q-Math.floor(q)};d[k+3]=h(1);d[k+7]=h(2);d[k+11]=h(3);d[k+8]=v[0];d[k+9]=v[1];d[k+10]=v[2];n++}
 gl.bindVertexArray(hairV);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);for(let e=0;e<3;e++){gl.enableVertexAttribArray(e);gl.vertexAttribPointer(e,4,FL,false,48,e*16);gl.vertexAttribDivisor(e,1)}}
const ropeV=gl.createVertexArray(),ropeB=gl.createBuffer();gl.bindVertexArray(ropeV);gl.bindBuffer(gl.ARRAY_BUFFER,ropeB);gl.bufferData(gl.ARRAY_BUFFER,Anim.LS*64,gl.DYNAMIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,FL,false,32,i*16)}
gl.bindVertexArray(null);
const trF=fbo(tex(1024,512,gl.RGBA8,RGBA,gl.UNSIGNED_BYTE,{}));
const SM=2048,shT=tex(SM,SM,gl.DEPTH_COMPONENT32F,gl.DEPTH_COMPONENT,FL,{});gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);const shF=fbo(null,shT);shF.w=shF.h=SM;gl.drawBuffers([gl.NONE]);
const CM=1024,scT=tex(CM,CM,gl.DEPTH_COMPONENT32F,gl.DEPTH_COMPONENT,FL,{});gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);const scF=fbo(null,scT);scF.w=scF.h=CM;gl.drawBuffers([gl.NONE]);
// ---- screen targets ----
let R=null,W=0,H=0;
function resize(){const pr=window.devicePixelRatio||1;let w=Math.max(2,Math.round(innerWidth*pr)),h=Math.max(2,Math.round(innerHeight*pr));const k=Math.min(1,Math.sqrt(1920*1200/(w*h)));w=Math.round(w*k);h=Math.round(h*k);if(w===W&&h===H)return;W=w;H=h;cv.width=w;cv.height=h;
 if(R){for(const t of R.all)gl.deleteTexture(t);R.fbs.forEach(f=>gl.deleteFramebuffer(f));R.rbs.forEach(r=>gl.deleteRenderbuffer(r))}
 const rb=(f)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,f,w,h);return r};const c=rb(R16),d=rb(gl.DEPTH_COMPONENT32F),ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
 const ct=tex(w,h,R16,RGBA,HF,{}),dt=tex(w,h,gl.DEPTH_COMPONENT32F,gl.DEPTH_COMPONENT,FL,{near:1}),rs=fbo(ct,dt),col=fbo(ct);const bl=[],bu=[];let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(1,a>>1);b=Math.max(1,b>>1);bl.push(fbo(tex(a,b,R16,RGBA,HF,{})));bu.push(fbo(tex(a,b,R16,RGBA,HF,{})))}
 R={ms,ct,dt,rs,col,bl,bu,all:[ct,dt,...bl.map(f=>f.tex),...bu.map(f=>f.tex)],fbs:[ms,rs,col,...bl,...bu],rbs:[c,d]};G.W=W;G.H=H;G.hdr=rs}
addEventListener('resize',resize);resize();
const tq=gl.getExtension('EXT_disjoint_timer_query_webgl2');let qs=[];
function render(dt){const s=S;
 skyUpdate(dt);
 if(Part.dirty.length){gl.bindBuffer(gl.ARRAY_BUFFER,partB);if(Part.dirty.length>800){gl.bufferSubData(gl.ARRAY_BUFFER,0,Part.data)}else for(const i of Part.dirty)gl.bufferSubData(gl.ARRAY_BUFFER,i*48,Part.data,i*12,12);Part.dirty.length=0}
 const shk=s.shake*.10;let cp=V.add(Cam.p,[0,Math.sin(s.time*31)*shk,Math.cos(s.time*27)*shk]);
 const VPp=M4.persp(Cam.fov,W/H,.15,16000),view=M4.look(cp,Cam.t,V.norm([0,1,s.mode==='ride'?-.05*s.carve:0])),VP=M4.mul(VPp,view);
 const CR=[view[0],view[4],view[8]],CU=[view[1],view[5],view[9]];
 const tr=s.trail,TRR=[s.x-72,84,8,11];let nt=0;
 if(tr.length>1){for(let i=0;i<tr.length;i++){const a=tr[Math.max(0,i-1)],b=tr[Math.min(tr.length-1,i+1)],q=tr[i];const m=q.mu;let dx=b.x-a.x,du=(b.u-a.u)*m;const l=Math.hypot(dx,du)||1;dx/=l;du/=l;const w=Math.max(.25,q.w*(.7+Math.min(q.age,2.2)*.75)*1.35),st=q.str*Math.min(1,.25+q.age*9)*Math.min(1,i/4)*Math.exp(-q.age*.42);const o=nt*8;trD[o]=q.x-du*w;trD[o+1]=q.u+dx*w/m;trD[o+2]=-1;trD[o+3]=st;trD[o+4]=q.x+du*w;trD[o+5]=q.u-dx*w/m;trD[o+6]=1;trD[o+7]=st;nt++;if(nt>=600)break}}
 const cx=Math.round(cp[0]/GS)*GS;
 const lc=V.add([s.x+15,3,-1],[0,0,0]),lv=M4.look(V.mad(lc,SUN,120),lc,[0,1,0]),SVP=M4.mul(M4.ortho(46,34,1,260),lv);
 // pose
 const AW=Anim.world(s),AJ=Anim.out.J;
 const HP=Anim.headP(AW);gl.bindTexture(gl.TEXTURE_2D,T.bones);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,Body.NB,RGBA,FL,Body.bones(AW));const cc=V.add(AW.org,Anim.dirW(AW,V.lerp(AJ[0],AJ[2],.2))),CVP=M4.mul(M4.ortho(1.35,1.35,.1,6),M4.look(V.mad(cc,SUN,3),cc,[0,1,0]));gl.bindTexture(gl.TEXTURE_2D,T.guide);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,Anim.NN,Anim.NG,RGBA,FL,Anim.guideData(HP.c));
 const N0=s.bankN,Rr=V.norm(V.cross(s.F,N0)),N1=V.cross(Rr,s.F),bs=1.0;const M=new Float32Array([s.F[0]*bs,s.F[1]*bs,s.F[2]*bs,0,N1[0],N1[1],N1[2],0,Rr[0],Rr[1],Rr[2],0,s.pos[0],s.pos[1],s.pos[2],1]);
 const X={uProf:T.prof,uNoise:T.noise,uFoam:T.foam,uWN:T.wn,uTrail:trF.tex,uTrR:TRR,uT:Wave.t,uXp:Wave.xp,uSurf:s.pos,uVP:VP,uCam:cp,uSkyA:sky[sk.a].tex,uSkyB:sky[sk.b].tex,uSkyMix:sk.mix,uSh:shT,uSVP:SVP,uX0:cx,uM:M,
  uBones:T.bones,uSkin:T.skin,uBO:AW.org,uBLo:Body.lo,uBSz:Body.sz,uCap:Body.caps(i=>Anim.dirW(AW,AJ[i])),uCap0:Body.bindCaps,uBC:Body.bC,uB4:Body.b4,uHCo:Body.HC,uHR:Body.HR,uEye:Body.eyeF,uEyeR:Body.eyeR,uGz:[-Math.sin(Anim.face.gx),Math.sin(Anim.face.gy)],uShC:scT,uCVP:CVP,uG:T.guide,uHC:HP.c,uHO:HP.c,uHS:HP.A[0],uHU:HP.A[1],uHF:HP.A[2],uPx:2*Math.tan(Cam.fov/2)/H,uCR:CR,uCU:CU,uVp:s.vp,uRes:[W,H]};
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 bind(trF);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(nt>1){gl.bindBuffer(gl.ARRAY_BUFFER,trB);gl.bufferSubData(gl.ARRAY_BUFFER,0,trD,0,nt*8);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);use(P.trail,X);gl.bindVertexArray(trV);gl.drawArrays(gl.TRIANGLE_STRIP,0,nt*2);gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND)}
 // shadow
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);bind(shF);gl.clear(gl.DEPTH_BUFFER_BIT);const Y=Object.assign({},X,{uVP:SVP,uX0:Math.round(s.x/.35)*.35,uSh:null});delete Y.uSh;delete Y.uShC;
 use(P.waterS,Y);gl.bindVertexArray(waterSG.vao);gl.drawElements(gl.TRIANGLES,waterSG.n,gl.UNSIGNED_INT,0);use(P.boardS,Y);gl.bindVertexArray(bV);gl.drawElements(gl.TRIANGLES,bm.ix.length,gl.UNSIGNED_SHORT,0);use(P.bodyS,Y);drawBody();
 bind(scF);gl.clear(gl.DEPTH_BUFFER_BIT);Y.uVP=CVP;use(P.boardS,Y);gl.bindVertexArray(bV);gl.drawElements(gl.TRIANGLES,bm.ix.length,gl.UNSIGNED_SHORT,0);use(P.bodyS,Y);drawBody();
 // main
 bind(R.ms,W,H);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);use(P.bg,Object.assign({uIVP:inv(VP)},X));fsq();gl.enable(gl.DEPTH_TEST);
 const Is=Object.assign({},X,{uIH:T.ih,uIN:T.in,uIRot:IR});gl.bindVertexArray(islG.vao);const px=(s.x*.35)%2600;for(const ip of SC.at.map(a=>[cp[0]+a[0],a[1],a[2]])){use(P.isl,Object.assign(Is,{uIPos:ip}));gl.drawElements(gl.TRIANGLES,islG.n,gl.UNSIGNED_INT,0)}
 if(!G.noProps){const m=X.uM;Props.draw(P.prop,X,cp);X.uM=m}
 gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);use(P.water,X);gl.bindVertexArray(waterG.vao);gl.drawElements(gl.TRIANGLES,waterG.n,gl.UNSIGNED_INT,0);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
 use(P.board,X);gl.bindVertexArray(bV);gl.drawElements(gl.TRIANGLES,bm.ix.length,gl.UNSIGNED_SHORT,0);
 use(P.body,X);drawBody();gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);use(P.hair,X);gl.bindVertexArray(hairV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,32,NHAIR);use(P.rope,X);gl.bindVertexArray(ropeV);gl.bindBuffer(gl.ARRAY_BUFFER,ropeB);gl.bufferSubData(gl.ARRAY_BUFFER,0,Anim.ropeData());gl.drawArrays(gl.TRIANGLE_STRIP,0,Anim.LS*2);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.rs);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
 // particles
 bind(R.col,W,H);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);X.uDepth=R.dt;const NSP=60000;X.uN=NSP;
 if(G.noFx){gl.disable(gl.BLEND)}else{use(P.spray,X);gl.bindVertexArray(emptyVAO);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,NSP);use(P.part,X);gl.bindVertexArray(partV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Part.N);gl.disable(gl.BLEND)}
 // bloom
 let src=R.ct;for(let i=0;i<6;i++){bind(R.bl[i]);use(P.down,{uS:src,uFirst:i?0:1});fsq();src=R.bl[i].tex}
 src=R.bl[5].tex;for(let i=4;i>=0;i--){bind(R.bu[i]);use(P.up,{uS:src});fsq();gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use(P.up,{uS:R.bl[i].tex});fsq();gl.disable(gl.BLEND);src=R.bu[i].tex}
 const sp=[0,0,0];for(let i=0;i<3;i++)sp[i]=[0,1,3].map(k=>VP[[0,1,3][i]+0]&&0);const sx4=[0,1,3].map(r=>VP[r]*SUN[0]+VP[4+r]*SUN[1]+VP[8+r]*SUN[2]);const sv=sx4[2]>0?1:0,su2=[sx4[0]/sx4[2]*.5+.5,sx4[1]/sx4[2]*.5+.5];const edge=sv*(1-sstep(.2,.9,Math.max(Math.abs(su2[0]-.5),Math.abs(su2[1]-.5))));
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);use(P.post,{uS:R.ct,uBl:R.bu[0].tex,uB2:R.bl[1].tex,uNoise:T.noise,uRes:[W,H],uSunP:su2,uSunV:edge,uTm:s.time,uWetL:s.wet,uFade:s.fade,uSpd:!G.freeze&&!(s.demo&&!Cam.demoChase)&&s.mode==='ride'||!G.freeze&&!(s.demo&&!Cam.demoChase)&&s.mode==='air'?clamp((s.v-13)/14,0,.6):0});fsq();
}
function inv(m){const a=m,b=new Float32Array(16),s0=a[0]*a[5]-a[4]*a[1],s1=a[0]*a[6]-a[4]*a[2],s2=a[0]*a[7]-a[4]*a[3],s3=a[1]*a[6]-a[5]*a[2],s4=a[1]*a[7]-a[5]*a[3],s5=a[2]*a[7]-a[6]*a[3],c5=a[10]*a[15]-a[14]*a[11],c4=a[9]*a[15]-a[13]*a[11],c3=a[9]*a[14]-a[13]*a[10],c2=a[8]*a[15]-a[12]*a[11],c1=a[8]*a[14]-a[12]*a[10],c0=a[8]*a[13]-a[12]*a[9],d=1/(s0*c5-s1*c4+s2*c3+s3*c2-s4*c1+s5*c0);
 b[0]=(a[5]*c5-a[6]*c4+a[7]*c3)*d;b[1]=(-a[1]*c5+a[2]*c4-a[3]*c3)*d;b[2]=(a[13]*s5-a[14]*s4+a[15]*s3)*d;b[3]=(-a[9]*s5+a[10]*s4-a[11]*s3)*d;b[4]=(-a[4]*c5+a[6]*c2-a[7]*c1)*d;b[5]=(a[0]*c5-a[2]*c2+a[3]*c1)*d;b[6]=(-a[12]*s5+a[14]*s2-a[15]*s1)*d;b[7]=(a[8]*s5-a[10]*s2+a[11]*s1)*d;b[8]=(a[4]*c4-a[5]*c2+a[7]*c0)*d;b[9]=(-a[0]*c4+a[1]*c2-a[3]*c0)*d;b[10]=(a[12]*s4-a[13]*s2+a[15]*s0)*d;b[11]=(-a[8]*s4+a[9]*s2-a[11]*s0)*d;b[12]=(-a[4]*c3+a[5]*c1-a[6]*c0)*d;b[13]=(a[0]*c3-a[1]*c1+a[2]*c0)*d;b[14]=(-a[12]*s3+a[13]*s1-a[14]*s0)*d;b[15]=(a[8]*s3-a[9]*s1+a[10]*s0)*d;return b}
// ---- HUD ----
const $=i=>document.getElementById(i);let hintK=null;
Hud.pop=(t,s,c)=>{const e=document.createElement('div');e.className='pop '+(c||'');e.innerHTML='<i>'+t+'</i><span>'+(s||'')+'</span>';$('pops').prepend(e);while($('pops').children.length>3)$('pops').lastChild.remove();setTimeout(()=>e.remove(),2100)};
Hud.tube=t=>{$('tube').style.opacity=t>.15?1:0;if(t)$('tube').textContent='管浪 '+t.toFixed(1)+' 秒'};
Hud.start=d=>{$('hud').style.opacity=d?0:1;$('res').className=''};
Hud.result=v=>{$('res').className=v?'on':'';if(v){$('why').textContent=S.why;$('tip').textContent=Coach.on&&Coach.tips[S.why]||'';$('rs').textContent=Math.round(S.score).toLocaleString();$('rb').innerHTML=(S.newBest?'<em>新紀錄！</em>　':'最佳 '+Math.round(S.best).toLocaleString()+'　')+'騎乘 '+S.ride.toFixed(0)+' 秒　最長管浪 '+S.longTube.toFixed(1)+' 秒　最高騰空 '+S.maxAir.toFixed(1)+' m'}};
function hud(dt){const s=S;$('score').textContent=Math.round(s.score).toLocaleString();$('mult').textContent=s.mult>1?'×'+s.mult.toFixed(1):'';$('mult').style.opacity=clamp(s.comboT/2,0,1);$('spd').textContent=Math.round((s.mode==='air'?V.len(s.vel):s.mode==='wipe'?0:s.v)*3.6);
 const q=clamp((s.d+22)/90,0,1);$('dot').style.left=(q*100)+'%';$('chg').style.width=(s.charge*100)+'%';
 const h=Coach.tick(dt),k=h?h.k+(h.k==='ok'?h.html:''):'';if(k!==hintK){hintK=k;const e=$('hint');e.className=h?'on '+(h.cls||''):'';if(h)e.innerHTML='<div>'+(h.label?'<small>'+h.label+'</small>':'')+h.html+'</div>'}}
// 場景選單：點選或按 1–4（標題畫面）、N（任何時候換下一個），以網址參數重新載入
const go=k=>{location.search=k==='reef'?'':'?scene='+k},SK=Object.keys(SCENES);
for(const k of SK){const b=document.createElement('button');b.textContent=SCENES[k].name;b.className=k===SCK?'on':'';b.onclick=e=>{e.stopPropagation();if(k!==SCK)go(k)};$('scenes').append(b)}
const begin=()=>{Snd.init();$('title').className='off';Game.restart()};
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.repeat)return;
 if(e.code==='KeyN'){go(SK[(SK.indexOf(SCK)+1)%SK.length]);return}if(S.demo&&/^Digit[1-9]$/.test(e.code)){const k=SK[e.code[5]-1];if(k&&k!==SCK)go(k);return}
 if(S.demo){if(e.code==='Space'||e.code==='Enter'){begin();S.jPrev=true;Keys.Space=e.code==='Space';return}}
 Keys[e.code]=true;if(e.code==='Space')S.tap=true;if(e.code==='KeyR'&&!S.demo)Game.restart();if(e.code==='KeyC')Cam.mode=(Cam.mode+1)%3;if(e.code==='KeyM')Snd.mute=!Snd.mute;if((e.code==='KeyP'||e.code==='Escape')&&!S.demo){S.paused=!S.paused;$('pause').className=S.paused?'on':''}if(e.code==='KeyH'&&!S.demo)Hud.pop(Coach.toggle()?'提示開啟':'提示關閉','');if(e.code==='KeyF')$('fps').hidden=!$('fps').hidden});
addEventListener('keyup',e=>{Keys[e.code]=false});addEventListener('blur',()=>{for(const k in Keys)Keys[k]=false});$('title').addEventListener('click',()=>S.demo&&begin());
Game.reset(true);
let last=performance.now(),ft=[],acc=0;
function frame(now){let dt=clamp((now-last)/1000,0,.05);last=now;if(G.step)dt=G.step;ft.push(now);while(ft.length&&ft[0]<now-1000)ft.shift();G.fps=ft.length;
 resize();const n=Math.max(1,Math.ceil(dt/.009));if(!G.freeze){for(let i=0;i<n;i++)Game.step(dt/n);if(!S.paused){Cam.update(dt);Props.step(dt*S.scale)}}else Cam.update(1e-5);
 let q=null;if(tq&&qs.length<4){q=gl.createQuery();gl.beginQuery(tq.TIME_ELAPSED_EXT,q)}render(S.paused||G.freeze?0:dt);if(q){gl.endQuery(tq.TIME_ELAPSED_EXT);qs.push(q)}
 if(qs.length&&gl.getQueryParameter(qs[0],gl.QUERY_RESULT_AVAILABLE)){const m=gl.getQueryParameter(qs[0],gl.QUERY_RESULT)/1e6;G.ms=G.ms?G.ms*.9+m*.1:m;gl.deleteQuery(qs.shift())}
 hud(dt);Snd.update({d:S.d,v:S.v,tube:S.tube,carve:S.mode==='ride'?clamp(S.cut||0,0,1):0,air:S.mode==='air',paused:S.paused});
 if(!$('fps').hidden)$('fps').textContent=G.fps+' fps　GPU '+G.ms.toFixed(1)+' ms　'+W+'×'+H;requestAnimationFrame(frame)}
Body.image().then(m=>{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);const t=tex(m.width,m.height,gl.SRGB8_ALPHA8,RGBA,gl.UNSIGNED_BYTE,{mip:1,aniso:8});gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,m.width,m.height,RGBA,gl.UNSIGNED_BYTE,m);gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);T.skin=t;
 $('load').remove();last=performance.now();G.ready=true;requestAnimationFrame(frame)}).catch(e=>fail('人物貼圖載入失敗：'+e.message));
})();
