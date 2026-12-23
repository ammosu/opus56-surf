'use strict';
const COMMON=`
#define PI 3.14159265
const vec3 SUN=vec3(${SUN.map(v=>v.toFixed(5)).join(',')});
const vec3 SUNC=${v3(SC.sunc)}*${SC.sunk.toFixed(3)};
const vec3 AMB=${v3(SC.amb)},DEEP=${v3(SC.deep)};
float hash1(uint n){n=(n<<13U)^n;n=n*(n*n*15731U+789221U)+1376312589U;return float(n&0x7fffffffU)/float(0x7fffffff);}
vec4 hash4(uint n){return vec4(hash1(n*4U+1U),hash1(n*4U+90001U),hash1(n*4U+180003U),hash1(n*4U+270007U));}
float hg(float c,float g){float g2=g*g;return (1.-g2)/pow(1.+g2-2.*g*c,1.5)/12.566;}
vec2 panoUV(vec3 d){return vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(clamp(asin(clamp(d.y,0.,1.))/(PI*.5),0.,1.)));}
vec3 panoDir(vec2 u){float a=(u.x-.5)*2.*PI,e=u.y*u.y*PI*.5;return vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));}
`;
const SKYU=`uniform sampler2D uSkyA,uSkyB;uniform float uSkyMix;
vec4 skyT(vec3 d,float l){vec2 u=panoUV(d);u.y=max(u.y,.004);return mix(textureLod(uSkyA,u,l),textureLod(uSkyB,u,l),uSkyMix);}
vec3 fogc(vec3 d){d.y=.035;return skyT(normalize(d),5.).rgb;}
vec3 fog(vec3 c,vec3 v,float dist){dist*=${SC.fog.toFixed(3)};float f=1.-exp(-dist*.000085-dist*dist*.7e-8);return mix(c,fogc(v),f);}
`;
const SH={};
// ---------- baked textures ----------
const NOISEF=`
vec2 g2(ivec2 i,int s){uint n=uint(i.x)*1619U+uint(i.y)*31337U+uint(s)*6971U;float a=hash1(n)*6.2831;return vec2(cos(a),sin(a));}
float pn(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);
#define GG(a,b) dot(g2(((i+ivec2(a,b))%per+per)%per,s),f-vec2(a,b))
return mix(mix(GG(0,0),GG(1,0),w.x),mix(GG(0,1),GG(1,1),w.x),w.y)*1.5;}
vec2 wor(vec2 p,int per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=((i+ivec2(x,y))%per+per)%per;uint n=uint(c.x)*1619U+uint(c.y)*31337U+uint(s)*6971U;vec2 o=vec2(hash1(n),hash1(n+77777U));float d=length(vec2(x,y)+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return vec2(a,b);}
float fb(vec2 p,int per,int s,int o){float a=.5,r=0.;for(int i=0;i<o;i++){r+=a*pn(p*float(per),per,s+i);per*=2;a*=.5;}return r;}
`;
SH.noise=COMMON+NOISEF+`in vec2 uv;out vec4 o;void main(){
 float b=0.,a=.5;int per=4;for(int i=0;i<6;i++){b+=a*abs(pn(uv*float(per),per,40+i));per*=2;a*=.52;}
 float w=0.;w+=.6*wor(uv*6.,6,3).x+.3*wor(uv*13.,13,4).x+.15*wor(uv*29.,29,5).x;
 o=vec4(fb(uv,4,1,7)*1.6,1.-b*2.2,1.-w,fb(uv,8,20,6)*1.6);}`;
// foam: R lace web, G fine bubbles, B soft clumps, A lace fine
SH.foam=COMMON+NOISEF+`in vec2 uv;out vec4 o;
float sw(vec2 p,int per,int s,float k){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float a=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 c=((i+ivec2(x,y))%per+per)%per;uint n=uint(c.x)*1619U+uint(c.y)*31337U+uint(s)*6971U;vec2 o=vec2(hash1(n),hash1(n+77777U));float w=.75+.6*hash1(n+1234U);a+=exp(-k*length(vec2(x,y)+o-f)*w);}return -log(a)/k;}
void main(){vec2 q=uv+.030*vec2(fb(uv,4,60,2),fb(uv,4,70,2))+.007*vec2(fb(uv,17,61,2),fb(uv,17,71,2));
 float c=fb(uv,5,30,5),c2=fb(uv,11,34,4);
 float a=smoothstep(.12,.72,sw(q*8.,8,1,9.)),b=smoothstep(.10,.70,sw(q*19.+.2*c,19,2,9.)),d=smoothstep(.08,.68,sw(q*43.,43,3,9.)),e=smoothstep(.05,.62,sw(uv*97.,97,4,9.));
 float lace=a*(.42+.58*b)*(.62+.38*d)*(.8+.2*e);lace=pow(clamp(lace*1.3,0.,1.),1.15)+c*.16;
 float fine=b*(.5+.5*d)*(.7+.3*e)*1.25+c2*.3;
 float bub=wor(uv*90.,90,8).x*.6+wor(uv*170.,170,9).x*.4;
 o=vec4(clamp(lace,0.,1.),1.-bub,clamp(.5+c*.9,0.,1.),clamp(fine,0.,1.));}`;
SH.waven=COMMON+`in vec2 uv;out vec4 o;void main(){vec2 s=vec2(0.);float h=0.;
 for(int i=0;i<90;i++){vec4 r=hash4(uint(i)+11U);float k=2.+pow(r.x,1.7)*46.;float a=(r.y-.5)*2.6+1.57;vec2 K=floor(vec2(cos(a),sin(a))*k+.5);if(r.w>.72)K=K.yx;float kl=max(length(K),1.);
  float amp=.30/pow(kl,1.15);float ph=dot(K,uv)*6.2831+r.z*6.2831;float sn=sin(ph),cs=cos(ph);
  float sh=exp(sn-1.);h+=amp*sh;s+=amp*sh*cs*K*.32;}
 o=vec4(s,h,dot(s,s));}`;
SH.vol=COMMON+`uniform float uZ;in vec2 uv;out vec4 o;
vec3 h3(ivec3 i,int per,int s){i=(i%per+per)%per;uint n=uint(i.x)*1619U+uint(i.y)*31337U+uint(i.z)*6971U+uint(s)*1013U;return vec3(hash1(n),hash1(n+50021U),hash1(n+99991U));}
float pn3(vec3 p,int per,int s){ivec3 i=ivec3(floor(p));vec3 f=fract(p),w=f*f*(3.-2.*f);float r=0.;for(int k=0;k<8;k++){ivec3 c=ivec3(k&1,(k>>1)&1,k>>2);vec3 g=h3(i+c,per,s)*2.-1.;vec3 m=mix(1.-w,w,vec3(c));r+=dot(g,f-vec3(c))*m.x*m.y*m.z;}return r;}
float w3(vec3 p,int per,int s){ivec3 i=ivec3(floor(p));vec3 f=fract(p);float d=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=vec3(x,y,z);d=min(d,length(c+h3(i+ivec3(x,y,z),per,s)-f));}return 1.-min(d,1.);}
void main(){vec3 p=vec3(uv,uZ);float a=.5,f=0.;int per=5;for(int i=0;i<5;i++){f+=a*pn3(p*float(per),per,i);per*=2;a*=.5;}
 float wf=w3(p*6.,6,9)*.6+w3(p*13.,13,10)*.28+w3(p*26.,26,11)*.12;
 float hf=w3(p*12.,12,12)*.55+w3(p*25.,25,13)*.3+w3(p*50.,50,14)*.15;
 float pw=clamp((f*1.1+.5),0.,1.);pw=clamp(mix(wf,1.,pw*.75)*1.0-.12,0.,1.);
 o=vec4(pw,wf,hf,clamp(f+.5,0.,1.));}`;
// ---------- sky panorama: atmosphere + volumetric clouds ----------
SH.sky=COMMON+`uniform sampler3D uVol;uniform sampler2D uNoise;uniform float uCT;in vec2 uv;out vec4 o;
const float R0=6371e3,R1=6431e3;const vec3 BR=vec3(5.8,13.5,33.1)*1e-6;const float BM=6.5e-6;
float sph(vec3 p,vec3 d,float r){float b=dot(p,d),c=dot(p,p)-r*r,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
vec3 atmo(vec3 d,out vec3 T){vec3 p=vec3(0.,R0+30.,0.);float L=sph(p,d,R1),s=L/28.;vec2 od=vec2(0.);vec3 r=vec3(0.),m=vec3(0.);float mu=dot(d,SUN);
 for(int i=0;i<28;i++){vec3 q=p+d*(float(i)+.5)*s;float h=length(q)-R0;vec2 k=exp(-h/vec2(8000.,1300.))*s;od+=k;float l=sph(q,SUN,R1)/8.;vec2 ol=vec2(0.);for(int j=0;j<8;j++){float hh=length(q+SUN*(float(j)+.5)*l)-R0;ol+=exp(-hh/vec2(8000.,1300.))*l;}
  vec3 tt=exp(-(BR*(od.x+ol.x)+BM*1.1*(od.y+ol.y)));r+=tt*k.x;m+=tt*k.y;}
 T=exp(-(BR*od.x+BM*1.1*od.y));
 return ${SC.sky.toFixed(2)}*(r*BR*3./(16.*PI)*(1.+mu*mu)+m*BM*(hg(mu,.78)*.8+hg(mu,.3)*.2));}
const float CB=1000.,CT=2300.;
float dens(vec3 p,bool hi){float h=(p.y-CB)/(CT-CB);if(h<0.||h>1.)return 0.;vec3 q=p+vec3(uCT*9.,0.,uCT*4.);
 vec2 w=q.xz/17000.;float cov=textureLod(uNoise,w,1.).r*.7+textureLod(uNoise,w*2.3+.3,2.).a*.45+${SC.cloud.toFixed(3)};
 cov=smoothstep(-.12,.55,cov);if(cov<=0.)return 0.;
 vec4 n=textureLod(uVol,q/vec3(5200.,5200.,5200.),0.),n2=textureLod(uVol,q/1900.+.37,0.);
 float b=n.r*.45+n2.g*.55;
 float dome=cov*(.55+.75*n.a);float g=smoothstep(0.,.07,h)*(1.-smoothstep(.25,1.,h/max(dome,.05)));
 float dd=b*.75+cov*.55+g*.75-1.38;if(dd<=0.)return 0.;
 if(hi){float e=textureLod(uVol,q/760.,0.).b*.65+textureLod(uVol,q/310.,0.).b*.35;dd-=(1.-e)*.17*(1.-smoothstep(.0,.5,dd));}
 return clamp(dd*3.6,0.,1.);}
void main(){vec3 d=panoDir(uv),T;d.y=max(d.y,.0008);vec3 sky=atmo(normalize(d),T);float mu=dot(d,SUN);
 // cirrus
 {float t=7500./(d.y+.05);vec2 c=d.xz*t/26000.+uCT*.0002;c+=.06*textureLod(uNoise,c*1.3,0.).ra;float ci=textureLod(uNoise,vec2(c.x*.6,c.y*2.2),0.).r*.7+textureLod(uNoise,c*3.1,0.).a*.35;ci=smoothstep(.05,.9,ci)*.5*smoothstep(.02,.25,d.y);sky=mix(sky,vec3(1.,.96,.9)*(1.1+3.*hg(mu,.6)),ci*.6);}
 {float hl=dot(sky,vec3(.3,.5,.2));float k=exp(-d.y*7.5);sky=mix(sky,hl*${v3(SC.hz)}+vec3(.02,.05,.09)*AMB,k*.85);}float a=1.;vec3 c=vec3(0.);
 vec3 P0=vec3(0.,R0+5.,0.);float t0=sph(P0,d,R0+CB),t1=sph(P0,d,R0+CT);t1=min(t1,t0+16000.);
 float N=150.,s=(t1-t0)/N,t=t0+s*hash1(uint(gl_FragCoord.x)*1973U+uint(gl_FragCoord.y)*9277U);float tw=0.,ta=0.;
 float ph=mix(hg(mu,.82)*.55+hg(mu,.35)*.6,hg(mu,-.2),.3)*12.566;
 for(float i=0.;i<N&&a>.02;i++,t+=s){vec3 p=P0+d*t;vec3 q=vec3(p.x,length(p)-R0,p.z);float k=dens(q,true);if(k>0.){
   float od=0.,ls=45.;vec3 lp=q;for(int j=0;j<6;j++){lp+=SUN*ls;od+=dens(lp,j<3)*ls;ls*=1.65;}
   float sg=.020;float hh=(q.y-CB)/(CT-CB);
   vec3 sun=SUNC*.32*ph*(exp(-od*sg)+.38*exp(-od*sg*.28)+.16*exp(-od*sg*.07))*(1.-.75*exp(-k*9.));
   vec3 amb=mix(vec3(.30,.36,.46),vec3(.55,.70,.95),hh)*.95*${v3(SC.cloudAmb)};
   float tr=exp(-k*sg*s);vec3 L=sun*.42+amb*.62;c+=a*(1.-tr)*L;tw+=a*(1.-tr);ta+=a*(1.-tr)*t;a*=tr;}}
 if(tw>0.){float dist=ta/tw;float f=1.-exp(-dist/26000.);c=mix(c,sky*tw,f);}
 vec3 r=sky*a+c;float hz=smoothstep(.0,.05,d.y);o=vec4(max(r,0.)*${v3(SC.tint)},mix(a,1.,1.-hz)*step(.001,d.y));o.a=a;}`;
SH.bg=COMMON+SKYU+`uniform mat4 uIVP;uniform vec3 uCam;in vec2 uv;out vec4 o;void main(){vec4 h=uIVP*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(h.xyz/h.w-uCam);
 vec4 s=skyT(d,0.);vec3 c=s.rgb;float m=dot(d,SUN);float disc=smoothstep(.99988,.99994,m);c+=s.a*s.a*(SUNC*disc*10.+SUNC*.25*pow(max(m,0.),900.)+SUNC*.05*pow(max(m,0.),90.));if(d.y<0.)c=fogc(d);o=vec4(min(c,vec3(40.)),1.);}`;
// ---------- island ----------
SH.islH=COMMON+NOISEF+`in vec2 uv;out vec4 o;const vec3 IS_=${v3(SC.size)};
float ridge(vec2 p){float a=.5,r=0.,pr=1.;vec2 s=vec2(0.);for(int i=0;i<7;i++){float n=1.-abs(pn(p,4096,i+5));n*=n;r+=a*n*pr;pr=clamp(n*1.3,0.,1.);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=i<2?.5:.40;}return r;}
void main(){vec2 p=uv*vec2(9.,4.)+vec2(40.,31.);vec2 w=vec2(pn(p*.8,4096,90),pn(p*.8+9.,4096,91));p+=.35*w;
 float r=ridge(p);
 // spine profile along x: several peaks
 float x=uv.x;float sp=.95*exp(-pow((x-.30)/.13,2.))+.72*exp(-pow((x-.52)/.12,2.))+.5*exp(-pow((x-.74)/.11,2.))+.35*exp(-pow((x-.12)/.07,2.));
 float z=(uv.y-.52)*2.;float edge=1.-smoothstep(.25,.95,abs(z)+.22*w.x);float ends=smoothstep(.0,.09,x)*(1.-smoothstep(.84,.98,x));
 float m=sp*edge*ends;float h=m*(.50+.72*r);
 // fluted cliffs
 float fl=abs(pn(vec2(uv.x*70.+w.y*2.,uv.y*6.),4096,55));h-=.05*fl*smoothstep(.1,.4,h);

#if ${SC.isl}==1
 {float cx=x+.05*w.y*.6,ed=min(min(cx-.05,.95-cx)*IS_.x,(1.-abs(z)-.12*abs(w.x))*.5*IS_.z);ed+=70.*pn(uv*vec2(9.,4.),4096,60)+34.*pn(uv*vec2(26.,11.)+w,4096,61)+13.*pn(uv*vec2(83.,35.),4096,62)+5.*pn(uv*vec2(230.,95.),4096,63);float cl=.42*smoothstep(0.,20.,ed)+.33*smoothstep(24.,40.,ed)+.25*smoothstep(48.,95.,ed);h=.055+cl*(.62+.20*x+.10*w.x+.05*r)*mix(.72,1.,smoothstep(.02,.3,x))-(1.-cl)*.03;}
#elif ${SC.isl}==2
 {float e2=smoothstep(.02,.14,x+.03*w.y)*(1.-smoothstep(.80,.97,x+.04*w.x))*(1.-smoothstep(.55,.95,abs(z)+.25*w.x));float tr=.5+.5*pn(uv*vec2(210.,60.),4096,71),t2=.5+.5*pn(uv*vec2(520.,150.),4096,72);h=.055-.02+.10*smoothstep(.0,.3,e2)+smoothstep(.35,.75,e2)*(.42+.30*tr*tr+.16*t2+.2*w.y);}
#endif
 h=h-.055;h=h>0.?pow(h,.82):h;o=vec4(h,r,fl,1.);}`;
const ISL=`uniform sampler2D uIH;const vec3 IS=${v3(SC.size)};`;
SH.islN=COMMON+ISL+`in vec2 uv;out vec4 o;float H(vec2 u){return max(texture(uIH,u).r,-.02)*IS.y;}
void main(){vec2 e=1./vec2(textureSize(uIH,0));float h=H(uv);vec3 n=normalize(vec3((H(uv-vec2(e.x,0.))-H(uv+vec2(e.x,0.)))/(2.*e.x*IS.x),1.,(H(uv-vec2(0.,e.y))-H(uv+vec2(0.,e.y)))/(2.*e.y*IS.z)));
 vec3 sl=uIslSun;float s=1.;for(int i=1;i<70;i++){float t=float(i)*14.;vec2 q=uv+sl.xz*t/IS.xz;float dh=h+sl.y*t-H(q);s=min(s,clamp(.5+dh/(t*.06+3.),0.,1.));}
 float ao=0.;for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 dd=vec2(cos(a),sin(a));float mx=0.;for(int j=1;j<6;j++){float t=float(j*j)*9.;mx=max(mx,(H(uv+dd*t/IS.xz)-h)/t);}ao+=1./(1.+mx*mx*1.6);}
 o=vec4(n.x,n.z,s,ao/12.);}`.replace('in vec2 uv;out vec4 o;','uniform vec3 uIslSun;in vec2 uv;out vec4 o;');
SH.islV=COMMON+ISL+`layout(location=0)in vec2 a;uniform mat4 uVP;uniform vec3 uIPos;uniform vec2 uIRot;out vec3 vP;out vec2 vU;void main(){vU=a;vec3 p=(vec3(a.x,0.,a.y)-vec3(.5,0.,.5))*IS;p.y=textureLod(uIH,a,0.).r*IS.y-3.;p.xz=vec2(p.x*uIRot.x-p.z*uIRot.y,p.x*uIRot.y+p.z*uIRot.x);p+=uIPos;vP=p;gl_Position=uVP*vec4(p,1.);}`;
SH.islF=COMMON+SKYU+ISL+`uniform sampler2D uIN,uNoise,uFoam;uniform vec3 uCam;uniform vec2 uIRot;in vec3 vP;in vec2 vU;out vec4 o;void main(){if(vP.y<-2.)discard;vec4 k=texture(uIN,vU);vec4 hh=texture(uIH,vU);vec3 n=normalize(vec3(k.x,sqrt(max(1.-k.x*k.x-k.y*k.y,.02)),k.y));
 vec4 a=texture(uNoise,vU*vec2(26.,12.)),b=texture(uNoise,vU*vec2(90.,40.)),st=texture(uNoise,vec2(vU.x*60.+vU.y*20.,vP.y*.0025));
 float slope=n.y+.16*a.r+.12*b.a;float veg=smoothstep(.42,.62,slope+${SC.veg.toFixed(3)});
 vec3 rock=mix(vec3(.16,.115,.085),vec3(.30,.235,.18),clamp(.5+st.r*.9+b.r*.4,0.,1.))*(.75+.5*hh.b)*${v3(SC.rock)};vec3 gr=mix(vec3(.028,.060,.016),vec3(.085,.125,.032),clamp(.5+a.a+b.r*.7,0.,1.));
 vec3 al=mix(rock,gr,veg);al=mix(vec3(.42,.36,.27),al,smoothstep(${SC.isl===2?'1.5,5.,vP.y+1.5*b.r':SC.isl===1?'-2.,3.,vP.y+6.*b.r':'4.,16.,vP.y+6.*b.r'}));
 vec3 nb=normalize(n+.35*vec3(b.r,0.,b.a));vec3 nw=vec3(nb.x*uIRot.x-nb.z*uIRot.y,nb.y,nb.x*uIRot.y+nb.z*uIRot.x);
 float d=max(dot(nw,SUN),0.)*k.z;vec3 c=al*(SUNC*.62*d+vec3(.42,.58,.85)*AMB*k.w*(.6+.4*nb.y)+vec3(.12,.12,.08)*(1.-nb.y)*k.w);
 c=mix(vec3(.9),c,smoothstep(-1.,2.5,vP.y+2.*b.r));
 vec3 v=vP-uCam;float D=length(v);v/=D;c=fog(c,v,D*1.0);c=mix(c,fogc(v),.35*exp(-vP.y/60.));o=vec4(c,1.);}`;
// ---------- water ----------
SH.waterV=COMMON+WAVE_GLSL+`layout(location=0)in vec2 a;uniform mat4 uVP;uniform float uX0;
out vec3 vP,vN,vT,vB;out vec4 vI;out vec4 vK;
vec3 full(float x,float u,out vec4 I){vec3 p=waveBase(x,u,I);
#ifndef SHADOW
 float bw=boilW(u,I.x);vec2 w=vec2(x,I.z+FLOW*uT);float s=smoothstep(1.5,5.,distance(p,uSurf));
 float fc=smoothstep(8.,13.,u)*(1.-smoothstep(15.5,17.5,u));
 float n=textureLod(uNoise,w/41.,1.).r*.55+textureLod(uNoise,w/13.+uT*.01,1.).a*.16*(1.-.7*fc);
 p.y+=n*mix(.75,.22,fc)*s*(1.-smoothstep(200.,1500.,abs(p.z)))*step(-3.,u);
 if(bw>0.){vec2 q=vec2(x,I.z+uT*2.2);float b=textureLod(uNoise,q/27.+vec2(0.,uT*.03),1.5).b*.65+textureLod(uNoise,q/10.-vec2(uT*.05,0.),2.5).b*.35;float b2=textureLod(uNoise,q/6.+uT*.07,3.).g;
  float inner=smoothstep(9.3,10.2,u)*(1.-smoothstep(12.8,14.6,u))*(1.-smoothstep(.95,1.,I.x));float h=(b-.35)*2.9+(b2-.4)*.35;
  p+=vec3(0.,.8,.6)*bw*mix(h,-.35,inner);}
#endif
 float tip=exp(-(u-9.)*(u-9.)/.5)*smoothstep(.42,.62,I.x)*(1.-smoothstep(.9,1.,I.x));
 if(tip>.01){vec2 q=vec2(x,uT*.8);p+=vec3(.0,-1.,.35)*tip*(textureLod(uNoise,vec2(x/37.,uT*.04),2.).b-.35)*1.6;}
 return p;}
void main(){gXp=uXp;float x=uX0+a.x,u=a.y;vec4 I,J;vec3 p=full(x,u,I);vP=p;vI=vec4(u,I);
#ifndef SHADOW
 float ex=max(.12,abs(a.x)*.012),eu=(u<0.||u>19.)?.0006:.035;
 vec3 T=full(x+ex,u,J)-p,B=full(x,u+eu,J)-p;vT=normalize(T);vB=normalize(B);vN=normalize(cross(B,T));vK=vec4(dOf(x),length(B)/eu,0.,0.);
#endif
 gl_Position=uVP*vec4(p,1.);}`;
SH.propV=COMMON+`layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec3 c;uniform mat4 uVP,uM;centroid out vec3 vP,vN,vC;void main(){vec4 p=uM*vec4(a,1.);vP=p.xyz;vN=mat3(uM)*b;vC=c;gl_Position=uVP*p;}`;
SH.propF=COMMON+SKYU+`uniform vec3 uCam;centroid in vec3 vP,vN,vC;out vec4 o;void main(){vec3 V=vP-uCam;float D=length(V);V/=D;vec3 n=normalize(vN);if(dot(n,V)>0.)n=-n;vec3 R=reflect(V,n);R.y=abs(R.y);float F=.03+.35*pow(1.-clamp(dot(-V,n),0.,1.),5.);
 vec3 c=max(vC,vec3(0.))*(SUNC*.32*max(dot(n,SUN),0.)+vec3(.40,.50,.62)*AMB*(.62+.38*n.y)+vec3(.02,.12,.12)*DEEP*(1.-n.y))+skyT(R,5.).rgb*F*.5+SUNC*pow(max(dot(R,SUN),0.),60.)*.10;o=vec4(fog(c,V,D),1.);}`;
SH.depthF=`out vec4 o;void main(){o=vec4(1.);}`;
const SHADOWU=`uniform sampler2DShadow uSh;uniform mat4 uSVP;
float shadow(vec3 p,float b,float r){vec4 q=uSVP*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998))))return 1.;float a=0.;float an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;
 for(int i=0;i<10;i++){float t=an+float(i)*2.4,rr=sqrt((float(i)+.5)/10.)*r/2048.;a+=texture(uSh,vec3(s.xy+rr*vec2(cos(t),sin(t)),s.z-b));}a/=10.;vec2 e=smoothstep(.42,.5,abs(s.xy-.5));return mix(a,1.,max(e.x,e.y));}`;
// close-up shadow map that follows the surfer (2.6 mm per texel): body and board only
const CHARSH=`uniform sampler2DShadow uShC;uniform mat4 uCVP;
float charSh(vec3 p,vec3 n){float nl=clamp(dot(n,SUN),0.,1.);p+=n*(.006+.010*(1.-nl))+SUN*.003;vec3 s=(uCVP*vec4(p,1.)).xyz*.5+.5;if(any(lessThan(s,vec3(.01)))||any(greaterThan(s,vec3(.99))))return 1.;float a=0.,an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;
 for(int i=0;i<12;i++){float t=an+float(i)*2.4,r=sqrt((float(i)+.5)/12.)*3.2/1024.;a+=texture(uShC,vec3(s.xy+r*vec2(cos(t),sin(t)),s.z-.0006));}return a/12.;}`;
SH.waterF=COMMON+SKYU+WAVE_GLSL+SHADOWU+`uniform sampler2D uFoam,uWN,uTrail;uniform vec3 uCam;uniform vec4 uTrR;
in vec3 vP,vN,vT,vB;in vec4 vI,vK;out vec4 o;
void main(){gXp=uXp;float u=vI.x,ph=vI.y,H=vI.z,arc=vI.w;vec4 I;vec3 bp=waveBase(vP.x,u,I);float th=I.w;float d=vK.x;
 vec3 V=vP-uCam;float D=length(V);V/=D;vec3 N=normalize(vN),T=normalize(vT),B=normalize(vB);
 vec2 wc=vec2(vP.x,arc+FLOW*uT);
 float face=smoothstep(8.5,12.5,u)*(1.-smoothstep(15.3,17.5,u));
 // detail slopes
 vec4 s1=texture(uWN,wc/7.3+uT*vec2(.02,.012)),s2=texture(uWN,wc.yx/vec2(23.,-19.)+uT*vec2(-.006,.01)),s3=texture(uWN,vec2(wc.x+.3*wc.y,wc.y-.3*wc.x)/2.3+uT*vec2(.05,-.03)),s4=texture(uWN,wc/97.);
 float calm=mix(1.,.5,face);
 float fd=exp(-D/260.);
 vec2 sl=(s1.xy*.20+s2.yx*.17+s3.xy*.12*exp(-D/45.))*calm+s4.xy*.10;
 // flow ribs up the face
 float rb=texture(uNoise,vec2(wc.x/5.5,wc.y/70.)).r+.5*texture(uNoise,vec2(wc.x/1.9,wc.y/34.)).a;sl.x+=rb*.16*face*fd;
 sl*=mix(.55,1.,fd);
 // trail
 vec2 tu=vec2((vP.x-uTrR.x)/uTrR.y,(u-uTrR.z)/uTrR.w);vec4 tr=vec4(0.);if(all(greaterThan(tu,vec2(.0)))&&all(lessThan(tu,vec2(1.)))){tr=texture(uTrail,tu);vec2 e=vec2(1./1024.,1./512.);
  sl+=.45*vec2(texture(uTrail,tu+vec2(e.x,0.)).g-texture(uTrail,tu-vec2(e.x,0.)).g,texture(uTrail,tu+vec2(0.,e.y)).g-texture(uTrail,tu-vec2(0.,e.y)).g);}
 vec3 n=normalize(N-T*sl.x-B*sl.y);if(dot(n,V)>-.02)n=normalize(n-V*(dot(n,V)+.04));
 // foam amount
 float bw=boilW(u,ph);float n0=texture(uNoise,wc/61.).r,n1=texture(uNoise,wc/19.).a;
 float tip=exp(-(u-8.8)*(u-8.8)/1.1)*smoothstep(.40,.60,ph);
 float back=(1.-smoothstep(4.,8.,u))*smoothstep(.55,.95,ph)*exp(-max(bp.z<0.?-(bp.z-zoOf(d)):0.,0.)/60.);
 float land=smoothstep(15.3,16.2,u)*(1.-smoothstep(16.6,18.6,u))*smoothstep(.70,.84,ph);
 float under=smoothstep(9.,10.,u)*(1.-smoothstep(11.5,13.5,u))*smoothstep(.45,.6,ph);
 float fo=.25+.26*n0+.16*n1+face*(.02+.20*smoothstep(.22,.55,ph));
 fo+=tip*.7+back*.45+bw*1.4+land*(.42+.5*n0)+under*.04;fo*=mix(1.,.75,step(19.,u));
 fo+=tr.r*.16;
 vec4 fA=texture(uFoam,wc/11.),fS=texture(uFoam,vec2(wc.x/8.+.04*n1,wc.y/27.));fA=mix(fA,fS,face*.75);vec4 fB=texture(uFoam,wc.yx/4.3+.37);vec2 bq=vec2(vP.x,arc+2.2*uT);vec4 fC=texture(uFoam,bq/6.5),fD=texture(uFoam,bq.yx/17.);
 float nr=exp(-D/14.);float lace=mix(fA.r*.58+fB.a*.42+(texture(uFoam,wc/1.7).a-.42)*.40*nr,fC.b*.5+fD.b*.5+.25*fC.r,bw);
 float foam=smoothstep(1.-fo,1.-fo+.34,lace);foam*=mix(.75+.35*fB.g,1.,bw);foam=clamp(foam,0.,1.);
 if(tr.r>.01){float tl=texture(uFoam,vec2(wc.x/2.9,wc.y/4.1)).r*.55+texture(uFoam,wc.yx/1.35+.2).a*.45,w=min(tr.r,1.);foam=max(foam,smoothstep(.98-w*.80,1.36-w*.80,tl+.12)*(.55+.45*w));}
 float far=smoothstep(150.,900.,D);foam=mix(foam,clamp(fo-.33,0.,1.)*.5,far);
 // lip edge ragged cut-out
 float al=1.;if(ph>.5&&ph<.93){float cut=(1.-smoothstep(.0,.75,abs(u-9.)))*smoothstep(.5,.6,ph)*(1.-smoothstep(.74,.82,ph));al=smoothstep(cut-.22,cut-.05,fC.b*.55+fC.r*.45+.15);}
 // lighting
 float sh=shadow(vP+N*.10,.0009,3.);float shs=shadow(vP+SUN*.6,.002,22.);
 float ndl=dot(n,SUN),mu=dot(V,SUN);
 vec3 R=reflect(V,n);float dn0=1.-smoothstep(-.16,.10,R.y);R.y=abs(R.y)+.002;float rough=mix(.09,.26,smoothstep(20.,900.,D));
 vec3 sky=skyT(normalize(R),3.2+rough*7.).rgb;
 // wave (and ceiling) blocks the sky reflection
 float zr=bp.z-zoOf(d);float occ=0.;
 if(zr>-.4*H){float el=(H*mix(1.,.6,smoothstep(.8,1.,ph))-bp.y)/max(zr+.45*H,.3*H);float ez=R.y/max(-R.z,.001);occ=(R.z<0.)?1.-smoothstep(el*.45,el*1.5+.18,ez):0.;occ*=smoothstep(8.6,11.,u)*smoothstep(.0,.35,-R.z)*(1.-.7*smoothstep(60.,170.,d));
  float tube=smoothstep(.52,.68,ph)*(1.-smoothstep(.86,.98,ph))*smoothstep(9.3,10.5,u)*(1.-smoothstep(15.4,16.6,u));occ=max(occ,tube*.9);}
 float thE=mix(2.8,th,smoothstep(-.05,.45,-dot(N,SUN)));vec3 trans=exp(-thE*${v3(SC.abs)}*.95);
 float fw=.30+2.6*hg(mu,.55);
 float slabTop=smoothstep(.15,.9,bp.y/H);
 vec3 scat=${v3(SC.scat)};float NS=-dot(N,SUN);float thru=smoothstep(-.55,.55,NS);
 vec3 body=scat*trans*SUNC*(.022+.26*fw*face*thru+.12*under)*mix(.35,1.,shs)*(1.+.45*rb*face);
 body+=vec3(.003,.036,.058)*DEEP*(1.+.8*max(N.y,0.))+vec3(.003,.040,.046)*DEEP*slabTop*face;
 vec3 wref=vec3(.005,.045,.060)*DEEP+scat*SUNC*.035*smoothstep(0.,1.,R.y*1.5);
 vec3 refl=mix(sky,wref,occ);refl=mix(refl,vec3(.018,.105,.150)*DEEP+sky*.10,dn0*.85*(1.-smoothstep(120.,700.,D)));
 float F=.02+.98*pow(1.-clamp(dot(-V,n),0.,1.),5.);F=mix(F,F*.72,smoothstep(100.,1500.,D));
 vec3 h=normalize(SUN-V);float nh=max(dot(n,h),0.),a2=rough*rough;a2*=a2;a2=max(a2,.00004);float dn=nh*nh*(a2-1.)+1.;float spec=a2/(PI*dn*dn)*.25*(.02+.98*pow(1.-clamp(dot(h,-V),0.,1.),5.))*max(ndl,0.)/max(max(dot(n,-V),.05)*max(ndl,.05),.05);
 float gl2=pow(max(dot(normalize(R),SUN),0.),mix(2600.,220.,smoothstep(5.,500.,D)))*6.;
 vec3 c=body*(1.-F)+refl*F+SUNC*min(spec*.9+gl2*F*3.,7.)*sh*(1.-occ);
 // foam shading
 vec2 e=vec2(.012,0.);float hb=(fC.b+fC.r*.5),hx=texture(uFoam,bq/6.5+e.xy).b+texture(uFoam,bq/6.5+e.xy).r*.5-hb,hy=texture(uFoam,bq/6.5+e.yx).b+texture(uFoam,bq/6.5+e.yx).r*.5-hb;
 vec3 fn=normalize(N-T*hx*mix(.5,2.4,bw)-B*hy*mix(.5,2.4,bw));float fl=clamp((dot(fn,SUN)+.35)/1.35,0.,1.);
 float cav=mix(1.,smoothstep(.2,.75,hb*.75+.1),bw*.75);
 vec3 fc=vec3(.88,.91,.92)*(SUNC*.25*fl*mix(.10,1.,sh)+vec3(.34,.49,.61)*AMB*(.74+.26*fn.y)*mix(1.,.55,under)+SUNC*.10*exp(-th*.9)*hg(mu,.4)*8.*shs*(tip+bw*.3))*cav;
 float tubeD=smoothstep(.55,.70,ph)*(1.-smoothstep(.78,.86,ph))*smoothstep(9.6,11.,u)*(1.-smoothstep(15.2,16.6,u));fc*=mix(vec3(1.),vec3(.34,.62,.62),tubeD);fc+=vec3(.10,.15,.18)*AMB*bw*smoothstep(9.2,10.,u)*(1.-smoothstep(13.5,15.,u));
 {float uk=max(under,tubeD*smoothstep(13.6,11.6,u))*.88;fc=mix(fc,body*1.30+vec3(.012,.085,.092)*DEEP,uk);} // foam seen from below glows with the light coming through the water
 c=mix(c,fc,foam);
 c=fog(c,V,D);
 o=vec4(min(c,vec3(14.)),al);}`;
// trail map
SH.trV=`layout(location=0)in vec4 a;uniform vec4 uTrR;out vec2 v;void main(){v=a.zw;gl_Position=vec4((a.x-uTrR.x)/uTrR.y*2.-1.,(a.y-uTrR.z)/uTrR.w*2.-1.,0.,1.);}`;
SH.trF=`in vec2 v;out vec4 o;void main(){float x=abs(v.x);float e=1.-smoothstep(.45,1.,x);o=vec4(v.y*e*(.50+.75*smoothstep(.10,.55,x)),v.y*e*.55,0.,1.);}`;
// ---------- board mesh ----------
SH.boardV=`layout(location=0)in vec3 a;layout(location=1)in vec3 n;uniform mat4 uVP,uM;out vec3 vP,vN,vL;void main(){vec4 p=uM*vec4(a,1.);vP=p.xyz;vL=a;vN=mat3(uM)*n;gl_Position=uVP*p;}`;
SH.boardF=COMMON+SKYU+SHADOWU+CHARSH+`uniform vec3 uCam;in vec3 vP,vN,vL;out vec4 o;void main(){vec3 V=normalize(vP-uCam),n=normalize(vN);if(dot(n,V)>0.)n=-n;
 vec3 al=vec3(.88,.86,.80);float x=vL.x,z=vL.z;float top=step(0.,vN.y);
 float st=smoothstep(.012,.008,abs(z));al=mix(al,vec3(.32,.17,.07),st);
 float b1=x-.35-abs(z)*1.3;if(b1>0.)al=vec3(.93,.30,.05);if(b1>.12&&b1<.2)al=vec3(.9);if(b1>.26)al=vec3(.03,.22,.34);
 float b2=-x-.62-abs(z)*.6;if(b2>0.)al=vec3(.10,.11,.12)*(.8+.4*step(.5,fract(x*28.)));if(b2>-.06&&b2<0.)al=vec3(.93,.30,.05);
 float sh=shadow(vP+SUN*.35,.0006,2.)*charSh(vP,n);float d=max(dot(n,SUN),0.);vec3 R=reflect(V,n);R.y=abs(R.y);float F=.04+.42*pow(1.-clamp(dot(-V,n),0.,1.),5.);
 vec3 c=al*(SUNC*.32*d*sh+vec3(.36,.48,.62)*AMB*(.6+.4*n.y)+vec3(.02,.12,.12)*DEEP*(1.-n.y))+skyT(R,4.).rgb*F*.8+SUNC*pow(max(dot(R,SUN),0.),220.)*sh*.16;o=vec4(c,1.);}`;
// ---------- surfer: skinned mesh (MakeHuman CC0 body, see body.js) ----------
SH.bodyV=COMMON+`layout(location=0)in vec3 a;layout(location=1)in float am;layout(location=2)in vec4 an;layout(location=3)in vec2 au;layout(location=4)in uvec4 ab;layout(location=5)in vec4 aw;layout(location=6)in vec2 ax;
uniform sampler2D uBones;uniform mat4 uVP;uniform vec3 uBO,uBLo,uBSz;uniform vec4 uCap[20],uCap0[20];
out vec3 vP,vN,vB,vBN;out vec2 vU;out vec4 vK;flat out int vM;
float occ(vec3 p,vec3 n,vec4 a,vec4 b){vec3 pa=p-a.xyz,ba=b.xyz-a.xyz;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.);vec3 d=ba*h-pa;float l=length(d);float r=a.w;return clamp(.35+.65*dot(n,d/max(l,1e-4)),0.,1.)*r*r/max(l*l,r*r*.8);}
void main(){vec3 b=uBLo+a*uBSz;vB=b;vBN=an.xyz;vM=int(am+.5);vU=au;float s=an.w*.06;
 if(vM==0)b+=normalize(an.xyz)*.0028*smoothstep(-.0004,.0012,s);
 mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=int(ab[i]);m+=aw[i]*mat3x4(texelFetch(uBones,ivec2(0,k),0),texelFetch(uBones,ivec2(1,k),0),texelFetch(uBones,ivec2(2,k),0));}
 vec3 p=vec4(b,1.)*m;vec3 n=normalize(vec4(an.xyz,0.)*m);vP=p+uBO;vN=n;
#ifndef SHADOW
 int pt=int(texelFetch(uBones,ivec2(3,int(ab[0])),0).x+.5);float o=0.;vec3 n0=normalize(an.xyz);
 for(int i=0;i<10;i++)if(i!=pt)o+=max(occ(p,n,uCap[i*2],uCap[i*2+1])-occ(b,n0,uCap0[i*2],uCap0[i*2+1]),0.);
 vK=vec4(ax.x*(1.-.80*(1.-exp(-1.5*o))),ax.y,s,0.);
#endif
 gl_Position=uVP*vec4(vP,1.);}`;
SH.bodyF=COMMON+SKYU+SHADOWU+CHARSH+`uniform sampler2D uNoise,uSkin;uniform vec3 uCam,uBC,uB4,uHR,uEye;uniform vec2 uHCo,uGz;uniform float uT,uEyeR;in vec3 vP,vN,vB,vBN;in vec2 vU;in vec4 vK;flat in int vM;out vec4 o;
float nz(vec2 u){return texture(uNoise,u).r;}
float tri(vec3 c,vec3 w){return nz(c.yz)*w.x+nz(c.zx+.37)*w.y+nz(c.xy+.71)*w.z;}
vec3 bump(vec3 n,float h,float k){vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(max(abs(d),1e-9)*n-g*k);}
void main(){vec3 rd=normalize(vP-uCam),n=normalize(vN);if(dot(n,rd)>.25)n=-n;float D=distance(vP,uCam);
 vec3 c=vec3(-(vB.x-uBC.x),vB.y-uBC.y,vB.z-uBC.z),q=vec3(-vB.x,vB.y-uB4.y,vB.z-uB4.z);vec3 wn=pow(abs(normalize(vBN)),vec3(3.));wn/=wn.x+wn.y+wn.z;
 vec3 al;float gl=.3,ro=40.,sss=1.,s=vK.z,tor=smoothstep(.45,.55,vK.y),aa=max(fwidth(s),1e-5),su=vM==0?smoothstep(-aa,aa,s):0.;float near=exp(-D/9.);
 vec3 skin=texture(uSkin,vU).rgb;skin*=vec3(.60,.50,.49);
 {float m1=tri(vB*2.3,wn),m2=tri(vB*11.,wn);skin*=.95+.14*m1+.08*m2;}
 al=skin;
 if(vM==0&&su<1.){vec3 d=(q-vec3(0.,uHCo))/uHR;float dl=length(d);d/=dl;float a=abs(d.x);
  float in1=(d.z>.62-.15*a*a)?d.y-.53-.10*a:(d.z>.25?d.y-.53-.10*a+(.62-d.z)*1.05:(d.z>-.12?d.y-.02:d.y+.52));float ear=smoothstep(1.06,1.12,dl);
  float hr=smoothstep(-.10,.10,in1+.16*(nz(d.xz*9.7+d.y*3.)-.5)+.05*(nz(vec2(atan(d.x,d.z)*7.,d.y*.8))-.5))*(1.-ear)*step(-.13,q.y);
  float bx=abs(q.x),lum=dot(skin,vec3(.33));
  float bd=smoothstep(-.030,-.055,q.y)*smoothstep(-.02,.03,q.z)*step(-.14,q.y)*(1.-smoothstep(.024,.016,length(vec2(q.x,(q.y+.052)*1.9))));al=mix(al,al*vec3(.62,.63,.68),bd*(.40+.35*nz(q.xy*31.)));
  float bw=.0044*smoothstep(.008,.015,bx)*(1.-smoothstep(.028,.058,bx));float br=1.-smoothstep(-.0014,.0018,abs(q.y-.0252-.14*bx+2.4*pow(max(bx-.034,0.),1.4))-bw+.0030*nz(vec2(bx*26.-q.y*17.,q.y*3.)));br*=.62+.55*nz(vec2(bx*34.-q.y*26.,q.y*2.5+.3));
  {vec3 le=vec3(bx-abs(uEye.x),vB.y-uEye.y,vB.z-uEye.z)/uEyeR;float er=length(le);al*=1.-.80*smoothstep(1.13,1.05,er)*smoothstep(-.10,.12,le.y)-.35*smoothstep(1.11,1.04,er)*smoothstep(.10,-.10,le.y);} // 睫毛根部
  al=mix(al,vec3(.040,.023,.012),min(br,1.)*.86*step(.008,bx)*step(bx,.056)*step(.04,q.z));
  al=mix(al,vec3(.045,.026,.013),hr*.94);if(hr>.5){gl=.1;sss=0.;}
  float h=tri(vB*19.,wn)*.00022+dot(texture(uSkin,vU).rgb,vec3(.33))*.0009;n=bump(n,h,near);}
 if(su>0.){vec3 sc=vec3(.021,.028,.039);
  float ed0=abs(c.y+.085-.16*abs(c.x)),w=max(fwidth(ed0),1e-5),band=1.-smoothstep(.050-w,.050+w,ed0),ed=1.-smoothstep(.0045-w,.0045+w,abs(ed0-.056));sc=mix(sc,vec3(.70,.115,.018),band*tor);sc=mix(sc,vec3(.72),ed*tor);
  float pd=abs(c.x)-.112-.10*max(-c.y-.1,0.),pan=smoothstep(.0,.002,pd)*step(c.y,-.145)*smoothstep(-.40,-.37,c.y)*tor;sc=mix(sc,vec3(.018,.075,.095),pan);
  float seam=1.-smoothstep(.0012,.0028+w*.5,min(abs(pd),c.z<0.?abs(c.x):1.));sc=mix(sc,sc*.35+.006,seam*tor);sc*=.86+.28*nz(c.xy*41.+c.z*23.);
  sc=mix(sc,sc*.45,1.-smoothstep(.0,.0035,s));
  // folds: waist, armpit, groin and the bends of the limbs
  float wy=vB.y-uBC.y+.27,gy=vB.y-uBC.y+.45,am=.40*exp(-wy*wy/.006)+.45*exp(-gy*gy/.006)+.26*(1.-tor)+.12;float hh=am*(tri(vec3(c.x*1.6,c.y*4.2+c.x*1.1,c.z*1.6),wn)*.0075+sin(c.y*150.+7.*nz(vec2(c.x*2.2,c.y*.7)))*exp(-wy*wy/.004)*.0007*tor)+tri(vB*47.,wn)*.00018;
  vec3 n2=bump(n,hh,1.);n=normalize(mix(n,n2,su));al=mix(al,sc,su);gl=mix(gl,.42,su);ro=mix(ro,15.,su);sss*=1.-su;}
 if(vM==1){vec3 E=vec3(sign(vB.x)*uEye.x,uEye.yz)*vec3(-1.,1.,1.);E.x=sign(vB.x)*abs(uEye.x);vec3 e=(vB-E)/uEyeR;float g=length(e.xy-uGz)*.86;
  al=mix(vec3(.050,.028,.013),vec3(.38,.345,.32),smoothstep(.36,.42,g));al=mix(al,al*1.9,smoothstep(.16,.32,g)*(1.-smoothstep(.32,.38,g)));al=mix(vec3(.004),al,smoothstep(.14,.18,g));al*=mix(.35,1.,smoothstep(.62,.25,e.y));gl=mix(.45,.12,smoothstep(.36,.42,g));ro=300.;sss=0.;}
 if(vM==3){al=vec3(.55,.50,.42);gl=.3;ro=90.;sss=0.;}
 if(vM==2){al=vec3(.02,.024,.028);gl=.35;ro=15.;sss=0.;}
 float ao=clamp(vK.x*1.08,0.,1.);if(vM==3)ao=.85;float cs=charSh(vP,vN),sh=shadow(vP+SUN*.35,.0006,2.)*cs;
 float nl=dot(n,SUN);vec3 dif=SUNC*.34*mix(vec3(max(nl,0.)),vec3(max((nl+.20)/1.20,0.),max((nl+.13)/1.13,0.),max((nl+.10)/1.1,0.)),sss*.8)*sh;
 vec3 amb=vec3(.42,.52,.62)*AMB*(.80+.32*n.y)*1.15+vec3(.05,.21,.22)*DEEP*(.5-.5*n.y);
 float fre=1.-clamp(dot(-rd,n),0.,1.);vec3 col=al*(dif+amb*ao*mix(vec3(1.),vec3(1.10,.98,.94),sss));vec3 R=reflect(rd,n),Rs=R;Rs.y=abs(R.y);float F=.035+.50*pow(fre,4.5);
 col+=mix(vec3(.02,.10,.13)*DEEP,skyT(Rs,6.).rgb,smoothstep(-.2,.3,R.y))*F*gl*ao*(sss>.5?.55:.65);
 vec3 h=normalize(SUN-rd);float nh=max(dot(n,h),0.);col+=SUNC*pow(nh,ro)*(ro+8.)/25.*.032*gl*sh*max(nl,0.)*3.;
 float wet=nz(vB.xy*23.+vB.z*17.);col+=SUNC*pow(nh,120.)*(sss>.5?.30:.16)*gl*sh*smoothstep(.35,.65,wet);
 float tr=pow(fre,3.)*max(dot(rd,SUN),0.);col+=SUNC*tr*(sss>.5?vec3(.05,.028,.020):vec3(.02))*sh;
 o=vec4(col,1.);}`;
// ---------- hair strands: camera-facing ribbons interpolated from simulated guides ----------
SH.hairV=COMMON+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform sampler2D uG;uniform mat4 uVP;uniform vec3 uCam,uHC,uHO,uHS,uHU,uHF,uHR;uniform float uPx;
out vec3 vP,vTan,vN;out vec4 vS;
vec3 gd(int g,float t){float f=clamp(t,0.,1.)*7.;int i=min(int(f),6);f-=float(i);vec3 p0=texelFetch(uG,ivec2(max(i-1,0),g),0).xyz,p1=texelFetch(uG,ivec2(i,g),0).xyz,p2=texelFetch(uG,ivec2(i+1,g),0).xyz,p3=texelFetch(uG,ivec2(min(i+2,7),g),0).xyz;
 return .5*((2.*p1)+(-p0+p2)*f+(2.*p0-5.*p1+4.*p2-p3)*f*f+(-p0+3.*p1-3.*p2+p3)*f*f*f);}
vec3 st(float t){ivec3 g=ivec3(a.xyz);vec3 w=b.xyz;vec3 p=gd(g.x,t)*w.x+gd(g.y,t)*w.y+gd(g.z,t)*w.z;
 // offset from the guide blend: own root, tightening into wet locks towards the tip
 vec3 of=uHS*c.x*uHR.x+uHU*c.y*uHR.y+uHF*c.z*uHR.z-(gd(g.x,0.)*w.x+gd(g.y,0.)*w.y+gd(g.z,0.)*w.z);float cl=mix(1.,.30+.5*b.w,smoothstep(.1,.95,t));p+=of*cl;
 float r=a.w*6.283;float am=.0042*t*(.4+b.w);p+=am*vec3(sin(t*9.+r),sin(t*7.+r*3.1),cos(t*8.+r*1.7));return p;}
void main(){int seg=gl_VertexID>>1;float t=float(seg)/15.*mix(.42,1.,sqrt(c.w));vec3 p=st(t),q=st(t+.02);vec3 T=normalize(q-p);p+=uHO;vec3 v=normalize(p-uCam);vec3 sd=normalize(cross(T,v));
 float D=distance(p,uCam);float w0=.00064*(1.15-.70*t),wp=uPx*D*.34*(1.1-.35*t);float w=max(w0,wp),cv=.00064*1.25/max(.00064,uPx*distance(uHC,uCam)*.33); // one value per strand, so a strand is kept or dropped as a whole
 vS=vec4(t,a.w,1.,b.w); // far away: fewer, solid strands instead of many transparent ones
 if(fract(a.w*57.31+c.w*13.7)>cv){gl_Position=vec4(0.,0.,-9.,1.);return;}float e=float(gl_VertexID&1)*2.-1.;w*=.35+.65*smoothstep(0.,.10,t);p+=sd*w*e;vP=p;vTan=T;vN=normalize(p-uHC);gl_Position=uVP*vec4(p,1.);}`;
SH.ropeV=`layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 uVP;uniform vec3 uCam;uniform float uPx;out vec3 vP,vS,vN;out float vE,vA;void main(){vec3 p=a.xyz,v=normalize(p-uCam),T=normalize(b.xyz+1e-5),s=normalize(cross(T,v));float r=.0052+.004*(smoothstep(.05,.03,b.w)+smoothstep(.95,.97,b.w)),m=uPx*distance(p,uCam)*.62,w=max(r,m);vA=1.;vP=p+s*a.w*w;vS=s;vN=-v;vE=a.w;gl_Position=uVP*vec4(vP,1.);}`;
SH.ropeF=COMMON+SKYU+SHADOWU+`uniform vec3 uCam;in vec3 vP,vS,vN;in float vE,vA;out vec4 o;void main(){vec3 n=normalize(vS*vE+vN*sqrt(max(1.-vE*vE,.02))),V=normalize(vP-uCam);float sh=shadow(vP+SUN*.02,.0006,2.);vec3 al=vec3(.035,.050,.060);vec3 c=al*(SUNC*.32*max(dot(n,SUN),0.)*sh+vec3(.42,.52,.62)*AMB*(.7+.3*n.y));c+=SUNC*sh*pow(max(dot(reflect(V,n),SUN),0.),40.)*.05+skyT(reflect(V,n),5.).rgb*(.04+.4*pow(1.-clamp(dot(-V,n),0.,1.),4.))*.5;o=vec4(c,vA);}`;
SH.hairF=COMMON+SKYU+SHADOWU+`uniform vec3 uCam,uHC;in vec3 vP,vTan,vN;in vec4 vS;out vec4 o;void main(){vec3 T=normalize(vTan),V=normalize(vP-uCam),n=normalize(vN);
 vec3 al=mix(vec3(.060,.033,.016),vec3(.185,.103,.046),smoothstep(.1,1.,vS.x)*(.60+.65*fract(vS.y*17.3)));
 float sh=shadow(vP+SUN*.25,.0006,2.);float tl=dot(T,SUN),sl=sqrt(max(1.-tl*tl,0.));float wrap=clamp(dot(n,SUN)*.65+.45,0.,1.);float oc=mix(.35,1.,smoothstep(.0,.55,vS.x))*mix(.7,1.,vS.w);
 float tv=dot(T,-V),sv=sqrt(max(1.-tv*tv,0.));float ca=sl*sv-tl*tv; // cos between light cone and view
 float s1=pow(max(sl*sv-(tl-.08)*tv,0.),42.),s2=pow(max(sl*sv-(tl+.12)*tv,0.),22.);
 vec3 c=al*(SUNC*.30*sl*wrap*sh+vec3(.42,.52,.62)*AMB*(.75+.35*n.y)*oc);c+=SUNC*sh*wrap*(s1*(al*.5+.004)*.26+s2*.15*al)*oc;float bk=pow(max(dot(V,SUN),0.),4.);c+=SUNC*al*bk*.15*sh*oc;
 float lm=max(c.r,max(c.g,c.b));c*=1./(1.+max(lm-.9,0.)*.75);o=vec4(c,1.);}`;
// ---------- particles ----------
const PARTOUT=`out vec2 vQ;out vec4 vC;out vec3 vW;out vec4 vR;
uniform mat4 uVP;uniform vec3 uCam,uCR,uCU;
void emit(vec3 p,vec3 vel,float size,float alpha,float kind,float rn,float age){
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=q;vec2 sv=vec2(dot(vel,uCR),dot(vel,uCU));float sl=length(sv);vec2 ax=sl>.01?sv/sl:vec2(1.,0.);
 float an=rn*6.283;vec2 r=vec2(cos(an),sin(an));float st=kind>.5?.8+min(sl*.16,2.4):1.;if(kind<.5)ax=r;vec2 o=ax*q.x*st+vec2(-ax.y,ax.x)*q.y*(kind>.5?.72:1.);
 float D=distance(p,uCam);alpha*=smoothstep(size*.35+.2,size*1.3+1.2,D);
 vec3 w=p+(uCR*o.x+uCU*o.y)*size;vW=w;vC=vec4(alpha,kind,D,size);vR=vec4(rn,fract(rn*7.7),age,fract(rn*31.7));gl_Position=alpha<.003?vec4(0.,0.,-9.,1.):uVP*vec4(w,1.);}
`;
SH.sprayV=COMMON+WAVE_GLSL+PARTOUT+`uniform float uVp;uniform float uN;
void main(){uint id=uint(gl_InstanceID);vec4 r=hash4(id),r2=hash4(id+500000U);float f=float(gl_InstanceID)/uN;
 float life,kind=0.;int ty;if(f<.30){ty=0;life=1.3+1.7*r.x;}else if(f<.62){ty=1;life=1.0+1.3*r.x;}else if(f<.80){ty=2;life=1.8+1.8*r.x;}else if(f<.92){ty=3;life=.9+.8*r.x;kind=1.;}else{ty=4;life=.7+.8*r.x;kind=1.;}
 float cyc=uT/life+r.y*17.;float n=floor(cyc),age=(cyc-n)*life;uint s2=id*7U+uint(n)*131U;vec4 q=hash4(s2),q2=hash4(s2+7777777U);
 float xp=uXp-uVp*age;float d0,al,sz;vec3 v;float u=9.;
 if(ty==0)d0=mix(24.,-34.,pow(q.x,.8));else if(ty==1)d0=-22.-55.*q.x*q.x;else if(ty==2)d0=-30.-150.*q.x;else if(ty==3)d0=mix(6.,-40.,q.x);else d0=-22.-50.*q.x;
 float x=xp+d0;gXp=xp;float d=dOf(x);x-=(d-d0);d=dOf(x);float p=phOf(d);vec4 I,I2;
 if(ty==0||ty==3)u=mix(6.8,9.2,q.y);else if(ty==1||ty==4)u=mix(7.5,9.4,q.y);else u=mix(5.5,9.5,q.y);
 vec3 P=waveBase(x,u,I);gXp=xp+uVp*.1;vec3 P2=waveBase(x,u,I2);gXp=xp;vec3 lv=(P2-P)/.1;
 float gust=.55+.9*textureLod(uNoise,vec2(x/47.,uT*.012),0.).b;
 vec3 e=(q2.xyz-.5);float burst=smoothstep(.35,.8,textureLod(uNoise,vec2(x/23.,uT*.05),0.).b);
 if(ty==0){v=lv*.35+vec3(e.x*2.,1.4+2.6*q2.w,-3.8-5.*q2.y*gust);sz=mix(.22,1.7+1.4*r.z,sqrt(age/life));al=.085*gust*smoothstep(.12,.42,p)*(1.-smoothstep(.93,1.,p));}
 else if(ty==1){v=vec3(e.x*6.,3.5+9.5*q2.w*q2.w*(.4+burst),1.5+7.*q2.y);P.y=max(P.y*.6,.3)+q2.x*.8;sz=mix(.4,2.1+1.6*r.z,sqrt(age/life));al=.30*(1.-smoothstep(-28.,-20.,d0))*exp(-(-d0-22.)/45.);}
 else if(ty==2){v=vec3(e.x*3.,1.2+3.2*q2.w*burst,.5+3.*q2.y);sz=mix(.7,3.2+2.*r.z,sqrt(age/life));al=.09*exp(-(-d0-30.)/90.);P.y+=.3;}
 else if(ty==3){v=lv*.8+vec3(e.x*2.5,1.+5.*q2.w*q2.w,-2.+e.z*5.);sz=.35+.8*r.z*r.z;al=.75*smoothstep(.3,.45,p);}
 else{v=vec3(e.x*8.,4.5+9.5*q2.w,2.+9.*q2.y);P.y=max(P.y*.6,.2);sz=.45+1.1*r.z*r.z;al=.8;}
 float k=kind>.5?.35:1.15;float ex=(1.-exp(-k*age))/k;vec3 pos=P+v*ex+vec3(0.,-1.,0.)*(kind>.5?4.6:1.5)*age*age+vec3(0.,0.,(kind<.5?-1.2*age*age:0.));
 vec3 vel=v*exp(-k*age)-vec3(0.,(kind>.5?9.2:3.)*age,0.);
 al*=smoothstep(0.,.07,age/life)*(1.-smoothstep(.45,1.,age/life));if(kind<.5)al*=smoothstep(3.,15.,distance(pos,uCam));if(pos.y<-.6)al=0.;
 emit(pos,vel,sz,al,kind,r2.x,age/life);}`;
SH.partV=COMMON+PARTOUT+`uniform float uT;layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;
void main(){float age=uT-a.w,life=b.w;if(age<0.||age>life){gl_Position=vec4(0.,0.,-9.,1.);return;}float kind=c.y,k=kind>.5?.45:1.6,ex=(1.-exp(-k*age))/k;
 vec3 pos=a.xyz+b.xyz*ex-vec3(0.,1.,0.)*(kind>.5?4.7:1.6)*age*age;vec3 vel=b.xyz*exp(-k*age)-vec3(0.,9.*age,0.);float f=age/life;
 emit(pos,vel,c.x*(kind>.5?1.:mix(.5,2.2,sqrt(f))),c.z*smoothstep(0.,.04,f)*(1.-smoothstep(.4,1.,f)),kind,c.w,f);}`;
SH.partF=COMMON+SHADOWU+`uniform sampler2D uFoam,uNoise,uDepth;uniform vec2 uRes;uniform vec3 uCam;in vec2 vQ;in vec4 vC;in vec3 vW;in vec4 vR;out vec4 o;
float lin(float z){float n=.15,f=16000.;return 2.*n*f/(f+n-(z*2.-1.)*(f-n));}
void main(){float r=length(vQ);if(r>1.)discard;float a;float kind=vC.y;vec2 q=vQ*.5+.5;
 if(kind<.5){float n=texture(uNoise,q*.33+vR.xy).r*.7+texture(uNoise,q*.8+vR.yx).a*.45;float m=(1.-r*r);a=m*m*smoothstep(-.35+vR.z*.45,.75,n+m*.45);a*=1.25;}
 else{a=0.;for(int k=0;k<2;k++){float g=k==0?15.:29.;vec2 w=q*g+float(k)*.4;vec2 id=floor(w),f=fract(w);float fw=max(fwidth(vQ.x)*.5*g,.001);vec4 h=hash4(uint(id.x)*73U+uint(id.y)*9176U+uint(k)*517U+uint(vR.x*4000.)*3301U);
   vec2 cq=(id+.5)/g;float keep=step(length(cq*2.-1.)*.62+.52-.75*texture(uNoise,cq*.22+vR.yx).r,h.w);float rad=.07+.20*h.z*h.z*h.z*h.z*h.z;vec2 c=.3+.4*h.xy;float dd=length(f-c);a+=keep*(1.-smoothstep(max(rad*.35-fw*.5,0.),rad+fw,dd))*min(1.,rad*rad/(fw*fw)*.9);}
  a=min(a,1.);float m=1.-r*r;a+=.05*m*m*smoothstep(-.2,.6,texture(uNoise,q*.4+vR.xy).r);}
 a*=vC.x;float sd=lin(texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r),pd=lin(gl_FragCoord.z);if(pd>sd)discard;a*=clamp((sd-pd)/(kind>.5?.12:.25+vC.w*.5),0.,1.);if(a<.003)discard;
 vec3 V=normalize(vW-uCam);float mu=dot(V,SUN);float sh=kind<.5?shadow(vW,.002,26.):1.;
 vec3 c=vec3(.95,.97,1.)*(SUNC*(.115+min(hg(mu,.55)*.5,.22))*mix(.25,1.,sh)+vec3(.36,.47,.60)*AMB*.78);c*=1.-.25*vR.w;
 a=min(a,1.);o=vec4(min(c,vec3(9.))*a,a);}`;
// ---------- post ----------
SH.down=`uniform sampler2D uS;uniform float uFirst;in vec2 uv;out vec4 o;void main(){vec2 t=1./vec2(textureSize(uS,0));vec3 c=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=texture(uS,uv+vec2(x,y)*t*1.0).rgb;if(!(dot(s,vec3(1.))<1e5))s=vec3(0.);float k=(2.-abs(float(x)))*(2.-abs(float(y)));if(uFirst>.5){k/=1.+max(s.r,max(s.g,s.b))*.4;}c+=s*k;w+=k;}c/=w;if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.1,3.2,l);}o=vec4(c,1.);}`;
SH.up=`uniform sampler2D uS;in vec2 uv;out vec4 o;void main(){vec2 t=1./vec2(textureSize(uS,0));vec3 c=texture(uS,uv).rgb*4.;c+=(texture(uS,uv+vec2(t.x,0.)).rgb+texture(uS,uv-vec2(t.x,0.)).rgb+texture(uS,uv+vec2(0.,t.y)).rgb+texture(uS,uv-vec2(0.,t.y)).rgb)*2.;c+=texture(uS,uv+t).rgb+texture(uS,uv-t).rgb+texture(uS,uv+vec2(t.x,-t.y)).rgb+texture(uS,uv+vec2(-t.x,t.y)).rgb;o=vec4(c/16.,1.);}`;
SH.post=COMMON+`uniform sampler2D uS,uBl,uB2,uNoise;uniform vec2 uRes,uSunP;uniform float uSunV,uTm,uWetL,uFade,uSpd;in vec2 uv;out vec4 o;
vec3 aces(vec3 x){x*=.62;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=uv;float asp=uRes.x/uRes.y;vec2 c=(uv-.5)*vec2(asp,1.);
 // water on lens
 if(uWetL>.01){vec2 off=vec2(0.);for(int k=0;k<2;k++){float g=k==0?15.:29.;vec2 q=c*g+vec2(float(k)*3.7,uTm*.12*float(k+1));vec2 id=floor(q),f=fract(q)-.5;vec4 h=hash4(uint(int(id.x)+500)*173U+uint(int(id.y)+500)*7919U+uint(k)*31U);vec2 p=f-(h.xy-.5)*.55;float r=.06+.17*h.z;float m=smoothstep(r,r*.55,length(p))*step(1.-uWetL*.55,h.w);off-=p*m*.5/g*5.;}u+=off*.2;}
 vec3 s;float ca=.0012*dot(c,c);s.r=texture(uS,u+(uv-.5)*ca).r;s.g=texture(uS,u).g;s.b=texture(uS,u-(uv-.5)*ca).b;
 if(uSpd>.01){vec3 b=vec3(0.);float w=smoothstep(.30,.95,length(c))*uSpd;if(w>.01){for(int i=1;i<=7;i++)b+=texture(uS,u-(uv-vec2(.5,.52))*float(i)*.0060*w).rgb;s=mix(s,b/7.,clamp(w*2.,0.,1.));}}
 s+=texture(uBl,uv).rgb*.13;
 if(uSunV>.01){vec3 g=vec3(0.);vec2 dl=(uSunP-uv)/28.;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))));vec2 q=uv+dl*j;float w=1.;for(int i=0;i<28;i++){g+=min(texture(uB2,q).rgb,vec3(3.))*w;w*=.955;q+=dl;}s+=g*.0075*uSunV*vec3(1.,.9,.74);}
 s*=1.-.32*smoothstep(.35,1.15,length(c));
 s=aces(s*${v3(SC.grade,SC.exp)});s=pow(s,vec3(1./2.2));
 float l=dot(s,vec3(.3,.59,.11));s=mix(vec3(l),s,${SC.sat.toFixed(3)});s=mix(s,s*s*(3.-2.*s),.22);s+=vec3(-.006,.0,.010)*(1.-l)+vec3(.012,.004,-.012)*l;
 s+=(hash1(uint(gl_FragCoord.x)+uint(gl_FragCoord.y)*1920U+uint(uTm*60.)*7919U)-.5)*.022;o=vec4(s*uFade,1.);}`;
