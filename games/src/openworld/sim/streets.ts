import { clamp, distance, type Point } from '../../engine/core/game'
import { map, region, solid, water } from './region'
import cfg from '../content/world/traffic.json'

type Node=Point & { exits:number[] }
export type Lane={
  id:number, from:Node, to:Node, length:number, ux:number, uy:number,
  angle:number, width:number, main:boolean, footOnly:boolean, offset:number
}

// Authoring uses orthogonal polylines. Cut both lines at every crossing so
// bends, T junctions, and the through roads all share the same nodes.
function buildLanes() {
  const nodes=new Map<string,Node>(),lanes:Lane[]=[]
  const node=(x:number,y:number)=>{
    const key=x+','+y
    if(!nodes.has(key)) nodes.set(key,{x,y,exits:[]})
    return nodes.get(key)!
  }
  const segments=region.roads.flatMap(line=>line.slice(1).map((b,i)=>{
    const a=line[i]!
    return {a:node(a[0]!,a[1]!),b:node(b[0]!,b[1]!)}
  }))
  node(315,340);node(325,340)
  for(const h of segments) if(h.a.y===h.b.y) for(const v of segments) if(v.a.x===v.b.x) {
    if((v.a.x-h.a.x)*(v.a.x-h.b.x)<=0&&(h.a.y-v.a.y)*(h.a.y-v.b.y)<=0) node(v.a.x,h.a.y)
  }
  for(const [i,{a,b}] of segments.entries()) {
    const road=map.roads[i]!, width=Math.min(road.w,road.d)
    const cuts=[...nodes.values()].filter(p=>(p.x-a.x)*(p.x-b.x)<=0&&(p.y-a.y)*(p.y-b.y)<=0)
      .sort((p,q)=>distance(a,p)-distance(a,q))
    for(let j=1;j<cuts.length;j++) {
      const p=cuts[j-1]!,q=cuts[j]!,length=distance(p,q)
      const main=p.y===124&&q.y===124
      const footOnly=road.kind==='trail'||(p.y<=60&&q.y<=60)||Math.min(p.y,q.y)>=300&&Math.min(p.x,q.x)<200
      if(!length||p.y===340&&p.x<317&&q.x>323) continue
      for(const [from,to] of [[p,q],[q,p]] as const) {
        if(from.exits.some(id=>lanes[id]!.to===to)) continue
        const ux=(to.x-from.x)/length,uy=(to.y-from.y)/length
        const offset=cfg.strip*Math.max(1,Math.round(width/(4*cfg.strip)))
        from.exits.push(lanes.length)
        lanes.push({id:lanes.length,from,to,ux,uy,length,main,footOnly,width,offset,angle:Math.atan2(ux,uy)})
      }
    }
  }
  return lanes
}
export const lanes=buildLanes()
export function along(l:Lane,s:number,offset:number) {
  return {x:l.from.x+l.ux*s-l.uy*offset,y:l.from.y+l.uy*s+l.ux*offset}
}
export function nearby(p:Point,radius:number) {
  const all:{lane:Lane,start:number,end:number}[]=[]
  for(const lane of lanes) {
    const dx=p.x-lane.from.x,dy=p.y-lane.from.y
    const across=Math.abs(dx*lane.uy-dy*lane.ux)
    if(across>radius) continue
    const mid=dx*lane.ux+dy*lane.uy,span=Math.sqrt(radius*radius-across*across)
    const start=clamp(mid-span,0,lane.length),end=clamp(mid+span,0,lane.length)
    if(end-start>1) all.push({lane,start,end})
  }
  return all
}
export function clear(p:Point,walk:boolean) {
  if(solid(p.x,p.y,walk?.28:.48)) return false
  return !water(p.x,p.y)||Math.abs(p.x-320)<4&&(Math.abs(p.y-124)<4||walk&&Math.abs(p.y-250)<1.6)
}
