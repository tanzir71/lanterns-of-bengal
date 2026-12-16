import type { Painter } from '../../engine/render/batch'
import type { Stage } from '../../engine/render/stage'
import { block, ellipse, gradient, line, shape } from '../../engine/render/brush'
import { base, width } from '../content/routes'
import { stretches } from '../content/banks'
import type { Walk } from '../sim/world'

export const banks:Record<string,Painter>={
  moon:c=>{
    ellipse(c,64,64,62,62,'#fdf1c7')
    for(let i=0;i<35;i++) {
      const a=i*2.4,r=52*Math.sqrt(i/35)
      ellipse(c,64+Math.cos(a)*r,64+Math.sin(a)*r,2+i%7,1+i%5,'#c9ba8b4f')
    }
    shape(c,'#cec9aa5c','M21 20Q-3 76 71 102Q102 111 123 82Q106 126 63 126Q15 125 3 77Q-2 43 21 20Z')
  },
  haze:c=>gradient(c,'#c5d8e000','#a5cddc63','#87bfdc00'),
  thicket:c=>{
    const dark='#26364a'
    block(c,dark,0,88,128,40)
    for(let i=0;i<65;i++) {
      const x=i*2,y=77+14*Math.sin(i*.22)+7*Math.sin(i*.63)
      ellipse(c,x,y+15,6,26,dark)
      for(let j=0;j<4;j++) ellipse(c,x+(j-2)*1.8,y-10+Math.cos(j+i)*6,2.2,7,dark)
    }
  },
  fence:c=>{
    for(let i=0;i<13;i++) {
      const x=4+i*10,y=11+9*Math.cos(i*3)
      line(c,'#2e2831',6,x,129,x+1,y)
      line(c,'#9a724a',4,x,129,x+1,y)
      line(c,'#d7a458',1,x-1,125,x,y+4)
    }
    for(const y of [36,88]) {
      line(c,'#342831',13,0,y,128,y+4)
      line(c,'#9a633f',8,0,y,128,y+4)
      for(const x of [5,45,85,125]) line(c,'#d5ab70',1.6,x-3,y-7,x+1,y+10,x+3,y-7)
    }
  },
}

export function bankScene(stage:Stage,w:Walk,i:number,tile:string) {
  const {chapter,chunks}=w.route,at=i*width,b=stage.sprites
  const sequence=stretches[chapter-1]!
  const last=i===chunks.length-1
  const clear=tile==='ferry'||tile==='moving'||tile==='bridge'||tile==='gap'||tile==='pier'
  const spot=i===0||last?'courtyard':clear?'river':sequence[(i+Math.floor(i/sequence.length)*3)%sequence.length]
  const lean=i%2?-1:1
  const prop=(id:string,dx:number,height:number,aspect:number,tint:number,flip=1,y=base)=>{
    b.put(id,at+dx,-y,-4,(b.atlas.aspects.get(id)??aspect)*height*flip,height,0,0,tint,1,.5,0)
  }
  if(spot==='courtyard'||spot==='yard') {
    const home=i===0?-56:last?241:288, h=i===0?235:last?264:208
    prop('palm',home+(i===0?-136:152),341,.82,0x607886,lean)
    prop('anchor-sv-house',home,h,1.35,0xb3b8bf)
    for(const sign of [-1,1]) {
      const px=at+home+sign*h*.356,py=-base+h*.36
      stage.pool.add(px,py,-1,h*.34,0xff913d,.84)
      stage.mask.put('glow',px,py,1,h*.34,h*.34,0,0,0xffac46,.34)
    }
    prop('anchor-sv-banana',home+(i===0?184:-167),161,.98,0x8fae9f,lean)
    if(spot==='yard') prop('anchor-sv-rickshaw',420,118,1.5,0xd1cabc,-1)
    if(!i) prop('fence',301,71,3.5,0xbab5aa)
  } else if(spot==='orchard') {
    prop('mangoTree',393,304,1.12,0x94b2a3)
    prop('anchor-sv-banana',216,192,1,0xadbbb3,lean)
    prop('fence',333,67,3.9,0xb29a91)
  } else if(spot==='palms'||spot==='jetty') {
    prop('palm',174,375,.79,0x86a99d,lean)
    prop('palm',282,263,.84,0x799595,-lean)
    if(spot==='jetty') prop('anchor-sv-rickshaw',391,118,1.5,0xd9c3ac)
  } else if(spot==='grove'||tile==='rope') {
    prop('grove',139,435,.59,0x75877c)
    prop('grove',344,370,.63,0x829788,-1)
  } else if(spot==='verge') {
    prop('anchor-sv-banana',363,202,1,0xb9bfab,lean)
    prop('reeds',253,47,2.5,0x85977a)
  }
  if(clear) {
    prop('reeds',25,32,2,0x8ca07b)
    prop('reeds',507,53,1.32,0x6e8b70)
  } else if(spot!=='river') {
    prop('reeds',i%2?113:442,38+(i*17)%31,2,0x93a97e,lean)
  }
}
