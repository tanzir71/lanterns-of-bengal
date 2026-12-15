import { approach, distance } from '../../engine/core/game'
import rules from '../content/trouble.json'
import { boatKind, zone } from './region'
import { economy, emit, para, type Village } from './state'

export const limits=rules
export function reputation(w:Village,n:number,origin:keyof Village['standing']=para(w.x,w.y)) {
  w.standing[origin]=Math.min(100,Math.max(w.extras.standingFloor[origin],w.standing[origin]+n))
}
export function localPrice(w:Village,cost:number) {
  const score=w.standing[para(w.x,w.y)]
  return Math.round(cost*(score>=80?.8:score>=50?.9:1))
}
export function incident(w:Village,collision=false) {
  const area=zone(w.x,w.y)
  const max=rules.ceiling[area as keyof typeof rules.ceiling]??2
  const e=w.extras
  if(w.trouble<2) {
    w.trouble=collision||w.trouble===1?Math.min(2,max):1
    e.caseZone=area
    e.respondent={x:w.x+1.6,y:w.y+1.8,goalX:w.x,goalY:w.y}
    e.trafficCase=0
  }
  w.complaint=60*rules.complaintSeconds
  if(w.trouble>=2) w.fine=Math.min(rules.maxFine,w.fine+economy.fine)
  reputation(w,-3)
  emit(w,'trouble')
}
export function resolve(w:Village,work=false) {
  const e=w.extras
  if(work) {
    w.seconds+=rules.workMinutes
    w.fine=Math.max(0,w.fine-rules.communityCredit)
  } else {
    const amount=Math.min(w.cash,w.fine)
    w.cash-=amount;w.fine-=amount
  }
  if(w.fine) {emit(w,'save');return}
  if(w.trouble===1) reputation(w,1)
  w.trouble=0;w.complaint=0;e.trafficCase=0;e.impounded=false;e.caseZone='';e.respondent=null
  emit(w,'save')
}
export function response(w:Village) {
  if(!w.trouble) return
  const e=w.extras,r=e.respondent
  if(r) {
    r.x=approach(r.x,r.goalX,.025);r.y=approach(r.y,r.goalY,.025)
  }
  if(w.trouble===1) {
    if(--w.complaint<=0) {w.trouble=0;e.respondent=null;e.caseZone=''}
    return
  }
  if(w.trouble===4||w.speed<rules.pullOver||w.kind==='foot'||boatKind(w.kind)) return
  if(r&&distance(w,r)<rules.localRadius) return
  const here=zone(w.x,w.y) as keyof typeof rules.ceiling
  const limit=rules.ceiling[here]??2
  if(limit<3) return
  e.trafficCase++
  if(w.trouble===2&&e.trafficCase>=60*rules.arbitrationSeconds) {
    w.trouble=3;emit(w,'arbitration');w.waypoint=w.x<576?'clerk':'union'
  }
  if(e.trafficCase>=60*rules.impoundSeconds&&limit>=4) {
    w.trouble=4;w.fine=rules.maxFine;e.impounded=true
    w.parked.push({kind:w.kind,x:715,y:129});w.kind='foot';w.speed=w.vx=w.vy=0
    e.trip=null;w.job=null;w.waypoint='repair';emit(w,'impound');emit(w,'save')
  }
}
