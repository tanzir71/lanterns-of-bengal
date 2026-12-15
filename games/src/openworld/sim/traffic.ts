import { approach, clamp, distance, random } from '../../engine/core/game'
import cfg from '../content/world/traffic.json'
import { marketDay, monsoon, rush, weather } from './extras'
import { passable, region, zone } from './region'
import { emit, part, type RoadUser, type Vehicle, type Village } from './state'
import { along, clear, lanes, nearby, type Lane } from './streets'

type Motor=keyof typeof cfg.motion
const size=(k:Vehicle)=>cfg.motion[k as Motor]??[1,.65,.55]
const lengthOf=(r:RoadUser)=>size(r.kind)[1]!
const widthOf=(r:RoadUser)=>size(r.kind)[2]!
const pick=<T>(w:Village,items:T[])=>items[Math.floor(random(w)*items.length)]!
const busyRoad=(l:Lane)=>l.main&&Math.max(l.from.x,l.to.x)>1030
const eligible=(l:Lane,k:Vehicle)=>{
  if(k==='foot') return true
  if(l.footOnly||k==='bus'&&(!l.main||l.width<6)) return false
  if(busyRoad(l)&&['rickshaw','bicycle','easybike'].includes(k)) return false
  return l.width>=4||!['cng','easybike'].includes(k)
}
const margin=(l:Lane,k:Vehicle)=>k==='foot'?(l.footOnly?.24:l.width/2+.33):l.offset
function population(w:Village,area:string,shift:number) {
  const key=area==='haat'&&marketDay(w)?'market':area
  const [cars=0,walkers=0]=cfg.density[key as keyof typeof cfg.density]??cfg.density.local
  const demand=region.traffic[shift]!
  return {
    riders:w.stress?60:Math.min(60,Math.ceil(cars*demand*(rush(w)?1.14:1))),
    walkers:w.stress?0:Math.min(150,Math.ceil(walkers*demand*(weather(w)===3?.42:1))),
  }
}
function queue(w:Village,limit:number,shift:number) {
  const points:RoadUser[]=[]
  for(const [idx,row] of cfg.queues.entries()) {
    const [name,x,y,dx,dy,total]=row as [string,number,number,number,number,number]
    if(distance(w,{x,y})>cfg.walkOuter||shift===5) continue
    const n=Math.min(limit-points.length,Math.ceil(total*region.traffic[shift]!))
    for(let i=0;i<n;i++) {
      const at={x:x+i*dx,y:y+i*dy}
      if(!clear(at,true)) continue
      points.push({...at,id:-1-idx*20-i,kind:'foot',dir:Math.atan2(-dx,-dy),
        speed:0,color:(idx+i)%6,wait:0,lane:-1,s:0,side:0,pace:0,queue:name})
    }
  }
  return points
}
function populate(w:Village,area:string,shift:number) {
  const {riders,walkers}=population(w,area,shift)
  const fresh=!w.lastZone||w.tick===1
  const wet=monsoon(w)
  w.cars=w.cars.filter(v=>lanes[v.lane]&&passable(v.x,v.y,v.kind,wet)&&distance(w,v)<cfg.outer).slice(0,riders)
  const waiting=queue(w,walkers,shift)
  w.crowd=[...waiting,...w.crowd.filter(v=>lanes[v.lane]&&passable(v.x,v.y,'foot',wet)&&distance(w,v)<cfg.walkOuter)].slice(0,walkers)
  for(const pedestrian of [false,true]) {
    const n=pedestrian?walkers:riders,actors=pedestrian?w.crowd:w.cars
    if(actors.length>=n) continue
    const options=nearby(w,pedestrian?cfg.walkOuter:cfg.outer).filter(v=>pedestrian||!v.lane.footOnly)
    if(!options.length) continue
    const attempts=10*(n-actors.length)
    for(let i=0;i<attempts&&actors.length<n;i++) {
      const {lane:l,start,end}=pick(w,options)
      const s=start+random(w)*(end-start)
      const center=along(l,s,0),place=zone(center.x,center.y)
      const band=busyRoad(l)?cfg.mix.highway:cfg.mix[place as keyof typeof cfg.mix]??cfg.mix.local
      const k:Vehicle=pedestrian?'foot':pick(w,band) as Motor
      if(!eligible(l,k)) continue
      const half=size(k)[1]!/2
      if(s<half||l.length-s<half) continue
      const side=margin(l,k),pos=along(l,s,side)
      const radius=fresh||w.stress?3:Math.min(cfg.spawn,15+w.speed*1.4)
      if(distance(w,pos)<radius+half||!clear(pos,pedestrian)||!passable(pos.x,pos.y,k,wet)) continue
      if(actors.some(v=>distance(v,pos)<half+lengthOf(v)*.5+(pedestrian?.16:.38))) continue
      const pace=(pedestrian?.65:size(k)[0]!)*(.84+random(w)*.32)
      actors.push({...pos,kind:k,id:w.tick*1000+(pedestrian?100:0)+actors.length,
        dir:l.angle,speed:pace*.6,pace,wait:0,color:i%6,lane:l.id,s,side})
    }
  }
}
function nextLane(w:Village,r:RoadUser,l:Lane) {
  const outgoing=l.to.exits.map(id=>lanes[id]!).filter(n=>eligible(n,r.kind)&&n.to!==l.from)
  const straight=outgoing.find(n=>n.ux===l.ux&&n.uy===l.uy)
  const reverse=lanes[l.to.exits.find(id=>lanes[id]!.to===l.from)!]!
  const next=straight&&random(w)<(l.main?.78:.51)?straight:outgoing.length?pick(w,outgoing):reverse
  r.s=0;r.lane=next.id;r.side=margin(next,r.kind)
  if(next===reverse) {r.wait=0;r.speed*=.35}
  return next
}
function travel(w:Village,r:RoadUser,l:Lane,side:number,wet:boolean) {
  const walk=r.kind==='foot'
  r.s+=r.speed/60
  r.side=approach(r.side,side,(walk?1.5:2.2)/60)
  if(r.s>=l.length) l=nextLane(w,r,l)
  const goal=along(l,r.s,r.side)
  const d=distance(r,goal)
  // Follow a short curve from the old shoulder into the new one at a bend.
  const mix=d<.01?1:Math.min(1,(r.speed+1.1)/60/d)
  const x=r.x+(goal.x-r.x)*mix,y=r.y+(goal.y-r.y)*mix
  r.dir+=clamp(Math.atan2(Math.sin(l.angle-r.dir),Math.cos(l.angle-r.dir)),-.084,.084)
  if(clear({x,y},walk)&&passable(x,y,r.kind,wet)) { r.x=x;r.y=y;return }
  // Walkers try the inner edge before turning back at a blocked shoulder.
  const inner=along(l,r.s,walk?l.width/2-.32:l.offset)
  if(walk&&clear(inner,true)&&passable(inner.x,inner.y,'foot',wet)&&distance(inner,r)<1.4) {
    r.side=l.width/2-.32;r.x=inner.x;r.y=inner.y;return
  }
  r.lane=l.to.exits.find(id=>lanes[id]!.to===l.from)!
  r.s=Math.max(0,l.length-r.s);r.side=-r.side
}
function moveTraffic(w:Village,wet:boolean) {
  // Each junction belongs to the first approaching rider. Traffic already
  // crossing wins over a new arrival. Stable IDs break ties on the same tick.
  const reservations=new Map<Lane['to'],{id:number,score:number}>()
  const reserve=(node:Lane['to'],id:number,score:number)=>{
    const prior=reservations.get(node)
    if(!prior||score<prior.score||score===prior.score&&id<prior.id) reservations.set(node,{id,score})
  }
  for(const r of w.cars) {
    const l=lanes[r.lane]!,remain=l.length-r.s-lengthOf(r)/2
    if(l.from.exits.length>2&&r.s<lengthOf(r)/2+2) reserve(l.from,r.id,-10)
    if(l.to.exits.length>2&&remain<10) reserve(l.to,r.id,remain-(l.main?1:0)-Math.min(3,r.wait/60))
  }
  for(const r of w.cars) {
    const l=lanes[r.lane]!,remain=l.length-r.s-lengthOf(r)/2
    let speed=Math.min(r.pace,w.assists.slow?1.75:l.width<4?2.55:10)
    const [sx=230,sy=240,rad=26]=cfg.school
    if(Math.hypot(r.x-sx,r.y-sy)<rad) speed=Math.min(speed,1.75)
    let gap=Infinity,side=l.offset
    if(l.to.exits.length>2&&remain<10) {
      if(reservations.get(l.to)?.id!==r.id) gap=remain-2.1
      else speed=Math.min(speed,3.1)
    }
    const ahead=(dx:number,dy:number)=>l.ux*dx+l.uy*dy
    const lateral=(dx:number,dy:number)=>l.ux*dy-l.uy*dx
    for(const other of w.cars) {
      if(other===r||Math.abs(other.x-r.x)>19||Math.abs(other.y-r.y)>19) continue
      const dx=other.x-r.x,dy=other.y-r.y,d=ahead(dx,dy)
      if(d<=0||Math.abs(lateral(dx,dy))>(widthOf(r)+widthOf(other))*.5+.14) continue
      const leader=lanes[other.lane]!
      if(l.ux*leader.ux+l.uy*leader.uy<0) continue
      if(l.to===leader.to&&l!==leader&&reservations.get(l.to)?.id===r.id) continue
      gap=Math.min(gap,d-(lengthOf(r)+lengthOf(other))*.5-cfg.tail)
    }
    const forward=ahead(w.x-r.x,w.y-r.y),across=lateral(w.x-r.x,w.y-r.y)
    const clearance=widthOf(r)*.5+w.vehicles[w.kind].radius+.24
    if(forward>0&&Math.abs(across)<clearance) {
      gap=Math.min(gap,forward-lengthOf(r)*.5-w.vehicles[w.kind].radius-.45)
      if(w.ring>0&&forward<8) side=Math.min(l.width*.5-widthOf(r)*.5,l.offset+cfg.strip)
    }
    const allowed=Math.sqrt(2*cfg.braking*Math.max(0,gap))
    r.speed=clamp(approach(r.speed,Math.min(speed,allowed),(r.speed>allowed?cfg.braking:2.3)/60),0,Math.max(0,gap)*60)
    r.wait=r.speed<.05?r.wait+1:0
    if(r.wait>360&&l.width>=5.6&&r.kind!=='bus') {
      // Slip one strip at a time towards a free left shoulder.
      const edge=l.width/2-widthOf(r)/2-.08
      const p=along(l,r.s,edge)
      if(!w.cars.some(o=>o!==r&&distance(o,p)<widthOf(r)+.35)) side=edge
    }
    travel(w,r,l,side,wet)
  }
}
function walkers(w:Village,wet:boolean) {
  const call=w.bell>=36?2:w.beeps>=2?1:0
  const buckets=new Map<number,RoadUser[]>()
  for(const p of w.crowd) {
    const key=Math.floor(p.x)+Math.floor(p.y)*4096
    if(!buckets.has(key)) buckets.set(key,[])
    buckets.get(key)!.push(p)
  }
  for(const p of w.crowd) {
    if(p.queue) continue
    const l=lanes[p.lane]!,warning=w.ring>0&&distance(p,w)<cfg.bellRanges[call]!
    let side=margin(l,'foot'),speed=p.pace
    if(warning) {side+=.34+call*.46; speed+=.24+call*.36;p.wait=0}
    else if(p.wait>0) { p.wait--;continue }
    else if(w.tick%180===p.id%180&&random(w)<.33) p.wait=45+Math.floor(random(w)*130)
    const key=Math.floor(p.x)+Math.floor(p.y)*4096
    for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++) {
      const list=buckets.get(key+dx+4096*dy)
      if(!list) continue
      for(const q of list) if(q!==p&&distance(p,q)<.74) {
        if((q.x-p.x)*l.ux+(q.y-p.y)*l.uy>0) {side+=.43;speed*=.67}
      }
    }
    p.speed=approach(p.speed,speed,.04)
    travel(w,p,l,side,wet)
  }
}
export function traffic(w:Village) {
  const area=zone(w.x,w.y),shift=part(w)
  if(w.tick%60===1||area!==w.lastZone||shift!==w.lastPart) {
    if(w.lastPart!==shift&&shift===4) emit(w,'dusk')
    populate(w,area,shift)
    w.lastZone=area;w.lastPart=shift
  }
  const wet=monsoon(w)
  moveTraffic(w,wet)
  walkers(w,wet)
}
