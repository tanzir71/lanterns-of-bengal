import { block, ellipse, line } from '../../engine/render/brush'
import type { Painter } from '../../engine/render/batch'
import type { Block } from '../sim/region'

function corrugated(base:string,groove:string):Painter {
  return c=>{
    block(c,base,0,0,128,128)
    for(let x=0;x<128;x+=8) {
      block(c,groove,x,0,2,128)
      block(c,'#ffffff35',x+2,0,2,128)
    }
  }
}
function slab(base:string):Painter {
  return c=>{
    block(c,base,0,0,128,128)
    for(let i=0;i<70;i++) ellipse(c,i*31%128,i*i*19%128,1+i%4,.7,'#4f413320')
  }
}
export const roofs:Record<string,Painter>={
  'roof-tin-new':corrugated('#adbab9','#809399'),
  'roof-tin-rusty':corrugated('#ab7355','#805440'),
  'roof-concrete':slab('#bab5a7'),
  'roof-concrete-tank':slab('#959388'),
  'roof-thatch':c=>{
    block(c,'#ac8447',0,0,128,128)
    for(let i=0;i<400;i++) {
      const x=i*43%128,y=i*17%151
      line(c,i%3?'#c39853':'#896336',1.1,x,y-23,x+i%4-2,y)
    }
  },
  'roof-tarpaulin':c=>{
    block(c,'#327a82',0,0,128,128)
    for(let i=0;i<8;i++) line(c,'#52999b',3,16*i,0,16*i+9,60,16*i,128)
  },
}
export function roofId(f:Block) {
  if(f.h>6&&f.x>1600) return 'roof-concrete-tank'
  if(f.h>=4) return 'roof-concrete'
  if(f.x>=448&&f.x<576) return 'roof-tarpaulin'
  if(f.y<100||f.h<2.5) return 'roof-thatch'
  if(f.x===110||f.x===104) return 'anchor-ow-tin'
  return f.x%3===0||f.h<3?'roof-tin-rusty':'roof-tin-new'
}
