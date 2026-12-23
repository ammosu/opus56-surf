'use strict';
// 場景設定：網址 ?scene=名稱，載入時決定（天空、浪的透光、島的陰影都是載入時烤好的）。沒帶參數就是 reef。
// sun 指向太陽，z 要小於 0（太陽在浪後面，浪壁才會透光）；amb 環境光色調；scat／abs／deep 海水散射、吸收、深水底色
// isl：形狀 0 山脈 1 平頂岬角 2 椰林小島；size 長高寬；at 相對鏡頭的位置
const SCENES={
 reef:{name:'晴日外島',sun:[.60,.40,-.52],sunc:[1,.87,.68],sunk:7.5,tint:[1,1,1],amb:[1,1,1],cloud:.10,cloudAmb:[1,1,1],hz:[.86,1.0,1.13],fog:1,sky:20,scat:[.055,.36,.34],abs:[.52,.135,.125],deep:[1,1,1],exp:1.06,sat:1.12,grade:[1,1,1],
  isl:0,size:[5200,920,2300],rot:-1.12,at:[[4300,0,1900],[11500,0,-900]],veg:0,rock:[1,1,1],props:{yacht:3}},
 dusk:{name:'黃昏',sun:[.62,.155,-.70],sunc:[1,.66,.36],sunk:7.4,tint:[1.20,.98,.80],amb:[1.0,.80,.68],cloud:.0,cloudAmb:[.95,.74,.66],hz:[1.16,.98,.80],fog:1.5,sky:23,scat:[.23,.375,.17],abs:[.225,.135,.25],deep:[2.2,.72,.56],exp:1.10,sat:.98,grade:[1.03,1,.95],
  isl:2,size:[2400,62,700],rot:-.5,at:[[1750,0,800],[5200,0,-900]],veg:.3,rock:[1,.9,.8],props:{yacht:2,surfer:9}},
 tahiti:{name:'大溪地',sun:[.42,.62,-.50],sunc:[1,.92,.80],sunk:7.4,tint:[1,1,1],amb:[.95,1,1.06],cloud:.17,cloudAmb:[1,1,1],hz:[.84,.98,1.16],fog:1.6,sky:19,scat:[.038,.27,.325],abs:[.60,.155,.115],deep:[1.1,.92,1.10],exp:1.04,sat:1.10,grade:[1,1,1],
  isl:0,size:[4300,1180,2500],rot:-1.30,at:[[2350,0,1150],[5600,0,-1500]],veg:.34,rock:[.62,.66,.62],props:{boat:7,surfer:7,ski:1}},
 storm:{name:'風暴岬角',sun:[.62,.30,-.60],sunc:[.95,.97,1],sunk:4.6,tint:[1,1,1],amb:[.86,.92,.98],cloud:.42,cloudAmb:[.78,.82,.86],hz:[.92,1.0,1.06],fog:3.2,sky:13,scat:[.050,.23,.175],abs:[.50,.17,.21],deep:[1.15,.80,.62],exp:1.10,sat:.90,grade:[.985,1,1.01],
  isl:1,size:[1200,105,520],rot:-.42,at:[[1000,0,520],[6200,0,-1500]],veg:-.12,rock:[.52,.45,.40],props:{ski:2,light:1},light:[.87,.5],wind:1}
};
const SCK=(()=>{const k=typeof location!=='undefined'&&new URLSearchParams(location.search).get('scene');return k&&Object.hasOwn(SCENES,k)?k:'reef'})(),SC=SCENES[SCK];
const v3=(a,k=1)=>`vec3(${a.map(x=>(x*k).toFixed(5)).join(',')})`;
