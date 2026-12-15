import type { Batch, Painter } from '../../engine/render/batch'
import { block, ellipse, line } from '../../engine/render/brush'
import type { Block } from '../sim/region'

function plaster(col:string):Painter {
  return c=>{
    block(c,col,0,0,128,128)
    for(let i=0;i<95;i++) ellipse(c,i*17%127,i*i*23%127,1+i%4,.7,'#56342821')
  }
}
function boards(tone:string,joints:string,gap:number):Painter {
  return c=>{
    block(c,tone,0,0,128,128)
    for(let i=0;i<128;i+=gap) {
      block(c,joints,i,0,1.6,128)
      block(c,'#ffecb033',i+2,0,1.2,128)
    }
  }
}
export const walls:Record<string,Painter>={
  'wall-mud':plaster('#bb7c50'),
  'wall-plaster-white':plaster('#e5ddc8'),
  'wall-plaster-ochre':plaster('#d6a15d'),
  'wall-tin-grey':boards('#a3aaa5','#606d74',8),
  'wall-tin-blue':boards('#57869b','#325670',8),
  'wall-door-wood':boards('#78422c','#4d2b24',24),
  'wall-bamboo-mat':c=>{
    boards('#c19562','#937144',5)(c)
    for(let y=4;y<128;y+=8) for(let x=y%16;x<128;x+=16) block(c,'#dfba87',x,y,8,4)
  },
  'wall-brick':c=>{
    block(c,'#bc936b',0,0,128,128)
    for(let y=0;y<128;y+=16) for(let x=-y%32;x<128;x+=32)
      block(c,(x+y)%3?'#af6046':'#98462e',x,y,30,14)
  },
  'wall-shutter-closed':c=>{
    block(c,'#466574',0,0,128,128)
    for(let i=0;i<128;i+=7) line(c,'#2c444f',2,0,i,128,i)
  },
  'wall-shutter-open':c=>{
    block(c,'#332831',0,0,128,128)
    for(let y=12;y<128;y+=34) {
      for(let i=0;i<7;i++) block(c,['#db9953','#568887','#8e4c40'][i%3]!,5+17*i,y,14,27-i)
      block(c,'#96603a',0,y+26,128,6)
    }
  },
  'wall-window-grille':c=>{
    block(c,'#433735',0,0,128,128)
    block(c,'#dfa060',8,8,112,112)
    for(let i=16;i<128;i+=16) line(c,'#463331',5,i,8,i,120)
    block(c,'#463331',0,62,128,5)
  },
}
function material(f:Block) {
  if(f.h>=6) return f.x%3?'wall-plaster-white':'wall-brick'
  if(f.x>1030&&f.x<1610) return 'wall-tin-blue'
  if(f.h>=4||f.x>=448) return f.x%2?'wall-plaster-ochre':'wall-brick'
  if(f.h<2.5) return 'wall-mud'
  if(f.h<3) return 'wall-tin-grey'
  return f.x%2?'wall-bamboo-mat':'wall-tin-blue'
}

export function facade(b:Batch,f:Block,eye:{x:number,z:number},trading:boolean,dark:boolean) {
  const id=material(f),shop=f.x>=448&&f.y<146
  for(const side of [true,false]) {
    const distance=side?eye.x-f.x:-eye.z-f.y
    const half=(side?f.w:f.d)/2,span=side?f.d:f.w
    if(Math.abs(distance)<=half) continue
    const s=Math.sign(distance)
    function surface(name:string,offset:number,height:number,w:number,h:number,tint:number,repeat=false) {
      const out=s*(half+(repeat?.015:.038))
      b.put(name,f.x+(side?out:offset),height,-f.y-(side?offset:out),
        w,h,side?4:0,0,tint,1,.5,.5,repeat?2:0)
    }
    surface(id,0,f.h/2,span,f.h,side?0xb4adab:0xdcd4c3,true)
    const face=shop&&s===(f.y<124?1:-1)&&!side
    if(face) surface(trading?'wall-shutter-open':'wall-shutter-closed',0,1.15,span*.81,2.3,0xffffff)
    else if(!side) surface('wall-door-wood',0,1.02,1.1,2.04,0xd0c2b6)
    for(let level=1.45;level<f.h-.55;level+=3.25) {
      if(face&&level<2) continue
      for(const end of [-1,1]) surface('wall-window-grille',span*.29*end,level,
        Math.min(1.3,span*.22),1.04,dark?0xffeba4:0x9fa9bd)
    }
  }
}
