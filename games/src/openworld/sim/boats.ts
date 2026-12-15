import { clamp, distance, type Point } from '../../engine/core/game'
import transit from '../content/world/transit.json'
import { moorings, passable, route } from './region'
import type { Village } from './state'

type Service=typeof transit.riverServices[number]
function journey(s:Service) {
  const from=moorings.find(m=>m.id===s.from)!,to=moorings.find(m=>m.id===s.to)!
  const path=route(from,to,s.kind,s.to==='flood')
  let total=0
  const legs=path.slice(1).map((b,i)=>{
    const a=path[i]!,start=total,len=distance(a,b)
    total+=len
    return {a,b,start,len}
  })
  return {legs,duration:total/s.speed}
}
const crossings=new Map<Service,ReturnType<typeof journey>>()
export const lastFerry=(w:Village)=>w.seconds%1440>=transit.duskStart&&w.seconds%1440<transit.duskEnd&&
  w.extras.lastFerry!==Math.floor(w.seconds/1440)

// Each service can be sampled from the clock alone, including after a sleep,
// train ride or restored save. The return trip uses the opposite bank of the lane.
export function riverTraffic(w:Village,wet:boolean) {
  const boats:(Point & {kind:'nouka'|'engineboat'|'launch',angle:number,color:number,under:boolean})[]=[]
  if(w.y>210&&(!wet||w.x>500)) return boats
  for(const [i,s] of transit.riverServices.entries()) {
    const now=w.seconds%1440
    if(now<s.start||now>=s.end||s.to==='flood'&&!wet) continue
    if(!crossings.has(s)) crossings.set(s,journey(s))
    const {legs,duration}=crossings.get(s)!
    const half=duration+s.rest,t=(now-s.start+s.offset)%(2*half)
    const dir=t<half?1:-1
    const travelled=clamp(t%half-s.rest,0,duration)
    const length=(dir===1?travelled:duration-travelled)*s.speed
    const leg=legs.find(l=>l.start+l.len>=length)??legs.at(-1)
    if(!leg||leg.len<.01) continue
    const ux=(leg.b.x-leg.a.x)/leg.len,uy=(leg.b.y-leg.a.y)/leg.len
    const x=leg.a.x+(length-leg.start)*ux,y=leg.a.y+(length-leg.start)*uy
    if(Math.abs(w.x-x)>136||Math.abs(w.y-y)>136) continue
    let side=s.side*dir
    if(!passable(x-side*uy,y+side*ux,s.kind,wet)) side=0
    const px=x-side*uy,py=y+side*ux
    const under=Math.abs(px-320)<3.5&&(Math.abs(py-124)<4||Math.abs(py-250)<1.5)
    boats.push({x:px,y:py,angle:Math.atan2(dir*ux,dir*uy),under,color:i%6,kind:s.kind as 'nouka'|'engineboat'|'launch'})
  }
  return boats
}
