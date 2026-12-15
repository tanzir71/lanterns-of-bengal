import { block, ellipse, line } from '../../engine/render/brush'
import type { Painter } from '../../engine/render/batch'

function fleck(ground:string,light:string,dark:string,grain:number):Painter {
  return c=>{
    block(c,ground,0,0,128,128)
    for(let i=0;i<175;i++) {
      const x=(i*47+13)%128,y=(i*17+i*i*9+37)%127
      ellipse(c,x,y,.55+i%3*grain,.45+i%2*grain,i%3?light:dark,'',i%6)
    }
  }
}
function swash(fill:string,light:string,dark:string):Painter {
  return c=>{
    block(c,fill,0,0,128,128)
    for(let i=0;i<52;i++) {
      const x=i*53%128,y=(i*17+i*i*33)%127
      line(c,i%3?dark:light,.9,x,y,x+5,y+.8,x+10+i%5,y-.4)
    }
  }
}
export const ground:Record<string,Painter>={
  'gnd-paddy-stubble':fleck('#ac9d53','#bea863','#7c783e',1.3),
  'gnd-grass':fleck('#78904c','#8ea45c','#657a46',1.1),
  'gnd-marsh-grass':fleck('#547756','#8a9d62','#42695b',1.6),
  'gnd-courtyard-earth':fleck('#be9f72','#dac08f','#a27f59',.74),
  'gnd-mud-bank':fleck('#8e785c','#a6906a','#645b46',.95),
  'gnd-sand':fleck('#d9c18e','#e6d1a4','#b8a275',.66),
  'gnd-dirt-track':fleck('#bc9c6f','#cfae84','#9b815e',.6),
  'gnd-market-ground':fleck('#b08c65','#d5b680','#8b6a4b',1.1),
  'gnd-asphalt-worn':fleck('#686763','#797975','#565557',.55),
  'gnd-water-river':swash('#417888','#67999b','#387283'),
  'gnd-water-pond':swash('#416e63','#6d9581','#385c55'),
  'gnd-footpath-slab':c=>{
    block(c,'#706959',0,0,128,128)
    for(let x=0;x<128;x+=32) for(let y=0;y<128;y+=32)
      block(c,(x+y)%64?'#b3a790':'#b8aa93',x+.6,y+.6,30.8,30.8)
  },
  'gnd-ghat-steps':c=>{
    block(c,'#765744',0,0,128,128)
    for(let y=0;y<128;y+=32) {
      block(c,'#ab8463',0,y,128,28)
      block(c,'#ccab7f',0,y,128,3)
    }
  },
  'gnd-brick-herringbone':c=>{
    block(c,'#775445',0,0,128,128)
    c.translate(64,64);c.rotate(Math.PI/4)
    const s=128/Math.SQRT2/8
    for(let j=-11;j<12;j++) for(let i=-12;i<12;i++) {
      const n=((i-j)%4+4)%4
      if(n===0||n===3) block(c,(i+j)%3?'#b07153':'#bd7f5f',i*s,j*s,(n===0?2:1)*s-.8,(n===0?1:2)*s-.8)
    }
  },
}
