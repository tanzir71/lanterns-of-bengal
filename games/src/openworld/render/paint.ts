import { block, effects, ellipse, ink, line, shape } from '../../engine/render/brush'
import { transport } from '../../engine/render/street'
import type { Painter } from '../../engine/render/batch'
export const paint:Record<string,Painter>={
  ...effects,...transport,
  earth:c=>{
    block(c,'#b6996b',0,0,128,128)
    for(let i=0;i<100;i++) ellipse(c,i*23%128, i*i*7%127, .8+i%4,.6, i%3?'#d9c08c':'#986f50')
  },
  paddy:c=>{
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
  palm:c=>{
    for(let i=0;i<11;i++) {
      c.save();c.translate(64,64);c.rotate(i*2.4)
      shape(c,i%2?'#365b3c':'#547636','M0 0Q26 -25 61 3Q25 13 0 0Z')
      line(c,'#94a14a',1,0,0,28,-4,60,3)
      for(let j=0;j<8;j++) line(c,'#769545',1,4+j*6,-2,14+j*6,6)
      c.restore()
    }
  },
  roof:c=>{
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
