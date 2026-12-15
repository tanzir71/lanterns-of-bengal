import { block, effects, ellipse, ink, line, shape } from '../../engine/render/brush'
import { transport } from '../../engine/render/street'
import type { Painter } from '../../engine/render/batch'
export function signboards(spots:{id:string,name:{en:string,bn:string}}[],lang:'en'|'bn') {
  const boards:Record<string,Painter>={}
  for(const {id,name} of spots) {
    if(['river','bridge','banyan','beel','field','flood','grove','lane','pond','char'].includes(id)) continue
    boards['sign-'+id]=c=>{
      c.scale(1,5)
      block(c,'#39242b',0,0,128,25.6)
      block(c,'#daa55c',1,1,126,23.6)
      block(c,'#163538',2,2,124,21.6)
      c.fillStyle='#fff2ce'
      c.textAlign='center'
      c.textBaseline='middle'
      c.font=lang==='bn'?'17px "Hind Siliguri", sans-serif':'14px "Intel One Mono",monospace'
      c.fillText(name[lang],64,13.7,117)
    }
  }
  return boards
}
export const paint:Record<string,Painter>={
  ...effects,...transport,
  'anchor-ow-rickshaw':transport['veh-rickshaw']!,
  'anchor-ow-nouka':transport['veh-nouka']!,
  'anchor-ow-person':transport['ped-player']!,
  guide:c=>{
    // White shoulders, folded cloth and an empty collar seen from above.
    shape(c,'#95b6b8','M32 14 Q64 21 94 14 Q117 26 115 56 L92 64 99 112 71 107 60 123 35 113 39 65 10 57 Q8 27 32 14Z','#365262',4)
    shape(c,'#d7e6d8','M21 51 Q12 3 65 13 Q113 5 108 51 L90 39 87 98 61 107 40 102 44 37Z')
    ellipse(c,64,29,15,11,'#223848','#b0cbcb')
    line(c,'#84a5a2',4,49,36,66,59,83,37)
    line(c,'#72948e',4,68,57,62,97)
    line(c,'#f0e1bd',9,98,45,113,19)
  },
  'veh-easybike':c=>{
    transport['veh-rickshaw']!(c)
    block(c,'#235755',11,38,106,74);block(c,'#789e6e',13,39,102,11)
    block(c,'#dfb753',15,60,98,6);block(c,'#afdaaa',24,78,80,18)
  },
  'veh-cng':c=>{
    shape(c,'#10584b','M19 15 Q64 -8 109 15 L118 104 Q115 127 64 125 Q11 127 10 104Z',ink,3)
    shape(c,'#89bcbb','M24 21 Q64 4 104 21 L108 43 20 43Z',ink,2)
    block(c,'#2c383b',13,49,102,65);block(c,'#ffcb5e',20,105,88,6)
    for(const x of [33,95]) ellipse(c,x,11,6,4,'#ffec8f')
  },
  'veh-motorbike':c=>{
    transport['veh-bicycle']!(c);ellipse(c,64,51,27,20,'#ca4731',ink)
    line(c,ink,32,64,67,64,97);line(c,'#f0ab46',5,49,100,79,100)
  },
  'veh-engineboat':c=>{
    transport['veh-nouka']!(c);block(c,'#253133',44,80,40,31);block(c,'#d3693b',51,83,26,17)
  },
  'veh-launch':c=>{
    shape(c,'#f4e7b3','M10 27 Q64 -20 118 27 L115 121 13 121Z',ink,3)
    block(c,'#42818a',19,30,90,79);block(c,'#dfa744',27,33,74,64)
    for(let i=0;i<4;i++) block(c,'#fcd79a',34,43+i*12,60,7)
  },
  earth:c=>{
    block(c,'#b6996b',0,0,128,128)
    for(let i=0;i<100;i++) ellipse(c,i*23%128, i*i*7%127, .8+i%4,.6, i%3?'#d9c08c':'#986f50')
  },
  'anchor-ow-paddy':c=>paint.meadow!(c),
  meadow:c=>{
    block(c,'#819752',0,0,128,128)
    for(let i=0;i<140;i++) {
      const x=i*61%127,y=i*i*19%131
      line(c,i%2?'#687c42':'#aaba69',1.2,x-2,y-2,x,y+2,x+2,y-1)
    }
  },
  path:c=>{
    block(c,'#c7a878',0,0,128,128)
    for(let i=0;i<128;i++) ellipse(c,(i*53)%128,(i*i*17)%127,1,1,i%3?'#dbc28d':'#ae895b')
    for(let i=4;i<128;i+=14) line(c,'#93724a55',.9,0,i,128,i+1)
  },
  brick:c=>{
    block(c,'#765245',0,0,128,128)
    for(let i=0;i<16;i++) for(let j=-1;j<8;j++)
      block(c,['#ae6446','#c57c57','#b36b52','#a96348','#ad7156'][(i*i+3*j+5)%5]!,j*16+(i%2)*8,i*8,15,7)
  },
  water:c=>{
    block(c,'#457e89',0,0,128,128)
    for(let i=0;i<50;i++) {
      const x=i*53%128, y=i*i*11%127
      line(c,i%3?'#3e757f':'#699a9c',1,x,y,x+6+i%5,y+.5)
    }
  },
  tree:c=>{
    for(let i=0;i<54;i++) {
      const r=47*Math.sqrt(1-i/54),a=i*2.4
      const x=64+r*Math.cos(a),y=64+r*Math.sin(a)
      ellipse(c,x,y,14,11,i<14?'#294e39':i<28?'#3c6432':'#527b3b','',a)
      ellipse(c,x-4,y-3,7,4,i<22?'#638443':'#8d9e47','',a)
    }
    for(let i=0;i<15;i++) ellipse(c,62+Math.sin(2.4*i)*i*3,64+Math.cos(2.4*i)*i*3,2,3,'#d29e43')
  },
  'anchor-ow-palm':c=>{
    for(let i=0;i<11;i++) {
      c.save();c.translate(64,64);c.rotate(i*2.4)
      shape(c,i%2?'#365b3c':'#547636','M0 0Q26 -25 61 3Q25 13 0 0Z')
      line(c,'#94a14a',1,0,0,28,-4,60,3)
      for(let j=0;j<8;j++) line(c,'#769545',1,4+j*6,-2,14+j*6,6)
      c.restore()
    }
  },
  'anchor-ow-tin':c=>{
    for(let x=0;x<128;x+=4) {
      block(c,'#c7d2cc',x,0,4,128)
      block(c,'#ffffff',x,0,1,128)
      block(c,'#8f9e9b',x+3,0,1,128)
    }
    block(c,'#2c2a3129',0,63,128,65)
    block(c,'#fbf8e1',0,61,128,4)
    for(const y of [4,121]) line(c,'#576066',2,1,y,127,y)
  },
  bus:c=>{
    block(c,ink,10,3,108,122);block(c,'#c35733',13,6,102,116)
    block(c,'#9bd0cd',18,7,92,11);block(c,'#efe0b3',17,24,94,82)
    block(c,'#81624d',26,35,76,5);block(c,'#81624d',26,89,76,5)
    for(let i=0;i<5;i++) block(c,ink,24,51+i*4,80,2)
  },
  basket:c=>{
    ellipse(c,64,64,52,51,'#ae7545',ink)
    for(let i=0;i<17;i++) ellipse(c,64+Math.sqrt(i)*9*Math.sin(i*2.4),64+Math.sqrt(i)*9*Math.cos(i*2.4),10,10,i%3?'#fac361':'#d57037',ink)
  },
}
