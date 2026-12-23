'use strict';
// 兩段 IK 與衝浪板 loft 網格（姿勢與動畫在 anim.js）
function ik(a,b,l1,l2,pole){let d=V.sub(b,a),L=V.len(d);const m=(l1+l2)*.995;if(L>m){d=V.mul(d,m/L);b=V.add(a,d);L=m}const n=V.mul(d,1/(L||1));
 const x=(l1*l1-l2*l2+L*L)/(2*L||1),h=Math.sqrt(Math.max(0,l1*l1-x*x));let p=V.mad(pole,n,-V.dot(pole,n));p=V.norm(p);return[V.mad(V.mad(a,n,x),p,h),b]}
const Surfer={
 boardMesh(){const v=[],ix=[],NS=48,NC=20,L=1.0;
  const out=t=>{const a=Math.abs(t);const nose=t>0?Math.pow(Math.max(0,1-Math.pow(a,2.3)),.62):Math.pow(Math.max(0,1-Math.pow(a,4)*.62),.8);return .245*nose};
  const ring=(i)=>{const t=-1+2*i/NS,w=Math.max(out(t),.004),rk=.13*Math.pow(Math.max(0,t),2.6)+.045*Math.pow(Math.max(0,-t),2.2),th=.034*Math.pow(Math.max(.02,1-Math.pow(Math.abs(t),3)),.5)+.004,r=[];
   for(let j=0;j<NC;j++){const a=j/NC*2*Math.PI,cs=Math.cos(a),sn=Math.sin(a);r.push([t*L,rk+Math.sign(sn)*Math.pow(Math.abs(sn),.75)*th*(sn>0?1:.85),Math.sign(cs)*Math.pow(Math.abs(cs),.6)*w])}return r};
  const R=[];for(let i=0;i<=NS;i++)R.push(ring(i));
  for(let i=0;i<=NS;i++)for(let j=0;j<NC;j++){const a=R[Math.max(0,i-1)][j],b=R[Math.min(NS,i+1)][j],c=R[i][(j+1)%NC],d=R[i][(j+NC-1)%NC];let n=V.norm(V.cross(V.sub(b,a),V.sub(d,c)));const p=R[i][j];if(n[1]*(p[1]-R[i][0][1])<0&&Math.abs(n[1])>.1)n=V.mul(n,-1);v.push(...p,...n)}
  for(let i=0;i<NS;i++)for(let j=0;j<NC;j++){const a=i*NC+j,b=i*NC+(j+1)%NC;ix.push(a,b,a+NC,b,b+NC,a+NC)}
  const cap=NS*0;let c0=v.length/6;v.push(-1.0,.045,0,-1,0,0);for(let j=0;j<NC;j++)ix.push(c0,(j+1)%NC,j);
  const fin=(x,z,s)=>{const o=v.length/6;const y=.0;for(const p of[[x+.06*s,y,z],[x-.07*s,y,z],[x-.13*s,y-.12*s,z],[x-.05*s,y-.09*s,z]])v.push(...p,0,0,1);ix.push(o,o+1,o+2,o,o+2,o+3)};
  fin(-.86,0,1.1);fin(-.66,.17,1);fin(-.66,-.17,1);
  return{v:new Float32Array(v),ix:new Uint16Array(ix)}}
};
