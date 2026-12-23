'use strict';
// ---- math ----
const V={
 add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len:a=>Math.hypot(a[0],a[1],a[2]),
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
 lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
 // rotate v around unit axis k
 rot:(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a),d=V.dot(k,v)*(1-c),x=V.cross(k,v);
  return[v[0]*c+x[0]*s+k[0]*d,v[1]*c+x[1]*s+k[1]*d,v[2]*c+x[2]*s+k[2]*d]}
};
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t,
 sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},
 damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt), rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const wrapA=a=>{a=(a+Math.PI)%(2*Math.PI);if(a<0)a+=2*Math.PI;return a-Math.PI};
const M4={
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
 persp(f,asp,n,fr){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/asp;o[5]=t;o[10]=(fr+n)/(n-fr);o[11]=-1;o[14]=2*fr*n/(n-fr);return o},
 ortho(w,h,n,f){const o=new Float32Array(16);o[0]=1/w;o[5]=1/h;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
 look(e,t,up){const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(up,z)),y=V.cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])}
};
// ---- GL helpers ----
let gl;
function compile(vs,fs,name){
 const mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DShadow;\n'+s);gl.compileShader(h);return h};
 const p=gl.createProgram(),v=mk(gl.VERTEX_SHADER,vs),f=mk(gl.FRAGMENT_SHADER,fs);
 gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
  const m=(gl.getShaderInfoLog(v)||'')+(gl.getShaderInfoLog(f)||'')+(gl.getProgramInfoLog(p)||'');
  console.error('SHADER '+name+': '+m);throw new Error('shader '+name+' '+m)}
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
 for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]={l:gl.getUniformLocation(p,a.name),t:a.type,n:a.size}}
 return{p,u,name};
}
let curP;
function use(P,vals){gl.useProgram(P.p);curP=P;let unit=0;
 const S2=gl.SAMPLER_2D,S3=gl.SAMPLER_3D,SS=gl.SAMPLER_2D_SHADOW;
 for(const k in P.u){const u=P.u[k],v=vals[k];if(v===undefined)continue;
  switch(u.t){
   case S2:case SS:gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(u.l,unit++);break;
   case S3:gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_3D,v);gl.uniform1i(u.l,unit++);break;
   case gl.FLOAT:gl.uniform1f(u.l,v);break; case gl.INT:gl.uniform1i(u.l,v);break;
   case gl.FLOAT_VEC2:gl.uniform2fv(u.l,v);break; case gl.FLOAT_VEC3:gl.uniform3fv(u.l,v);break;
   case gl.FLOAT_VEC4:gl.uniform4fv(u.l,v);break; case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.l,false,v);break;}}
}
function tex(w,h,ifmt,fmt,type,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 const lv=o.mip?Math.floor(Math.log2(Math.max(w,h)))+1:1;
 gl.texStorage2D(gl.TEXTURE_2D,lv,ifmt,w,h);
 if(o.data)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,fmt,type,o.data);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:(o.near?gl.NEAREST:gl.LINEAR));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,o.near?gl.NEAREST:gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,o.wrapS||o.wrap||gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,o.wrap||gl.CLAMP_TO_EDGE);
 if(o.aniso){const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,o.aniso)}
 t.w=w;t.h=h;return t}
function fbo(t,depth){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
 if(t)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
 if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
 if(t){f.w=t.w;f.h=t.h;f.tex=t}return f}
function bind(f,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w||f.w,h||f.h)}
let emptyVAO;
function fsq(){gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3)}
const FSQ=`out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
