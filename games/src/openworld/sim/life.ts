import { clamp, distance, random, type Point } from '../../engine/core/game'
import { day, economy, emit, gigs, hour, night, para, type Village, type Vehicle, type Work } from './state'
import { boatKind,flooding,moorings,passable,region,solid,spot } from './region'
import { lastFerry } from './boats'
import transit from '../content/world/transit.json'
import { monsoon, weather } from './extras'
import { incident, reputation } from './community'

export function nearest(w:Village) {
  return region.spots.filter(s=>distance(w,s)<(boatKind(w.kind)?8:4.6)).sort((a,b)=>distance(w,a)-distance(w,b))[0]
}
export const parked=(w:Village)=>w.parked.find(p=>distance(p,w)<(boatKind(p.kind)?5.2:2.6)&&has(w,p.kind))
export const has=(w:Village,k:Vehicle)=>!w.extras.impounded&&(w.yard||w.owned.includes(k)||w.expiry[k]>=day(w))
export const open=(w:Village,id:string)=>!['garage','clerk','school','shop','bazaar'].includes(id)||
  (id==='shop'?hour(w)>=5&&hour(w)<22:id==='clerk'?hour(w)>=8&&hour(w)<17:hour(w)>=7&&hour(w)<19.5)
export function location(w:Village,p:Point) {
  w.x=w.oldX=p.x;w.y=w.oldY=p.y
  w.vx=w.vy=w.speed=0
}
// A season can change during a walk, or while the player is in the settings
// panel. Move only stranded actors. Boats stay in water and keep their cargo.
export function tide(w:Village) {
  const wet=monsoon(w)
  if(wet===w.extras.lastFlood) return
  w.extras.lastFlood=wet
  function safe(p:Point,kind:Vehicle) {
    if(!flooding(p.x,p.y)||passable(p.x,p.y,kind,wet)) return
    const bank=boatKind(kind)?[{x:320,y:p.y}]:
      [{x:p.x,y:266},{x:p.x,y:328},{x:286,y:p.y},{x:236,y:p.y},{x:382,y:p.y},{x:200,y:p.y}]
    return bank.filter(b=>passable(b.x,b.y,kind,wet)&&!solid(b.x,b.y,w.vehicles[kind].radius))
      .sort((a,b)=>distance(p,a)-distance(p,b))[0]
  }
  for(const p of w.parked) {
    const bank=safe(p,p.kind)
    if(bank) Object.assign(p,bank)
  }
  const bank=safe(w,w.kind)
  if(bank) {location(w,bank);emit(w,'bankChange');emit(w,'save')}
}
export function enter(w:Village,k:Vehicle,p:Point) {
  if(!has(w,k)) return false
  w.kind=k
  location(w,p)
  w.parked=w.parked.filter(v=>v.kind!==k)
  emit(w,'board')
  return true
}
export function leave(w:Village) {
  const k=w.kind
  if(k==='foot') return false
  const range=boatKind(k)?6:2
  for(let r=1;r<=range;r+=.5) for(let i=0;i<16;i++) {
    const x=w.x+r*Math.sin(i*Math.PI/8),y=w.y+r*Math.cos(i*Math.PI/8)
    if(!passable(x,y,'foot',monsoon(w))||solid(x,y,.4)) continue
    w.parked.push({kind:k,x:w.x,y:w.y})
    w.kind='foot';location(w,{x,y})
    return true
  }
  emit(w,'bank')
  return false
}
export function spend(w:Village,cost:number) {
  if(w.cash<cost) { emit(w,'poor');return false }
  w.cash-=cost; return true
}
export function garage(w:Village,k:Vehicle,buy:boolean) {
  if(w.kind!=='foot'||w.extras.impounded) return false
  if(!has(w,k)||buy&&!w.owned.includes(k)) {
    if(!spend(w,buy?economy.buy[k]:economy.rent[k])) return false
    if(buy) w.owned.push(k)
    else w.expiry[k]=day(w)
  }
  const p=boatKind(k)?moorings.reduce((a,b)=>distance(a,w)<distance(b,w)?a:b):w
  enter(w,k,p)
  emit(w,'save')
  return true
}
export function standing(w:Village,n:number) {
  reputation(w,n)
}
export function destination(w:Village,type:Work,from:string) {
  if(type==='ferry') return from==='char'?'ghat':'char'
  if(type==='load') return gigs.load.to[gigs.load.from.indexOf(from)]??'shed'
  if(type==='delivery'&&from==='fish') return 'pond'
  const district=type==='fare'?transit.fareDistricts.find(ids=>ids.includes(from)):undefined
  const targets=(district??gigs[type].to).filter(id=>id!==from)
  return targets[(w.jobs+Math.floor(w.seconds/240))%targets.length]!
}
export function offer(w:Village,type:Work,from:string) {
  const to=destination(w,type,from)
  const people=type==='ferry'?2+w.jobs%3:1
  const base=economy.pay[type]*people
  const extra=type==='fare'?Math.floor(distance(spot(from),spot(to))/100)*3:0
  const dusk=type==='ferry'&&lastFerry(w)
  return {to,people,dusk,pay:Math.round((base+extra)*(night(w)?economy.premium:1))+(dusk?transit.duskPay:0)}
}
export function start(w:Village,type:Work,from:string,price?:number) {
  if(w.job || w.extras.trip || !gigs[type].from.includes(from) || !open(w,from)&&type!=='load') return false
  if((type==='load'&&w.kind!=='foot')||(type==='fare'&&!['rickshaw','easybike','cng'].includes(w.kind))||
      (type==='ferry'&&w.kind!=='nouka')||(type==='delivery'&&w.kind==='nouka')) { emit(w,'vehicle'); return false }
  const o=offer(w,type,from), choices=gigs[type].payload
  const payload=from==='fish'?'fish':from==='pots'?'pots':choices[Math.floor(random(w)*choices.length)]!
  if(o.dusk) w.extras.lastFerry=Math.floor(w.seconds/1440)
  w.job={type,from,to:o.to,pay:price??o.pay,payload,started:w.tick,mood:100,count:o.people,spoiled:false}
  w.waypoint=o.to
  emit(w,'accepted')
  return true
}
export function advance(w:Village,n:number) {
  w.stage=n;w.tip=n*economy.tip/6
  for(const k of Object.keys(w.standing) as (keyof Village['standing'])[]) {
    w.extras.standingFloor[k]=economy.tiers.filter(t=>t<=w.standing[k]).at(-1)??0
  }
  w.waypoint=['ghat','ghat','hut','home','banyan','clerk','home'][n]!
  emit(w,'story',n);emit(w,'save')
}
export function settle(w:Village) {
  const j=w.job
  if(!j||distance(w,spot(j.to))>(j.type==='ferry'?8:4.5)) return false
  if(j.type==='ferry'&&w.kind!=='nouka'||j.type==='fare'&&!['rickshaw','easybike','cng'].includes(w.kind)||(j.type==='load'||j.escort)&&w.kind!=='foot') {
    emit(w,'vehicle');return false
  }
  const time=(w.tick-j.started)/60, limit=gigs[j.type].seconds*(w.assists.moreTime?1.6:1)
  if(time>limit&&!j.late) j.mood-=20
  if(j.payload==='fish'&&time>limit*1.5) j.spoiled=true
  const bonus=j.mood>80&&j.type!=='load'?.08:0
  const pride=w.kind==='rickshaw'?.01*Number(w.extras.coat>0)+.01*Number(w.extras.bell>0)+.01*Number(w.extras.hood>0):0
  const amount=Math.round(j.pay*(j.spoiled?.5:1)*(1+w.tip+bonus+pride))
  w.cash+=amount;w.jobs++
  standing(w,j.spoiled?-1:j.mood>=80?5:3)
  const origin=spot(j.from)
  if(para(origin.x,origin.y)!==para(w.x,w.y)) reputation(w,j.spoiled?-1:2,para(origin.x,origin.y))
  if(j.type==='ferry') {
    w.ferries++
    if(w.ferries>=5 && w.stage===0) advance(w,1)
  }
  w.job=null
  emit(w,'paid',amount);emit(w,'save')
  return true
}
export const complaint=incident
export function special(w:Village,from:string,to:string,payload:string,pay:number,escort=false) {
  if(w.job||w.extras.trip||from===to||boatKind(w.kind)||escort&&w.kind!=='foot') return
  w.job={type:'delivery',from,to,payload,pay:Math.round(pay*(night(w)?economy.premium:1)),
    mood:100,started:w.tick,count:1,spoiled:false,escort}
  w.waypoint=to
  emit(w,'accepted');emit(w,'save')
}
export function carry(w:Village) {
  const j=w.job
  if(!j) return
  if(j.payload==='paper'&&!j.wrapped&&weather(w)>=2) {
    j.rain=(j.rain??0)+1
    if(j.rain>=60*economy.wetSeconds&&!j.spoiled) {j.spoiled=true;emit(w,'lost')}
  }
  if(w.tick%60) return
  const d=distance(w,spot(j.to))
  j.closest=Math.min(j.closest??d,d)
  if(d-j.closest>economy.extraDistance) j.mood=clamp(j.mood-.8,0,100)
  if(!j.late&&w.tick-j.started>60*gigs[j.type].seconds*(w.assists.moreTime?1.6:1)) {
    j.late=true;j.mood=Math.max(0,j.mood-20);emit(w,'late')
  }
}
export function resetGuide(w:Village) {
  w.guide={x:120,y:183,step:0}
  if(w.stage!==4) return
  w.stage=3;w.tip=3*economy.tip/6;w.waypoint='home'
  emit(w,'lostGuide');emit(w,'save')
}
export function sleep(w:Village,faint=false) {
  resetGuide(w)
  w.extras.warnings=[];w.extras.bamboo=w.extras.nishi=w.extras.confusion=0
  const old=day(w)
  w.seconds=old*1440+300
  location(w,spot('home'))
  w.kind='foot';w.energy=3;w.oil=Math.max(w.oil,50);w.ghosts=[];w.job=null;w.immune=0;w.extras.trip=null;w.extras.catchAt=-1
  if(w.trouble===1) {w.trouble=0;w.extras.respondent=null;w.extras.caseZone=''}
  if(faint) w.extras.goods={rice:0,mango:0,jute:0,catch:0}
  emit(w,faint?'faint':'morning');emit(w,'save')
}
export { traffic } from './traffic'
