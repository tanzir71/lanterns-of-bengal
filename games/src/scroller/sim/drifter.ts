import { clamp } from '../../engine/core/game'
import { drift, swingArc } from '../content/encounters'
import { base } from '../content/routes'
import { emit, radius, type Walk } from './world'

export type Spirit = Walk['spirits'][number]
export const sheltered=(w:Walk,x:number)=>w.lamps.some(l=>l.lit&&Math.abs(x-l.x)<drift.refuge)

export function disperse(w:Walk,s:Spirit) {
  s.gone=true
  s.fade=drift.dissolve
  emit(w,'banish',s.x,s.y)
}

// Keep the hem above the path, even when the boy jumps. Anticipate the
// next riser just before the robe reaches it, easing back down on the far side.
function pathHeight(w:Walk,x:number) {
  let rise=0
  for(const g of w.ground) {
    if(g.one||g.y>=base) continue
    const distance=Math.max(0,g.x-x,x-g.x-g.w)
    if(distance>62) continue
    const k=clamp(1-(distance-20)/42,0,1)
    rise=Math.max(rise,(base-g.y)*k*k*(3-2*k))
  }
  return base-rise
}

// A harmless teaching pass skims the path too. A drifter who has
// lost the boy turns at the lamplight, then patrols before approaching again.
export function driftTick(w:Walk,s:Spirit,active:boolean) {
  const t=(w.tick+s.at*93)/120, dx=w.x-s.x, dist=Math.abs(dx)
  const safe=s.safe||w.progress.mode==='calm'
  if(!s.warning&&dist<drift.notice+145) emit(w,s.kind,s.x,s.y)
  if(s.warning) s.warning++
  if(s.warning&&active&&dist<=swingArc.reach&&dx*w.face<=18&&Math.abs(w.y-58-s.y)<108) {
    disperse(w,s)
    w.feedback=16
    if(!w.reduce) w.freeze=7
    return false
  }
  const repel=w.raised&&dist<radius(w)
  const hiding=dist<drift.notice&&sheltered(w,w.x)
  const ready=s.warning>drift.react
  if(s.retreat) s.retreat--
  if(repel&&!safe) { s.retreat=drift.withdraw; s.dir=-Math.sign(dx||w.face) }
  const seek=ready&&!safe&&!s.retreat&&!hiding&&dist<drift.notice&&Math.abs(w.x-s.home)<375
  if(!s.dir) s.dir=s.at%2?1:-1
  if(seek) s.dir=Math.sign(dx)||s.dir
  else if(!s.retreat) {
    if(s.x>=s.home+drift.span) s.dir=-1
    if(s.x<=s.home-drift.span) s.dir=1
  }
  const speed=s.retreat?drift.retreatSpeed:seek?drift.pursueSpeed:drift.idleSpeed
  const next=s.x+s.dir*speed/120
  if(!safe&&sheltered(w,next)&&!sheltered(w,s.x)) {
    s.dir=-s.dir
    s.retreat=drift.withdraw
  } else s.x=next
  const height=s.safe?drift.lessonHeight:drift.height
  const bob=w.reduce?0:Math.sin(t*2.65)*drift.bob
  s.y=pathHeight(w,s.x)-height/2-drift.clearance+bob
  if(!seek||dist>drift.reach||Math.abs(w.y-58-s.y)>62||w.invuln) return false
  s.retreat=drift.withdraw
  s.dir=-Math.sign(dx||w.face)
  return true
}
