import { approach, clamp, distance, type Command } from '../../engine/core/game'
import { advance, carry, complaint, enter, leave, location, nearest, open, parked, resetGuide, sleep, tide, traffic } from './life'
import { response } from './community'
import { PhysicsPort } from './physics/port'
import { boatKind, flow, passable, spot, zone } from './region'
import { consume, conductorAction } from './transit'
import transit from '../content/world/transit.json'
import { footwork } from '../content/people'
import lore from '../content/world/night.json'
import { answerCall, extraStep, monsoon, weather } from './extras'
import { day, emit, night, type Village } from './state'

export function swing(w:Village) {
  if(w.swing) return
  w.swing=19;emit(w,'swing')
  if(w.stage===4&&distance(w,w.guide)<9) { w.letterDay=day(w);resetGuide(w) }
}
export function ride(w:Village) {
  if(w.extras.trip?.kind==='conductor') {emit(w,'interact');return}
  if(w.kind!=='foot') { leave(w);return }
  const vehicle=parked(w)
  if(vehicle) enter(w,vehicle.kind,vehicle)
  else emit(w,'interact')
}
function bell(w:Village,c:Command) {
  if(c.bell&&!w.prev.bell) {
    w.beeps=w.ring>0?w.beeps+1:1
    w.ring=34;emit(w,w.beeps>=2?'double':'bell')
    if(w.job&&w.beeps>=3) w.job.mood=Math.max(0,w.job.mood-6)
    if(w.beeps===4&&w.crowd.some(p=>distance(w,p)<4)) complaint(w)
  }
  w.bell=c.bell?w.bell+1:0
  if(w.bell===36) {w.ring=60;emit(w,'long')}
  if(w.ring>0) w.ring--
}
function drive(w:Village,c:Command,physics:PhysicsPort) {
  const data=w.vehicles[w.kind], foot=w.kind==='foot',boat=boatKind(w.kind)
  let mag=Math.min(1,Math.hypot(c.x,c.y))
  const goal=Math.atan2(c.x,c.y)
  const turn=Math.atan2(Math.sin(goal-w.heading),Math.cos(goal-w.heading))
  const speed=(foot&&c.run?11:w.job?data.loaded:data.speed)/3.6
  const mass=(w.job?.payload==='bricks'?.68:1)*(weather(w)===3?.78:1)
  if(mag>.05) {
    if(foot) w.heading=goal
    else {
      const rate=data.turn*(w.assists.steer?1.5:1)*(boat?.25+Math.min(1,w.speed):1)
      w.heading+=clamp(turn,-rate/60,rate/60)
      mag*=Math.max(.3,Math.cos(turn))
    }
  }
  const battery=w.kind==='easybike'&&w.extras.charge===0?transit.reserveSpeed:1
  const target=mag*speed*mass*battery*(foot?1:1-w.wear*.002)
  const prev=w.speed
  const braking=w.speed>target
  const response=foot?(braking?footwork.stop:footwork.start):1
  w.speed=approach(w.speed,target,(braking?data.brake:data.accel*mass)*response/60)
  if(!foot&&w.job&&prev-w.speed>.075&&prev>2) w.job.mood=Math.max(0,w.job.mood-.12)
  const traction=foot?footwork.grip:data.grip*(weather(w)>1?.29:.42)
  w.vx+=(Math.sin(w.heading)*w.speed-w.vx)*traction
  w.vy+=(Math.cos(w.heading)*w.speed-w.vy)*traction
  const current=boat?flow(w.x,w.y):{x:0,y:0}
  const next=physics.move(w,{x:w.vx+current.x,y:w.vy+current.y},data.radius,boat?[]:w.cars)
  let bump=next.bump
  const wet=monsoon(w)
  if(passable(next.x,w.y,w.kind,wet)) w.x=next.x
  else {bump=true; w.vx=0}
  if(passable(w.x,next.y,w.kind,wet)&&!(w.extras.bamboo>0&&Math.abs(w.x-150)<7&&Math.abs(next.y-302)<.55)) w.y=next.y
  else {bump=true; w.vy=0}
  const metres=Math.hypot(w.x-w.oldX,w.y-w.oldY)
  w.walk+=metres
  consume(w,metres)
  if(w.bump>0) w.bump--
  const pedestrian=!foot&&!boat&&w.speed>1.25&&w.crowd.find(p=>distance(p,w)<.85)
  if((bump||pedestrian)&&!w.bump&&w.speed>.85) {
    if(!foot) w.wear=Math.min(100,w.wear+3)
    if(pedestrian) { complaint(w);pedestrian.dir=Math.atan2(pedestrian.x-w.x,pedestrian.y-w.y) }
    else if(!foot&&!boat&&w.cars.some(v=>distance(w,v)<(v.kind==='bus'?5.8:2.5))) complaint(w,true)
    if(w.job) {
      w.job.mood=Math.max(0,w.job.mood-17)
      if(w.job.payload==='pots'&&w.speed>2.1) w.job.spoiled=true
    }
    w.speed*=.35;w.bump=65;emit(w,'bump')
  }
}
function guide(w:Village) {
  if(w.stage===3 && day(w)>w.letterDay && w.kind==='foot' && distance(w,spot('home'))<6) {
    resetGuide(w);advance(w,4)
  }
  if(w.stage!==4) return
  const g=w.guide,next=lore.guidePath[g.step]
  if(!next) return
  if(distance(w,g)>lore.waitDistance||w.kind!=='foot') {
    if(w.tick%600===0) emit(w,'guideWait')
    return
  }
  g.x=approach(g.x,next[0]!,lore.pace/60);g.y=approach(g.y,next[1]!,lore.pace/60)
  if(g.x===next[0]&&g.y===next[1]) {
    g.step++
    if(g.step===lore.guidePath.length) emit(w,'hollow')
    emit(w,'save')
  }
}
function spirits(w:Village) {
  if(!night(w)) {
    if(w.stage===4) resetGuide(w)
    w.ghosts.length=0;return
  }
  w.oil=Math.max(0,w.oil-100/(lore.oilMinutes*3600))
  guide(w)
  if(w.immune>0) w.immune--
  const habitat=zone(w.x,w.y)
  if(!w.ghosts.length||w.tick%600===0) {
    w.ghosts=w.ghosts.filter(g=>!g.gone&&distance(g,w)<24)
    const spawn=(kind:string,x:number,y:number)=>{
      if(!w.ghosts.some(g=>g.kind===kind)) w.ghosts.push({kind,x,y,age:0,gone:false})
    }
    if(habitat==='beel'||habitat==='river') spawn('aleya',w.x+5,w.y-6)
    if(['fields','grove','banyan','bandh'].includes(habitat)) spawn('drifter',w.x+8,w.y+4)
    if(w.job?.payload==='fish') spawn('thief',w.x+7,w.y-5)
  }
  for(const s of w.ghosts) {
    if(s.gone) continue
    const d=distance(w,s)
    if(++s.age===1) emit(w,s.kind)
    if(s.kind==='aleya') {
      if(d<1.2 && boatKind(w.kind)&&!w.immune) { w.energy--;w.immune=90;s.gone=true;emit(w,'hurt') }
      continue
    }
    if(s.age<30) continue
    if(w.swing>4&&d<2.5) { s.gone=true;emit(w,'banish');continue }
    if(s.kind==='thief' && (w.job?.payload!=='fish'||w.oil>0&&d<lore.protection)) continue
    if(d<.75 && !w.immune) {
      if(s.kind==='thief') { if(w.job) w.job.spoiled=true;emit(w,'stolen') }
      else {w.energy--;w.immune=90;emit(w,'hurt')}
      s.gone=true;continue
    }
    if(s.kind==='drifter'&&((w.stage===4&&distance(w,w.guide)<lore.refuge)||nearest(w))) continue
    const delta=(s.kind==='thief'?2.2:1.1)/Math.max(d,.01)/60
    s.x+=(w.x-s.x)*delta; s.y+=(w.y-s.y)*delta
  }
  if(w.energy<=0) sleep(w,true)
}
export function storyAction(w:Village,id:string) {
  if(nearest(w)?.id!==id) return
  if(w.stage===1&&id==='ghat'&&night(w)&&w.kind==='nouka') advance(w,2)
  else if(w.stage===2&&id==='hut'&&night(w)) { w.letterDay=day(w);advance(w,3) }
  else if(w.stage===4&&id==='banyan'&&night(w)&&w.guide.step===lore.guidePath.length) advance(w,5)
  else if(w.stage===5&&id==='clerk'&&open(w,id)) advance(w,6)
  else emit(w,'story',w.stage)
}
export function step(w:Village,c:Command,physics:PhysicsPort) {
  w.tick++;w.seconds+=1/60
  tide(w)
  w.oldX=w.x;w.oldY=w.y
  if(w.swing>0) w.swing--
  if(c.use&&!w.prev.use) ride(w)
  if(c.act&&!w.prev.act&&!answerCall(w)) {
    if(conductorAction(w)) emit(w,'interact')
    else if(night(w)&&w.ghosts.some(s=>!s.gone&&distance(w,s)<3)) swing(w)
    else if(nearest(w)||parked(w)||boatKind(w.kind)||w.extras.trip) emit(w,'interact')
    else if(night(w)) swing(w)
    else if(w.kind!=='foot') leave(w)
    else emit(w,'interact')
  }
  if(c.jump&&!w.prev.jump) swing(w)
  if(c.drop&&!w.prev.drop&&w.job?.payload==='fish') {
    w.ghosts=w.ghosts.filter(s=>s.kind!=='thief')
    w.job.pay=Math.round(w.job.pay*.8);w.job.payload='basket'
  }
  bell(w,c);traffic(w)
  if(w.extras.trip?.kind!=='conductor') drive(w,c,physics)
  carry(w);response(w);spirits(w);extraStep(w)
  if(w.tick%1800===0) emit(w,'save')
  w.prev={...c}
}
export function teleport(w:Village,x:number,y:number) { location(w,{x,y}) }
