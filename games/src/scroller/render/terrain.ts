import type { Batch, Painter } from '../../engine/render/batch'
import { block, ellipse, ink, line } from '../../engine/render/brush'
import type { Ground } from '../sim/world'
import { base } from '../content/routes'

function earth(tone:string):Painter {
  return c=>{
    block(c,tone,0,0,128,128)
    for(let j=0;j<60;j++) ellipse(c,j*17%128,j*j*11%128,1+j%6,.6+j%2,j%2?'#3527304f':'#dda37247',undefined,j*.35)
  }
}
function masonry(step:boolean):Painter {
  return c=>{
    block(c,ink,0,0,128,128)
    const n=step?3:5,h=128/n
    for(let y=0;y<n;y++) for(let x=0;x<=4;x++)
      block(c,step?(y%2?'#a08b73':'#bba987'):['#a04b34','#9f563b','#b56743'][(x+y)%3]!,
        x*32-(y%2)*16,y*h+1,31,h-2)
    block(c,step?'#d3bd93':'#dc9763',0,0,128,9)
  }
}
export const kit:Record<string,Painter>={
  'kit-soil':earth('#573934'),'kit-clay':earth('#72422f'),
  'kit-sv-grass':c=>{
    earth('#834b36')(c)
    block(c,'#606233',0,0,128,28)
    for(let i=0;i<80;i++) line(c,i%3?'#8b9146':'#b8ae5e',2,i*7%128,1,i*7%128+2,12+i*19%27)
    block(c,'#beb365',0,0,128,2.2)
  },
  'kit-sv-brick':masonry(false),'kit-sv-step':masonry(true),
  'kit-sv-wood-mid':c=>{
    block(c,ink,0,0,128,128)
    for(let i=0;i<4;i++) block(c,i%2?'#9e5c38':'#b07549',32*i,3,31,84)
    block(c,'#754130',0,90,128,31)
    line(c,'#e3ac69',6,0,4,128,4)
  },
  'kit-sv-wood-cap':c=>{
    block(c,ink,0,0,128,128)
    block(c,'#b17d4b',7,7,114,114)
    for(const x of [25,58,91]) block(c,'#784531',x,4,17,118)
    ellipse(c,58,61,12,12,ink)
  },
  'kit-sv-bamboo':c=>{
    for(let i=0;i<3;i++) {
      const y=42*i
      block(c,ink,0,y,128,42);block(c,i%2?'#85804d':'#ad9158',0,y+2,128,37)
      line(c,'#d6b675',4,0,y+8,128,y+8)
    }
    for(let i=0;i<3;i++) block(c,'#745233',51+i*7,0,5,128)
  },
  'kit-sv-post':c=>{
    block(c,ink,7,0,114,128)
    block(c,'#937e42',14,0,100,128);block(c,'#cbad60',22,0,29,128)
    for(let y=4;y<128;y+=25) block(c,'#5f4e29',6,y,116,2)
  },
}

// Every cap shares the exact collision top. Slice widths absorb any leftover
// length within the ground interval, so artwork never bridges an open gap.
export function terrain(b:Batch,g:Ground,chapter:number) {
  const {x,y,w,tile}=g
  const band=(id:string,span:number,height:number,z:number)=>{
    const n=Math.max(1,Math.round(w/span))
    const spanX=w/n,aspect=b.atlas.aspects.get(id)
    const rise=aspect?spanX/aspect:height
    // These four strips have four transparent texels beyond each end of the painting.
    const split=id==='kit-sv-brick'||id==='kit-sv-grass'||id==='kit-sv-bamboo'||id==='kit-sv-step'
    const bleed=aspect&&split?spanX*4/1254:0
    for(let k=0;k<n;k++) b.put(id,x+k*spanX-bleed,-y,z,spanX+2*bleed+.25,rise,0,0,0xffffff,1,0,1)
  }
  if(g.one) {
    const bamboo=tile==='bridge'||tile==='marsh'
    if(tile!=='platform') {
      const posts=Math.max(2,Math.round(w/82)+1)
      for(let j=0;j<posts;j++) {
        const px=x+9+(w-18)*j/(posts-1)
        if(bamboo) b.put('kit-sv-post',px,-y-7,-.04,178*(b.atlas.aspects.get('kit-sv-post')??13/178),178,0,0,0xffffff,1,.5,1)
        else b.put('white',px,-y-6,-.04,6,200,0,0,0x745030,1,.5,1)
      }
    }
    band(bamboo?'kit-sv-bamboo':'kit-sv-wood-mid',60,19,.02)
    if(!bamboo) for(const px of [x+9,x+w-9])
      b.put('kit-sv-wood-cap',px,-y,.05,20*(b.atlas.aspects.get('kit-sv-wood-cap')??.9),20,0,0,0xffffff,1,.5,1)
    return
  }
  const steps=tile==='steps'&&y<base
  const brick=chapter===5||tile==='van'||tile==='stile'||tile==='pier'
  const grass=tile==='bank'||tile==='marsh'||tile==='high'||tile==='rope'
  b.put(brick||steps?'kit-clay':'kit-soil',x,-y,-.03,w+.25,360,0,0,0xffffff,1,0,1,148)
  if(steps) band('kit-sv-step',108,36,.04)
  else if(brick) band('kit-sv-brick',180,60,.04)
  else if(grass) band('kit-sv-grass',204,68,.04)
  else if(b.atlas.frames.has('anchor-sv-bank')) {
    band('anchor-sv-bank',240,240/(b.atlas.aspects.get('anchor-sv-bank')??3),.04)
  } else band('ground',168,150,.04)
}
