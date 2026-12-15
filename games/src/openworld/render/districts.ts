import type { Painter } from '../../engine/render/batch'
import { block, ellipse, ink, line, shape } from '../../engine/render/brush'
import { region, spot } from '../sim/region'
import transit from '../content/world/transit.json'

type Flat=(id:string,x:number,y:number,z:number,w:number,h:number,col?:number,alpha?:number,angle?:number)=>void
type Near=(x:number,y:number,r?:number)=>boolean
const dyes=[0xf87e68,0x60bfaf,0xfacf57,0xb394cb,0x79afe7,0xe68aab]
const shades=['#914339','#e4b354','#2e6565','#53649f','#874e73','#ca7651']
export const districtArt:Record<string,Painter>={
  awning:c=>{
    block(c,ink,1,6,126,108)
    for(let i=0;i<8;i++) {
      const x=3+i*15.25,col=i%2?'#fff8de':'#ad9382'
      block(c,col,x,9,15.7,96)
      ellipse(c,x+7.5,106,7.8,12,col)
    }
    block(c,'#33233844',3,50,122,50)
    line(c,'#fff5ce',3,4,48,124,48)
    line(c,'#715341',2,4,100,124,100)
  },
  sari:c=>{
    block(c,ink,4,0,120,128)
    block(c,'#fff6d7',7,2,114,124)
    for(const x of [13,20,108,115]) line(c,'#824837',3,x,2,x,126)
    for(let i=0;i<5;i++) for(let j=0;j<5;j++) {
      const x=30+i*16,y=12+j*25
      line(c,'#905134',2,x,y-5,x+5,y,x,y+5,x-5,y,x,y-5)
      ellipse(c,x,y,1.7,1.7,'#c47944')
    }
    for(let y=99;y<126;y+=5) block(c,'#773f33',8,y,112,2)
  },
  bookstall:c=>{
    block(c,ink,0,2,128,124);block(c,'#885644',3,5,122,118)
    for(let i=0;i<6;i++) for(let j=0;j<3;j++) {
      const x=6+19*i,y=9+j*37
      block(c,'#dec69f',x+1,y+3,17,32)
      block(c,shades[(i*5+j*2)%6]!,x,y,17,31)
      line(c,'#e9ca8b',1.5,x+2,y+2,x+2,y+28)
      block(c,'#f1d291',x+5,y+5,9,7)
    }
  },
  juteBale:c=>{
    shape(c,'#d0a75d','M5 8 Q50 0 118 6 Q126 66 119 121 Q61 127 6 120Z',ink,4)
    for(let y=8;y<120;y+=3) line(c,y%2?'#9a713d':'#eac984',1,9,y,64,y+2*Math.sin(y),117,y)
    for(const x of [26,99]) {
      line(c,'#564631',7,x,5,x,122)
      line(c,'#c8c08f',2,x-1,5,x-1,122)
    }
  },
  lorry:c=>{
    block(c,ink,5,5,118,119);block(c,'#bd582b',8,6,112,32)
    block(c,'#44717b',13,9,102,9);block(c,'#ffd073',11,21,106,13)
    block(c,'#913c31',8,40,112,82);block(c,'#655147',14,43,100,76)
    for(let i=0;i<4;i++) for(const x of [16,66]) {
      const y=45+i*18
      block(c,'#d5ae6f',x,y,47,16)
      for(const k of [8,38]) block(c,'#72442c',x+k,y,2,16)
    }
  },
  carriage:c=>{
    block(c,ink,0,5,128,118);block(c,'#186157',1,7,126,114)
    block(c,'#f5dfb8',6,9,116,110);block(c,'#94a6a2',13,12,102,104)
    for(let i=0;i<12;i++) {
      block(c,'#627878',18,13+i*9,92,1)
      for(const x of [3,116]) block(c,'#263f47',x,11+i*9,9,6)
    }
    for(const y of [24,80]) {block(c,'#4e686b',36,y,56,16);block(c,'#b3bcae',38,y,52,13)}
  },
  chargePost:c=>{
    block(c,'#223e35',10,7,108,117);block(c,'#e3cf82',16,12,96,105)
    block(c,'#2a6b5b',24,19,80,90)
    shape(c,'#ffe67c','M73 22 38 67 60 67 53 102 91 52 67 52Z')
  },
}

export function yards(flat:Flat,near:Near) {
  for(const y of region.yards) if(near(y.x,y.y,Math.max(y.w,y.d)*.5)) {
    const id=y.id==='gardens'?'gnd-grass':['coach','freight'].includes(y.id)?'gnd-asphalt-worn':'gnd-market-ground'
    flat(id,y.x,y.y,-.092,y.w,y.d)
  }
}

export function districts(flat:Flat,near:Near,time:number,night:boolean) {
  for(const id of transit.chargers) {
    const p=spot(id)
    if(!near(p.x,p.y,8)) continue
    flat('chargePost',p.x-3.6,p.y-3.8,.23,1.55,1.8)
    if(night) flat('glow',p.x-3.6,p.y-3.8,.31,2.3,2.3,0xadffbd,.58)
  }
  for(const id of ['market','arcade','books','weavers','tailor']) {
    const p=spot(id)
    if(!near(p.x,p.y,19)) continue
    for(let i=0;i<6;i++) {
      const x=p.x+(i%3-1)*5,side=i<3?1:-1,y=p.y+side*7
      flat('white',x+.3,y-.36,.02,4.4,3,0x3a2520,.46)
      flat('awning',x,y,.92,4.3,2.7,dyes[(i+id.length)%6],1,side===1?0:Math.PI)
      if(id==='books') flat('bookstall',x,y-side*1.86,.48,3.9,1.2)
      else for(let j=0;j<3;j++) {
        const basket=id==='market'
        flat(basket?'basket':'sari',x+(j-1)*1.27,y-side*1.94,.47,1.13,basket?1.13:1.66,
          basket?0xffffff:dyes[(i*3+j)%6],1,.033*Math.sin(i+time*.9))
      }
    }
  }
  for(const [id,vehicle] of [['coach','bus'],['freight','lorry']] as const) {
    const p=spot(id)
    if(!near(p.x,p.y,24)) continue
    for(let i=0;i<4;i++) {
      const x=p.x+(i<2?-1:1)*(7.5+i%2*5.1),y=p.y+(i%2?1:-1)*8
      flat('white',x-2,y,.02,.12,10,0xffdea7)
      flat('white',x+2,y,.02,.12,10,0xffdea7)
      flat('disc',x+.28,y-.24,.07,3.8,10.2,0x241c26,.58)
      flat(vehicle,x,y,.48,2.8,9.4,dyes[(i+1)%6],1,i%2?Math.PI:0)
    }
  }
  if(near(1420,260,22)) for(const side of [-1,1]) for(let i=0;i<8;i++) {
    flat('juteBale',1420+side*(6+i%4*2),255-Math.floor(i/4)*1.6,.31,1.93,1.5)
  }
  if(near(2136,294,22)) {
    flat('disc',2136,294,.021,18,17,0xe5c896)
    flat('disc',2136,294,.026,15.6,14.6,0x689458)
    flat('disc',2136,294,.029,5.6,5.6,0xc6b693)
    flat('disc',2136,294,.031,5.1,5.1,0x52888b)
    for(let i=0;i<3;i++) {
      const q=(time*.53+i/3)%1
      flat('ring',2136,294,.04,q*5,q*5,0xbef5d9,1-q)
    }
    for(let j=0;j<12;j++) {
      const px=2136+11*Math.cos(j*Math.PI/6),py=294+10*Math.sin(j*Math.PI/6)
      flat('disc',px+.66,py-.31,.05,4.1,3.7,0x253a2c,.38)
      flat(j%3?'tree':'anchor-ow-palm',px,py,3,4.7,4.7,0xffffff,.88,j)
    }
  }
}
