import { clamp, distance, type Point } from '../../engine/core/game'
import { passable, solid, streets, trails } from './region'
import { junctions } from './navigation'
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
  for(const {a,b,width,walk} of junctions([...streets,...trails])) {
    const p=node(a.x,a.y),q=node(b.x,b.y),length=distance(p,q)
    const main=p.y===124&&q.y===124
    for(const [from,to] of [[p,q],[q,p]] as const) {
      if(from.exits.some(id=>lanes[id]!.to===to)) continue
      const ux=(to.x-from.x)/length,uy=(to.y-from.y)/length
      const offset=cfg.strip*Math.max(1,Math.round(width/(4*cfg.strip)))
      from.exits.push(lanes.length)
      lanes.push({id:lanes.length,from,to,ux,uy,length,main,footOnly:walk,width,offset,angle:Math.atan2(ux,uy)})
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
  return passable(p.x,p.y,walk?'foot':'cng')
}
