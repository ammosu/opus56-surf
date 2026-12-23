// 依逐格紀錄離線重算聲音：node tools/demo_audio.js <影格資料夾> → <資料夾>/audio.wav
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const d=process.argv[2];
(async()=>{let off=0;const ev=[];for(const n of JSON.parse(fs.readFileSync(d+'/order.json'))){const j=JSON.parse(fs.readFileSync(`${d}/${n}.json`));for(const e of j.snd)if(e[0]>=0)ev.push([(off+e[0])/60,e[1],e[2]]);off+=j.frames}
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});const p=await b.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);process.exitCode=1});await p.goto('about:blank');
 await p.addScriptTag({content:'const clamp=(x,a,b)=>x<a?a:x>b?b:x;'+fs.readFileSync(path.join(__dirname,'../game/js/audio.js'),'utf8').replace("'use strict';",'')+';window.Snd=Snd;'});
 const r=await p.evaluate(async([ev,dur])=>{let s=9;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const A=new OfflineAudioContext(2,Math.ceil(dur*48000),48000);let now=0;window.AudioContext=function(){return new Proxy(A,{get(o,k){if(k==='currentTime')return now;const v=o[k];return typeof v==='function'?v.bind(o):v}})};
  Snd.init();for(const[t,k,a]of ev){now=t;Snd[k](a)}const o=await A.startRendering(),L=o.getChannelData(0),R=o.getChannelData(1),f=new Float32Array(L.length*2);let pk=0;for(let i=0;i<L.length;i++){f[i*2]=L[i];f[i*2+1]=R[i];pk=Math.max(pk,Math.abs(L[i]))}
  const u=new Uint8Array(f.buffer);let q='';for(let i=0;i<u.length;i+=32766)q+=btoa(String.fromCharCode.apply(null,u.subarray(i,i+32766)));return[q,pk]},[ev,off/60+(+process.env.TAIL||0)]);
 const pcm=Buffer.from(r[0],'base64');require('child_process').execFileSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar','48000','-ac','2','-i','-',d+'/audio.wav'],{input:pcm});console.log('聲音',(off/60).toFixed(2),'秒 峰值',r[1].toFixed(2));await b.close()})();
