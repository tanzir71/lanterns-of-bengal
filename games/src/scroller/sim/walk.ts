import { approach, clamp, type Command } from '../../engine/core/game'
import { base, width } from '../content/routes'
import { areaAt, blocked, emit, feet, loseCargo, moveTo, puzzleGate, radius, wake, wickAt, type Walk } from './world'
import { bank, disembark, travel } from './move'
import { driftTick, disperse, sheltered as safe } from './drifter'
import { swingArc } from '../content/encounters'

export function withinReach(w:Walk) {
  return w.spirits.some(s=>!s.gone&&s.warning>0&&['drifter','thief','caller'].includes(s.kind)&&
    (s.kind!=='caller'||s.chase)&&Math.abs(s.x-w.x)<swingArc.reach&&
    ((s.x-w.x)*w.face>=-18||Math.abs(w.dx)<20)&&Math.abs(s.y-(w.y-56))<106)
}

export function action(w:Walk) {
  const area=areaAt(w), lamp=w.lamps[area]!
  if(w.dropAt>=0&&Math.abs(w.dropAt-w.x)<60&&Math.abs(w.dropY-w.y)<80) return 'pick'
  if(w.x>=w.end-60) return 'deliver'
  if(!w.gate&&w.x>=1130) return 'open'
  if(blocked(w)&&wickAt(w)!==undefined) return 'kindle'
  if(bank(w)) return 'ashore'
  if(!lamp.lit && Math.abs(w.x-lamp.x)<=72) return 'light'
  if(w.route.chunks[area]==='rope' && w.x-area*width>54 && w.x-area*width<180) return 'rope'
  return 'swing'
}
export function goals(w:Walk) {
  return (w.pickups.every(p=>p.kind!=='jar'||p.got)?1:0) | (w.progress.out?0:2) | (w.lamps.every(l=>l.lit)?4:0)
}
function deliver(w:Walk) {
  const p=w.progress
  if(w.dropAt>=0) { emit(w,'missing'); return }
  if(w.route.item==='child'&&Math.abs(w.x-w.child)>radius(w)) { emit(w,'waitChild');return }
  w.finish=true
  if(w.route.id==='yard'||w.route.id==='path'||w.route.id==='endless') return
  p.wicks[p.current]=(p.wicks[p.current]??0)|goals(w)
  if(p.current<15) p.unlocked=Math.min(14,Math.max(p.unlocked,p.current+1))
  if(p.current===14) p.finished=true
  emit(w,'deliver')
}
function startAction(w:Walk) {
  const kind=action(w)
  if(w.swing||w.rope||w.shore) return
  w.action=0
  switch(kind) {
    case 'deliver': return deliver(w)
    case 'kindle': {
      if(wickAt(w)!==w.order[w.wicksLit]) { emit(w,'wrong'); return }
      w.wicksLit++
      emit(w,'lamp')
      if(!blocked(w)) emit(w,'opened')
      return
    }
    case 'open': w.gate=true; emit(w,'open'); return
    case 'ashore': disembark(w); return
    case 'light': {
      const lamp=w.lamps[areaAt(w)]!
      lamp.lit=true; w.progress.lit.push(lamp.area); w.oil=100
      emit(w,'lamp',lamp.x,lamp.y-96); return
    }
    case 'rope':
      w.rope=100; w.ropeX=w.x; w.rider=-1; emit(w,'jump'); return
    case 'pick':
      w.cargo=true;w.dropAt=-1;w.progress.lost=false
      delete w.progress.parcelLamp
      emit(w,'save');return
    case 'swing':
      if(w.cargo && w.route.item==='pots') { emit(w,'hands'); return }
      // When standing still, help a last-second tap face the closest threat.
      if(Math.abs(w.dx)<20) {
        let best=swingArc.reach
        for(const s of w.spirits) {
          const dx=s.x-w.x
          if(s.gone||!s.warning||!['drifter','thief','caller'].includes(s.kind)||Math.abs(dx)>=best||
            (s.kind==='caller'&&!s.chase)||Math.abs(s.y-(w.y-56))>=106) continue
          best=Math.abs(dx);w.face=Math.sign(dx)||w.face
        }
      }
      w.swing=1; emit(w,'swing'); return
  }
}
export function struck(w:Walk,dir:number) {
  if(w.invuln>0||safe(w,w.x)) return
  w.oil=Math.max(w.progress.mode==='calm'?25:0,w.oil-25)
  w.invuln=Math.round(w.feel.safety*120); w.dx=dir*230; w.dy=-120; w.rider=-1
  w.feedback=30; if(!w.reduce) w.freeze=11
  if(w.route.item==='child') w.child-=dir*36
  emit(w,'hurt')
}
function ghosts(w:Walk) {
  const active=w.swing>=w.feel.windup*120&&w.swing<=(w.feel.windup+w.feel.swing)*120
  for(const s of w.spirits) {
    if(s.gone) { if(s.fade>0) s.fade--;continue }
    if(s.kind==='drifter') {
      if(driftTick(w,s,active)) struck(w,Math.sign(w.x-s.x)||-w.face)
      continue
    }
    const d=w.x-s.x, dist=Math.abs(d), dir=Math.sign(d)
    if(dist>560&&!s.chase&&!(s.kind==='thief'&&w.dropAt>=0&&Math.abs(w.dropAt-s.x)<300)) continue
    if(s.kind==='guide') {
      if(dist<250) s.x+=.92
      s.y=base-56
      continue
    }
    if(!s.warning) emit(w,s.kind,s.x,s.y)
    s.warning++
    if(s.safe) {
      if(s.kind==='thief') {
        s.x=s.home+Math.sin(s.warning/147)*107
        s.y=base-76
      }
      if(s.kind==='caller'&&[1,96,191].includes(s.warning)) emit(w,'call',s.x,s.y)
      continue
    }
    if(s.kind==='aleya') {
      if(dist<42 && feet(w)?.tile!=='boat' && w.y>=base+10) wake(w,true)
      continue
    }
    if(s.kind==='bamboo') {
      if(dist<35 && w.y>base-96 && s.warning>60) {
        struck(w,dir); s.gone=true; emit(w,'spring')
      }
      continue
    }
    if(s.kind==='caller'&&!s.chase) {
      if(s.dir===0) {
        if(dist>250 || Math.abs(w.dx)<30) continue
        s.dir=Math.sign(w.dx); s.warning=1; s.x=w.x-s.dir*140
      }
      if(s.warning%95===1) emit(w,'call',s.x,s.y)
      if(s.warning>=191) { s.gone=true;emit(w,'callsOver');continue }
      if(s.dir*w.dx<5 && w.progress.mode!=='calm') s.chase=true
      else continue
    }
    if(s.kind==='thief') {
      if(w.route.item!=='fish'||(!w.cargo&&w.dropAt<0)) continue
      const tx=w.cargo?w.x:w.dropAt,ty=w.cargo?w.y-56:w.dropY-18
      if(!w.cargo&&safe(w,tx)) {
        if(++s.grab>120) s.gone=true
        continue
      }
      if(s.warning>=60&&Math.abs(tx-s.x)<135&&Math.abs(ty-s.y)<95) {
        if(s.grab===0) emit(w,'glint',tx,ty)
        if(++s.grab>=72&&!safe(w,tx)) {
          // A swing on the last glint frame still interrupts the grab.
          if(active&&dist<swingArc.reach&&d*w.face<=18) disperse(w,s)
          else { w.cargo=true;loseCargo(w) }
          s.gone=true;continue
        }
      } else s.grab=0
      if(!w.cargo&&s.warning>=60) {
        if(active&&dist<swingArc.reach&&d*w.face<=18) disperse(w,s)
        else {s.x=approach(s.x,tx,1.18);s.y=approach(s.y,ty,.45)}
        continue
      }
    }
    if(active && dist<swingArc.reach && d*w.face<=18 && Math.abs(s.y-(w.y-56))<106) {
      disperse(w,s); w.feedback=16; if(!w.reduce) w.freeze=7
      continue
    }
    if(s.warning<60) continue
    if(w.raised && dist<radius(w)) { s.x=approach(s.x,s.home,1); continue }
    const tx=dist>440||w.progress.mode==='calm'?s.home:w.x
    const next=approach(s.x,tx,s.chase?1.7:s.kind==='thief'?1.18:.5)
    s.y=approach(s.y,w.y-54,.45)
    if(!safe(w,next)) s.x=next
    else if(s.chase) s.gone=true
    if(dist<35&&Math.abs(w.y-54-s.y)<60&&s.kind!=='thief') struck(w,dir||-w.face)
  }
}
export function tick(w:Walk,c:Command) {
  w.events.length=0
  if(w.finish) return
  if(w.freeze>0) {
    // A thumb tap during hit-stop belongs to the first available frame.
    if(c.jump&&!w.prev.jump) w.jump=Math.round(w.feel.buffer*120)
    if(c.act&&!w.prev.act||c.use&&!w.prev.use) w.action=Math.round(w.feel.buffer*120)
    w.prev={...c}
    w.freeze--
    return
  }
  w.tick++
  w.oldX=w.x; w.oldY=w.y
  if(w.invuln>0) w.invuln--
  if(w.feedback>0) w.feedback--
  if(w.land>0) w.land--
  if(c.act&&!w.prev.act || c.use&&!w.prev.use) w.action=Math.round(w.feel.buffer*120)
  if(w.action>0) { w.action--; startAction(w) }
  if(w.finish) return
  if(c.drop&&!w.prev.drop) {
    if(w.route.item==='oil' && w.cargo) { loseCargo(w); w.oil=Math.min(100,w.oil+25) }
    else if(w.cargo && w.route.item!=='child') {
      if(!feet(w)||!safe(w,w.x)||w.y>base||['cart','boat','platform'].includes(feet(w)!.tile)) emit(w,'needLamp')
      else {
        const safeLamp=w.lamps.find(l=>l.lit&&Math.abs(w.x-l.x)<120)!
        w.cargo=false; w.dropAt=w.x; w.dropY=w.y
        w.progress.parcelLamp=safeLamp.area
        emit(w,'save')
      }
    } else if(action(w)==='pick') startAction(w)
  }
  const recovery=w.progress.unlocked>=9?.06:w.feel.recovery
  if(w.swing && ++w.swing>(w.feel.windup+w.feel.swing+recovery)*120) w.swing=0
  w.raise=c.act?w.raise+1:0
  w.raised=w.progress.unlocked>=6&&w.raise>32&&w.raise<=272
  const mode=w.progress.mode
  w.oil=clamp(w.oil-((w.raised?8:0)+(mode==='dark'?.65:0))/120,mode==='calm'?25:0,100)
  travel(w,c)
  if(w.route.item==='child') {
    const nearChild=Math.abs(w.x-w.child)<=radius(w)
    if(nearChild) w.child=approach(w.child,w.x-w.face*52,1.55)
    else if(Math.abs(w.oldX-w.child)<=radius(w)||w.tick%720===0) emit(w,'waitChild')
  }
  const lamp=w.lamps[areaAt(w)]!
  if(lamp.lit&&Math.abs(w.x-lamp.x)<50&&feet(w)) {
    if(w.progress.checkpoint!==lamp.area) {
      w.progress.checkpoint=lamp.area
      emit(w,'save')
    }
    if(w.progress.out&&w.invuln>0) w.oil=Math.max(w.oil,50)
    else w.oil=100
  }
  for(const p of w.pickups) {
    if(p.got || Math.abs(p.x-w.x)>36 || Math.abs(p.y-(w.y-58))>66) continue
    p.got=true; p.taken=w.tick
    if(p.kind==='can') w.oil=Math.min(100,w.oil+25)
    if(p.kind==='jar') {
      w.progress.jars.push(p.area)
      const key=w.route.id+'/'+p.area
      if(!w.progress.collected.includes(key)) w.progress.collected.push(key)
    }
    if(p.kind==='memory') w.progress.memories.push(w.progress.current)
    emit(w,p.kind,p.x,p.y)
  }
  ghosts(w)
  if(w.oil<=0) wake(w,false)
  w.prev={...c}
}
export function teleport(w: Walk,x:number,y:number) {
  moveTo(w,clamp(x,14,w.length-14),y)
  if(w.x>1210) w.gate=true
  if(w.x>=puzzleGate) w.wicksLit=w.order.length
}
