import { approach, distance } from '../../engine/core/game'
import rules from '../content/world/transit.json'
import { route, spot } from './region'
import type { Village } from './state'

export function departure(w:Village) {
  const now=w.seconds%1440
  const busy=(now>=420&&now<540)||(now>=960&&now<1080)
  const gap=busy?rules.busyHeadway:rules.headway
  const time=Math.max(rules.firstBus,Math.ceil(now/gap)*gap)
  return time>rules.lastBus?1440+rules.firstBus:time
}
export function busRoute(stops:string[],at:string,west:boolean) {
  const order=west?[...stops].reverse():stops
  return order.slice(order.indexOf(at)+1)
}
export function consume(w:Village,metres:number) {
  if(w.kind!=='easybike'||w.extras.charge<=0) return
  const was=w.extras.charge
  w.extras.charge=Math.max(0,was-metres*100/rules.rangeMetres)
  if(was>rules.warnAt&&w.extras.charge<=rules.warnAt) w.events.push({kind:'lowBattery'})
  if(!w.extras.charge) w.events.push({kind:'reserve'})
}
export function chargeTime(w:Village) {
  const local=rules.chargers.some(id=>distance(w,spot(id))<=5)
  return local?rules.chargeMinutes:rules.roadsideMinutes
}
export function recharge(w:Village) {
  if(w.kind!=='easybike'||w.extras.charge>=100||w.speed>.5) return
  w.seconds+=chargeTime(w)
  w.extras.charge=100
  w.speed=w.vx=w.vy=0
  w.events.push({kind:'charged'},{kind:'save'})
}

export function conductorAction(w:Village) {
  const trip=w.extras.trip
  if(trip?.kind!=='conductor') return ''
  const d=distance(w,spot(trip.route[0]!))
  if(!trip.called&&d<=rules.callRange) return 'callStop'
  if(d>rules.dwell||w.speed>.05) return ''
  return trip.boarded===undefined?'tickets':'signalDriver'
}
export function onBeat(w:Village) {
  const t=w.extras.trip?.boarded
  if(t===undefined) return false
  const elapsed=w.tick-t
  return Math.abs(elapsed%rules.beatTicks-rules.beatTicks/2)<=rules.tolerance
}

// The route is part of the trip save. Keep its coordinates detached from the
// live world, including when it is restored between a stop call and departure.
export function conduct(w:Village,wet:boolean) {
  const trip=w.extras.trip!
  const target=spot(trip.route[0]!)
  const via=trip.via??=route(w,target,'bus',wet)
  while(via.length&&distance(w,via[0]!)<.32) via.shift()
  const next=via[0],left=distance(w,target)
  if(!next||left<=rules.dwell) {w.speed=w.vx=w.vy=0;return}
  const d=distance(w,next)
  const aim=Math.min(rules.cruise,Math.sqrt(2*rules.brake*Math.max(.16,left-rules.dwell)))
  w.speed=approach(w.speed,aim,(w.speed>aim?rules.brake:rules.acceleration)/60)
  const speed=Math.min(w.speed,60*d)
  w.heading=Math.atan2(next.x-w.x,next.y-w.y)
  w.vx=(next.x-w.x)*speed/d;w.vy=(next.y-w.y)*speed/d
  w.x+=w.vx/60;w.y+=w.vy/60;w.walk+=speed/60
}
