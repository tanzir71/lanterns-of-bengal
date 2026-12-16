import { approach, clamp, type Command } from '../../engine/core/game'
import { crossing } from '../content/encounters'
import { base, width } from '../content/routes'
import { areaAt, blocked, emit, feet, loseCargo, puzzleGate, wake, type Ground, type Walk } from './world'

const overlaps = (x:number,g:Ground) => x+12>g.x && x-12<g.x+g.w
export function bank(w:Walk) {
  const boat=feet(w)
  if (boat?.tile!=='boat') return 0
  return boat.x<=boat.origin+96 ? -1 : boat.x+boat.w>=boat.origin+444 ? 1 : 0
}
export function disembark(w:Walk) {
  const side=bank(w), g=feet(w)
  if (!g || !side) return
  w.shoreFrom=w.x
  w.shoreTo=g.origin+(side<0?62:478)
  w.shore=Math.round(120*crossing.seconds)
  w.rider=-1; w.face=side
  w.docked=w.coyote=w.jump=w.rx=w.ry=w.dy=w.dx=0
  emit(w,'step')
}
function moving(w:Walk,c:Command) {
  for(const g of w.ground) {
    if (Math.abs(w.x-g.origin)>width*2) continue
    const before=g.x, carrying=g===feet(w)
    if(g.tile==='platform') g.x=g.origin+210+Math.round(Math.sin(w.tick/96)*72)
    if(g.tile==='boat') {
      if(carrying) {
        const speed=c.x*w.feel.boat+(c.x || g.x>g.origin+96 && g.x+g.w<g.origin+444?w.feel.current:0)
        g.x=clamp(g.x+speed/120,g.origin+90,g.origin+450-g.w)
      } else if(w.rider>=0) g.x=approach(g.x,g.origin+(w.x<g.x?90:450-g.w),1.4)
    }
    if(g.tile==='cart') {
      if(carrying) g.x=Math.min(g.x+1.85,g.origin+width-g.w)
      else if(w.x<g.origin) g.x=g.origin+90
    }
    if(carrying) {
      w.x+=g.x-before
      if(g.tile==='boat') {
        if(c.x) w.face=Math.sign(c.x)
        // Take a few steps along the moving deck toward the shore. Walk
        // only when steering, and keep the planted foot on the final board.
        const from=w.x
        const dx=c.x*crossing.approach/120
        const margin=crossing.dock
        const target=clamp(from+dx,g.x+margin,g.x+g.w-margin)
        w.x=approach(from,target,crossing.approach/120)
        w.walk+=Math.abs(w.x-from)
        w.dx=0
      }
    }
  }
}
export function travel(w: Walk,c: Command) {
  const f=w.feel
  if(!w.shore) moving(w,c)
  const side=bank(w)
  if(side&&c.x*side>.3) w.docked++
  else w.docked=0
  if(side&&(w.docked>=15||c.jump&&!w.prev.jump)) disembark(w)
  if(w.shore>0) {
    const t=1-(--w.shore)/Math.round(120*crossing.seconds)
    w.x=w.shoreFrom+(w.shoreTo-w.shoreFrom)*t
    w.y=base-4*t*(1-t)*crossing.launch
    if(!w.shore) {
      w.rider=w.ground.findIndex(g=>g.tile!=='boat'&&g.y===base&&overlaps(w.x,g))
      w.land=11; w.dx=c.x*f.speed; w.fallStart=base
      emit(w,'land')
    }
    return
  }
  const ride=feet(w), onBoat=ride?.tile==='boat'
  if(c.jump&&!w.prev.jump) w.jump=Math.round(f.buffer*120)
  if(w.rope>0) {
    const u=1-w.rope/100
    const pivot=Math.floor(w.ropeX/width)*width+210
    const reach=Math.hypot(pivot-w.ropeX,205)
    const arc=-Math.atan2(pivot-w.ropeX,205)*Math.cos(Math.PI*u)
    w.x=pivot+reach*Math.sin(arc)
    w.y=base-205+reach*Math.cos(arc)-Math.sin(Math.PI*u)*43
    if(--w.rope===0 || (c.jump&&!w.prev.jump)) {w.rope=0; w.dx=f.speed; w.dy=-130; w.jump=0}
    return
  }
  if(onBoat) {w.jump=w.coyote=w.ry=w.dy=0; w.wet=false; return}
  if(ride) w.coyote=Math.round(f.coyote*120)
  else if (w.coyote>0) w.coyote--
  const area=areaAt(w)
  w.wet=ride?.tile==='marsh'&&w.y>base
  if(w.wet&&w.route.item==='letter') loseCargo(w)
  const desired=c.x*f.speed*(w.cargo && w.route.id!=='yard' && w.route.id!=='path'?f.carry:1)*(w.wet?.63:1)
  const accel=!ride?f.air:!desired?f.brake:desired*w.dx<0?f.turn:f.accel
  if(!onBoat) w.dx=approach(w.dx,desired,accel/120)
  if(Math.abs(c.x)>.05) w.face=Math.sign(c.x)
  if(w.jump>0 && w.coyote>0 && !onBoat) {
    w.dy=-2*f.height/f.apex
    w.hold=0; w.cut=false; w.jump=w.coyote=0; w.rider=-1
    emit(w,'jump')
  }
  if(w.jump>0) w.jump--
  if (w.dy<0 && !w.cut && w.hold>=f.hold*120 && !c.jump) { w.dy*=.5; w.cut=true }
  w.hold++
  const gravity=w.dy<0?2*f.height/(f.apex*f.apex):f.fall
  w.dy=Math.min(f.terminal,w.dy+gravity*(c.jump&&Math.abs(w.dy)<f.hang?.5:1)/120)
  w.rx+=w.dx/120; w.ry+=w.dy/120
  const dx=Math.round(w.rx), dy=Math.round(w.ry)
  w.rx-=dx; w.ry-=dy
  let nx=clamp(w.x+dx,14,blocked(w)?puzzleGate-18:w.gate?w.length-12:1210)
  const near=w.ground.filter(g=>Math.abs(g.area-area)<=1)
  for(const g of near) {
    if(g.one || !overlaps(nx,g) || w.y<=g.y || overlaps(w.x,g)) continue
    if(ride && w.y-g.y<=f.step || w.dy<0 && w.y-g.y<=f.corner) { w.y=g.y; continue }
    nx=dx>0?g.x-12:g.x+g.w+12
    w.dx=w.rx=0
  }
  w.walk+=Math.abs(nx-w.x); w.x=nx
  const previous=w.y
  w.y+=dy; w.rider=-1
  if(w.dy>=0) for(const g of near) {
    if(!overlaps(nx,g)||previous>g.y+.01||w.y<g.y) continue
    w.rider=w.ground.indexOf(g)
    w.y=g.y; w.ry=w.dy=0
  }
  if(w.rider>=0) {
    if(!ride) {
      if(w.y-w.fallStart>60 && w.route.item==='pots') loseCargo(w)
      w.land=13; emit(w,'land')
    }
    w.fallStart=w.y
    if(!['boat','cart','platform'].includes(feet(w)!.tile)&&w.y<=base) {
      if(++w.safeTicks>36) {
        const g=feet(w)!
        w.safeX=clamp(w.x,g.x+12,g.x+g.w-12); w.safeY=g.y
      }
    } else w.safeTicks=0
    if(!onBoat&&Math.floor(w.walk/56)!==Math.floor((w.walk-Math.abs(w.x-w.oldX))/56)) emit(w,'step')
  } else w.safeTicks=0
  if(w.y>base+105) wake(w,true)
}
