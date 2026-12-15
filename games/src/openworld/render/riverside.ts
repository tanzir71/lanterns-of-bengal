import { map, region } from '../sim/region'

type Flat=(id:string,x:number,y:number,z:number,w:number,h:number,col?:number,alpha?:number,angle?:number)=>void
type Near=(x:number,y:number,r?:number)=>boolean

export function footpaths(flat:Flat,near:Near) {
  for(const p of map.paths) {
    if(!near(p.x,p.y,Math.max(p.w,p.d)/2)) continue
    const field=p.y>260
    flat('white',p.x,p.y,-.097,p.w+.3,p.d+.3,field?0x857641:0x7c6547,.76)
    flat(p.x>=1610?'gnd-footpath-slab':'gnd-dirt-track',p.x,p.y,-.085,p.w,p.d,field?0xc4c276:0xe8d6ab)
  }
}

// Slats and ropes mark the pedestrian deck. The broad cut-stone parapets
// belong to the raised road. Boats and road traffic occupy separate levels.
export function riverside(flat:Flat,near:Near,time:number,dark:boolean) {
  for(const {x,y,length,width,footOnly} of region.decks) {
    if(!near(x,y,length)) continue
    flat('white',x+.3,y-.6,-.054,length,width+.8,0x1c383a,.65)
    const n=footOnly?27:10
    for(let i=0;i<n;i++) {
      const px=x+length*((i+.5)/n-.5)
      const col=footOnly?[0xb78c4a,0xccaf69,0xe2bf73][i%3]:i%2?0x96897b:0x9e927d
      flat('white',px,y,.012,length/n-.025,width,col)
    }
    for(const side of [-1,1]) {
      const py=y+side*(width/2-.1)
      flat('white',x,py,.08,length,footOnly?.09:.34,footOnly?0x6a5831:0xd6c5a1)
      for(let j=0;j<=4;j++) {
        const px=x+length*(j/4-.5)
        flat('disc',px,py,.14,.4,.4,0x654730)
        flat('disc',px-.035,py+.05,.15,.24,.24,0xedcb85)
        if(footOnly) for(const offset of [-.11,.11])
          flat('white',px+offset,py,.16,.045,.46,0xeadba9)
      }
    }
  }
  // Pale floats trace the shallow side of the ferry channel in daylight.
  for(const [i,[x=0,y=0]] of region.buoys.entries()) if(near(x,y)) {
    const sway=.13*Math.sin(time*2+i)
    flat('ring',x,y,.004,.85,.83,0xc3e6da,.48)
    flat('disc',x+sway,y,.06,.44,.48,i%2?0xe77746:0xeed99c)
    flat('disc',x+sway-.04,y+.04,.08,.22,.23,0xffedac)
    if(dark) flat('glow',x+sway,y,.11,1.05,1.05,0xe7c97a,.49)
  }
  if(near(102,103,20)) {
    // Two drying nets with cane stakes and a dark, knotted lower edge.
    for(const [cx,cy] of [[99,104],[94,114]] as const) {
      flat('white',cx,cy,.032,5.6,1.88,0x4e6a64,.42)
      for(let j=-7;j<=7;j++) for(const side of [-1,1])
        flat('white',cx+j*.35,cy,.079,.032,2.1,0xc4d5b2,.73,side*.37)
      for(const sign of [-1,1]) {
        flat('white',cx+sign*2.8,cy,.11,.15,2.7,0x5b4028)
        flat('white',cx,cy+sign*.93,.12,5.8,.09,0xb59259)
      }
    }
  }
  if(near(225,60,10)) {
    for(let i=0;i<10;i++) flat('white',225,59.8-i*.31,.05,3.8,.28,i%2?0x9c7946:0xb79354)
    for(const sign of [-1,1]) for(let i=0;i<3;i++)
      flat('disc',225+sign*1.74,59.9-i*1.5,.13,.38,.38,0x574134)
  }
}
