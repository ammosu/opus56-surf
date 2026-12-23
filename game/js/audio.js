'use strict';
// 全部以雜訊與振盪器即時合成
const Snd={on:false,mute:false,
 init(){if(this.on)return;try{
  const A=this.c=new (window.AudioContext||window.webkitAudioContext)();this.on=true;
  const m=this.m=A.createGain();m.gain.value=.55;const cp=A.createDynamicsCompressor();m.connect(cp);cp.connect(A.destination);
  const n=A.sampleRate*4,b=this.buf=A.createBuffer(2,n,A.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;l=l*.97+w*.03;d[i]=w*.35+l*2.2}
   for(let i=0;i<4000;i++){const f=i/4000;d[i]=d[i]*f+d[n-4000+i]*(1-f)}}
  const ch=(type,f,q)=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=(n-4000)/A.sampleRate;const fl=A.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(m);s.start(0,Math.random()*3);return{f:fl,g}};
  this.roar=ch('lowpass',240,.6);this.crash=ch('bandpass',900,.4);this.hiss=ch('highpass',3800,.3);this.carve=ch('bandpass',2400,.8);this.wind=ch('bandpass',600,1.1);
 }catch(e){}},
 set(ch,g,f){if(!this.on)return;const t=this.c.currentTime;ch.g.gain.setTargetAtTime(g,t,.08);if(f)ch.f.frequency.setTargetAtTime(f,t,.1)},
 update(s){if(!this.on)return;const near=Math.exp(-Math.abs(s.d+15)/45),tube=s.tube;
  this.m.gain.setTargetAtTime(this.mute||s.paused?0:.55,this.c.currentTime,.05);
  this.set(this.roar,.55+near*.7+tube*.5,200+near*200);this.set(this.crash,.1+near*.3-tube*.05,700+near*500);
  this.set(this.hiss,.03+near*.05);this.set(this.carve,s.carve*.35,1500+s.v*90);this.set(this.wind,clamp(s.v/40,0,.4)*(s.air?1.5:.7),400+s.v*28)},
 splash(k){if(!this.on||this.mute)return;const A=this.c,t=A.currentTime,s=A.createBufferSource();s.buffer=this.buf;const f=A.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(5200,t);f.frequency.exponentialRampToValueAtTime(260,t+1.1);const g=A.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.9*k,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+1.4);s.connect(f);f.connect(g);g.connect(this.m);s.start(t,Math.random()*2,1.6)},
 ding(n){if(!this.on||this.mute)return;const A=this.c,t=A.currentTime;[0,4,7,11].slice(0,n).forEach((s,i)=>{const o=A.createOscillator(),g=A.createGain();o.type='triangle';o.frequency.value=523*2**(s/12);g.gain.setValueAtTime(0,t+i*.07);g.gain.linearRampToValueAtTime(.09,t+i*.07+.01);g.gain.exponentialRampToValueAtTime(.0005,t+i*.07+.6);o.connect(g);g.connect(this.m);o.start(t+i*.07);o.stop(t+i*.07+.7)})}
};
