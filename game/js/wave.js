'use strict';
// 浪的形狀：橫截面由控制點 (z,y) 描述，隨「破浪相位 p」變形；沿 x 方向以剝浪點 (peel) 推進。
// 同一張查表同時給 GPU 頂點著色器與 CPU 物理使用，所以衝浪手永遠貼著看到的浪面。
const H0=8.5, FLOW=9.0, NU=512, NP=128, UMAX=19;
const SUN=V.norm(SC.sun);
const KP=[0,.3,.45,.62,.8,1];
const KEYS=[
 [[-9,0],[-6,.07],[-4,.25],[-2.4,.55],[-1.2,.85],[-.5,.97],[-.3,.99],[-.15,1],[0,1],[.12,.99],[.25,.975],[.4,.95],[.55,.91],[.9,.78],[1.4,.53],[2,.27],[2.8,.08],[4,0],[6,0],[9,0]],
 [[-9,0],[-6,.06],[-4,.2],[-2.4,.47],[-1.2,.8],[-.5,.97],[-.25,1.02],[-.1,1.04],[.03,1.05],[.12,1.03],[.18,.98],[.24,.92],[.3,.85],[.44,.67],[.7,.4],[1.1,.16],[1.8,0],[3,-.05],[5.5,0],[9,0]],
 [[-9,0],[-6,.05],[-4,.18],[-2.4,.43],[-1.2,.75],[-.5,.94],[-.15,1.02],[.12,1.07],[.36,1.07],[.52,.98],[.34,.95],[.14,.89],[.03,.77],[.02,.56],[.22,.29],[.62,.08],[1.4,-.05],[3,-.06],[5.5,0],[9,0]],
 [[-9,0],[-6,.05],[-4,.17],[-2.4,.4],[-1.2,.7],[-.5,.89],[0,1.0],[.5,1.02],[.98,.86],[1.26,.5],[1.0,.74],[.54,.92],[.02,.87],[-.22,.55],[.0,.2],[.5,.01],[1.3,-.06],[3,-.06],[5.5,0],[9,0]],
 [[-9,0],[-6,.05],[-4,.16],[-2.4,.36],[-1.2,.62],[-.5,.8],[.05,.92],[.62,.91],[1.18,.6],[1.52,-.12],[1.3,.4],[.78,.76],[.15,.78],[-.2,.48],[.0,.17],[.42,.01],[1.05,-.05],[3,-.05],[5.5,0],[9,0]],
 [[-9,0],[-6,.04],[-4,.12],[-2.4,.24],[-1.2,.38],[-.5,.47],[0,.53],[.5,.55],[.98,.49],[1.32,.33],[1.38,.2],[1.4,.12],[1.42,.06],[1.48,.03],[1.6,.01],[1.8,0],[2.2,-.02],[3.2,-.02],[5.5,0],[9,0]]];
const prof=new Float32Array(NU*NP*4); // z,y,arc,thickness
(function(){
 const pts=[];
 for(let ip=0;ip<NP;ip++){
  const p=ip/(NP-1);let k=0;while(k<KP.length-2&&p>KP[k+1])k++;
  const h=KP[k+1]-KP[k],t=(p-KP[k])/h,t2=t*t,t3=t2*t,cp=[];
  const tan=(k,i,c)=>{const a=Math.max(0,k-1),b=Math.min(KP.length-1,k+1);return(KEYS[b][i][c]-KEYS[a][i][c])/(KP[b]-KP[a])};
  for(let i=0;i<20;i++){const q=[0,0];for(let c=0;c<2;c++)
   q[c]=(2*t3-3*t2+1)*KEYS[k][i][c]+(t3-2*t2+t)*h*tan(k,i,c)+(3*t2-2*t3)*KEYS[k+1][i][c]+(t3-t2)*h*tan(k+1,i,c);cp.push(q)}
  const at=i=>i<0?[2*cp[0][0]-cp[1][0],0]:i>19?[2*cp[19][0]-cp[18][0],0]:cp[i];
  const row=[];
  for(let j=0;j<NU;j++){const u=j/(NU-1)*UMAX,i=Math.min(18,Math.floor(u)),f=u-i;
   const b=[(1-f)**3/6,(3*f**3-6*f*f+4)/6,(-3*f**3+3*f*f+3*f+1)/6,f**3/6];
   const o=[0,0];for(let m=0;m<4;m++){const q=at(i-1+m);o[0]+=q[0]*b[m];o[1]+=q[1]*b[m]}row.push(o)}
  // arc length measured from the front (shore side)
  const arc=new Float32Array(NU);arc[NU-1]=row[NU-1][0];
  for(let j=NU-2;j>=0;j--)arc[j]=arc[j+1]-Math.hypot(row[j+1][0]-row[j][0],row[j+1][1]-row[j][1]);
  // thickness of water toward the sun, in the cross-section plane
  const sl=Math.hypot(SUN[2],SUN[1]),sz=SUN[2]/sl,sy=SUN[1]/sl,th=new Float32Array(NU);
  for(let j=0;j<NU;j++){const a=row[Math.max(0,j-1)],b=row[Math.min(NU-1,j+1)];let nz=-(b[1]-a[1]),ny=b[0]-a[0];const l=Math.hypot(nz,ny)||1;nz/=l;ny/=l;
   const nd=nz*sz+ny*sy;let best=9;
   if(nd<0){const oz=row[j][0]-nz*.004,oy=row[j][1]-ny*.004;
    for(let m=0;m<NU-1;m++){if(Math.abs(m-j)<2)continue;const A=row[m],B=row[m+1],ez=B[0]-A[0],ey=B[1]-A[1],den=sz*ey-sy*ez;if(Math.abs(den)<1e-9)continue;
     const wz=A[0]-oz,wy=A[1]-oy,tt=(wz*ey-wy*ez)/den,ss=(wz*sy-wy*sz)/den;if(tt>0&&ss>=0&&ss<=1&&tt<best)best=tt}
    best=Math.min(best/sl,9)}else best=0;
   th[j]=best}
  pts.push(th);
  for(let j=0;j<NU;j++){const o=(ip*NU+j)*4;prof[o]=row[j][0];prof[o+1]=row[j][1];prof[o+2]=arc[j]}
 }
 // blur thickness for smooth shading
 for(let ip=0;ip<NP;ip++)for(let j=0;j<NU;j++){let s=0,w=0;for(let a=-3;a<=3;a++)for(let b=-5;b<=5;b++){const q=pts[clamp(ip+a,0,NP-1)][clamp(j+b,0,NU-1)],g=Math.exp(-(a*a/5+b*b/12));s+=Math.min(q,3)*g;w+=g}prof[(ip*NU+j)*4+3]=s/w}
})();
const Wave={
 xp:0,t:0,
 sec:x=>4*Math.sin(x*.037)+2*Math.sin(x*.083+1.3),
 d(x){return x-this.xp+this.sec(x)},
 ph:d=>d>0?.5*Math.exp(-d/28):1-.5*Math.exp(d/28),
 h(x,d){return H0*lerp(1,.42,sstep(15,190,d))*lerp(1,.5,sstep(120,320,-d))*(1+.07*Math.sin(x*.021)+.05*Math.sin(x*.047+2))},
 zo(d){const c=Math.min(Math.abs(d),400);return d>0?-.42*c*c/(c+140):-.2*c*c/(c+140)},
 swell(x,z){const t=this.t;return .42*Math.sin(z*.052+x*.013-t*.5)+.3*Math.sin(z*.031-x*.027-t*.4)+.2*Math.sin(x*.06+z*.04-t*.7)},
 look(u,p,c){const a=clamp(u/UMAX,0,1)*(NU-1),b=clamp(p,0,1)*(NP-1),i=Math.min(NU-2,a|0),j=Math.min(NP-2,b|0),f=a-i,g=b-j,o=(j*NU+i)*4+c,r=NU*4;
  return(prof[o]*(1-f)+prof[o+4]*f)*(1-g)+(prof[o+r]*(1-f)+prof[o+r+4]*f)*g},
 pos(x,u){const d=this.d(x),p=this.ph(d),H=this.h(x,d);let z=this.look(u,p,0),y=this.look(u,p,1);
  const zz=z*H+this.zo(d);return[x,y*H+this.swell(x,zz)*sstep(2,8,Math.abs(z)),zz]},
 frame(x,u){const e=.35,P=this.pos(x,u),a=this.pos(x+e,u),b=this.pos(x-e,u),c=this.pos(x,Math.min(UMAX,u+.06)),q=this.pos(x,u-.06);
  const Tx=V.norm(V.sub(a,b)),du=V.sub(c,q),mu=V.len(du)/.12,Tu=V.norm(du),N=V.norm(V.cross(Tu,Tx));return{P,Tx,Tu,N,mu}},
 // highest sheet at (x,z)
 height(x,z){let best=-1e9,bu=0,pu=0,pp=this.pos(x,0);if(z<=pp[2])return{y:pp[1],u:0};
  for(let u=.2;u<=UMAX+.001;u+=.2){const q=this.pos(x,Math.min(u,UMAX));if((pp[2]-z)*(q[2]-z)<=0){const f=(z-pp[2])/((q[2]-pp[2])||1e-6),y=lerp(pp[1],q[1],f);if(y>best){best=y;bu=lerp(pu,u,f)}}pp=q;pu=u}
  if(best<-1e8)return{y:this.swell(x,z),u:UMAX};return{y:best,u:bu}}
};
const WAVE_GLSL=`
uniform sampler2D uProf,uNoise;uniform float uT,uXp;uniform vec3 uSurf;
const float H0=${H0.toFixed(2)},FLOW=${FLOW.toFixed(1)};
float gXp;
float dOf(float x){return x-gXp+4.*sin(x*.037)+2.*sin(x*.083+1.3);}
float phOf(float d){return d>0.?.5*exp(-d/28.):1.-.5*exp(d/28.);}
float hOf(float x,float d){return H0*mix(1.,.42,smoothstep(15.,190.,d))*mix(1.,.5,smoothstep(120.,320.,-d))*(1.+.07*sin(x*.021)+.05*sin(x*.047+2.));}
float zoOf(float d){float c=min(abs(d),400.);return (d>0.?-.42:-.2)*c*c/(c+140.);}
float swell(float x,float z){return .42*sin(z*.052+x*.013-uT*.5)+.3*sin(z*.031-x*.027-uT*.4)+.2*sin(x*.06+z*.04-uT*.7);}
vec4 profAt(float u,float p){return textureLod(uProf,vec2((clamp(u/19.,0.,1.)*${NU-1}.+.5)/${NU}.,(clamp(p,0.,1.)*${NP-1}.+.5)/${NP}.),0.);}
// returns pos; info = (phase, H, arc coordinate, thickness)
vec3 waveBase(float x,float u,out vec4 info){
 float d=dOf(x),p=phOf(d),H=hOf(x,d);vec4 q=profAt(u,p);float zo=zoOf(d);
 float z=q.x*H+zo,arc=q.z*H+zo;float ex=0.;
 if(u>19.)ex=(u-19.)*1000.;if(u<0.)ex=u*1000.;z+=ex;arc+=ex;
 float zr=z-zo;float w=smoothstep(2.,8.,abs(zr)/H);
 float y=q.y*H+swell(x,z)*w;
 float b=-zr-135.-12.*sin(x*.011);y+=smoothstep(60.,90.,-zr)*(3.2*exp(-b*b/700.)+2.8*exp(-(b-125.)*(b-125.)/800.)+2.4*exp(-(b-260.)*(b-260.)/900.));
 info=vec4(p,H,arc,q.w*H);return vec3(x,y,z);}
float boilW(float u,float p){return smoothstep(.70,.86,p)*smoothstep(3.5,6.5,u)*(1.-smoothstep(15.5,17.4,u));}
`;
