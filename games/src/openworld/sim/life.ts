import { clamp, distance, random, type Point } from '../../engine/core/game'
import { day, economy, emit, gigs, hour, night, para, part, type Village, type Vehicle, type Work } from './state'
import { boatKind,extent,passable,region,solid,spot,zone } from './region'
import { monsoon } from './extras'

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
  const p=boatKind(k)?w.y>260?{x:290,y:276}:w.y<90?{x:225,y:62}:{x:w.x,y:98}:{x:w.x,y:w.y}
  enter(w,k,p)
  emit(w,'save')
  return true
}
export function standing(w:Village,n:number) {
  const id=para(w.x,w.y)
  const floor=w.stage>0?Math.floor(w.standing[id]/25)*25:0
  w.standing[id]=clamp(w.standing[id]+n,floor,100)
}
export function destination(w:Village,type:Work,from:string) {
  if(type==='ferry') return from==='char'?'ghat':'char'
  if(type==='load') return gigs.load.to[gigs.load.from.indexOf(from)]??'shed'
  if(type==='delivery'&&from==='fish') return 'pond'
  const targets=gigs[type].to.filter(id=>id!==from)
  return targets[(w.jobs+Math.floor(w.seconds/240))%targets.length]!
}
export function offer(w:Village,type:Work,from:string) {
  const to=destination(w,type,from)
  const people=type==='ferry'?2+w.jobs%3:1
  const base=economy.pay[type]*people
  return {to,people,pay:Math.round(base*(night(w)?economy.premium:1))}
}
export function start(w:Village,type:Work,from:string,price?:number) {
  if(w.job || w.extras.trip || !gigs[type].from.includes(from) || !open(w,from)&&type!=='load') return false
  if((type==='load'&&w.kind!=='foot')||(type==='fare'&&!['rickshaw','easybike','cng'].includes(w.kind))||
      (type==='ferry'&&w.kind!=='nouka')||(type==='delivery'&&w.kind==='nouka')) { emit(w,'vehicle'); return false }
  const o=offer(w,type,from), choices=gigs[type].payload
  const payload=from==='fish'?'fish':from==='pots'?'pots':choices[Math.floor(random(w)*choices.length)]!
  w.job={type,from,to:o.to,pay:price??o.pay,payload,started:w.tick,mood:100,count:o.people,spoiled:false}
  w.waypoint=o.to
  emit(w,'accepted')
  return true
}
export function advance(w:Village,n:number) {
  w.stage=n;w.tip=n*economy.tip/6
  w.waypoint=['ghat','ghat','hut','home','banyan','clerk','home'][n]!
  emit(w,'story',n);emit(w,'save')
}
export function settle(w:Village) {
  const j=w.job
  if(!j||distance(w,spot(j.to))>(j.type==='ferry'?8:4.5)) return false
  if(j.type==='ferry'&&w.kind!=='nouka'||j.type==='fare'&&!['rickshaw','easybike','cng'].includes(w.kind)||j.type==='load'&&w.kind!=='foot') {
    emit(w,'vehicle');return false
  }
  const time=(w.tick-j.started)/60, limit=gigs[j.type].seconds*(w.assists.moreTime?1.6:1)
  if(time>limit) j.mood-=20
  if(j.payload==='fish'&&time>limit*1.5) j.spoiled=true
  const bonus=j.mood>80&&j.type!=='load'?.08:0
  const amount=Math.round(j.pay*(j.spoiled?.5:1)*(1+w.tip+bonus))
  w.cash+=amount;w.jobs++
  standing(w,j.spoiled?-1:j.mood>=80?5:3)
  if(j.type==='ferry') {
    w.ferries++
    if(w.ferries>=5 && w.stage===0) advance(w,1)
  }
  w.job=null
  emit(w,'paid',amount);emit(w,'save')
  return true
}
export function complaint(w:Village) {
  if(w.trouble===0) { w.trouble=1;w.complaint=60*35 }
  else {w.trouble=Math.max(2,w.trouble);w.fine=Math.min(200,w.fine+economy.fine)}
  standing(w,-3);emit(w,'trouble')
}
export function sleep(w:Village,faint=false) {
  const old=day(w)
  w.seconds=old*1440+300
  location(w,spot('home'))
  w.kind='foot';w.energy=3;w.oil=Math.max(w.oil,50);w.ghosts=[];w.job=null;w.immune=0;w.extras.trip=null;w.extras.catchAt=-1
  if(w.trouble===1) w.trouble=0
  emit(w,faint?'faint':'morning');emit(w,'save')
}
export function traffic(w:Village) {
  const sector=zone(w.x,w.y),shift=part(w)
  const ratio=region.traffic[shift]!
  const density=sector==='bazaar'?2:sector==='fields'||sector==='char'?.15:1
  const count=w.stress?60:Math.round(ratio*10*density)
  const people=w.stress?0:Math.ceil(ratio*26*density)
  if(w.tick%60===1||sector!==w.lastZone||shift!==w.lastPart) {
    if(w.lastPart!==shift&&shift===4) emit(w,'dusk')
    w.lastZone=sector;w.lastPart=shift
    w.cars=w.cars.filter(c=>Math.abs(c.x-w.x)<80&&Math.abs(w.y-124)<60).slice(0,count)
    if(Math.abs(w.y-124)<60) for(let i=w.cars.length;i<count;i++) {
      const dir=i%2?1:-1
      const x=w.x+((i*37+w.tick)%144)-72
      if(w.cars.some(v=>v.dir===dir&&Math.abs(v.x-x)<3)||Math.abs(w.x-x)<5) continue
      w.cars.push({id:w.tick*100+i,kind:i%4?'rickshaw':'bicycle',x,y:124+dir*1.45,dir,
        speed:1.2+random(w),color:i%6,wait:0})
    }
    w.crowd=w.crowd.filter(p=>distance(w,p)<36).slice(0,people)
    for(let i=w.crowd.length;i<people;i++) {
      const x=w.x+random(w)*52-26,y=w.y+random(w)*38-19
      if(!passable(x,y,'foot')||solid(x,y,1)||Math.abs(y-124)<3||Math.hypot(w.x-x,w.y-y)<3) continue
      w.crowd.push({id:w.tick*100+i,kind:'foot',x,y,dir:random(w)*6.28,speed:.35+random(w),color:i%6,wait:0})
    }
  }
  for(const c of w.cars) {
    const lead=w.cars.some(v=>v.dir===c.dir&&(v.x-c.x)*c.dir>0&&(v.x-c.x)*c.dir<3.6)
    const yieldTo=Math.abs(w.y-c.y)<1.55 && (w.x-c.x)*c.dir>0 && (w.x-c.x)*c.dir<5
    const junction=[110,120,200,230,286,360,458].some(x=>Math.abs(x-c.x)<3)
    const speed=lead||yieldTo?0:(w.assists.slow?1.75:junction?2.3:3.6)
    c.speed=clamp(speed,c.speed-.12,c.speed+.028)
    c.x+=c.dir*c.speed/60
    if(c.x<1||c.x>extent-1) { c.dir*=-1;c.y=124+c.dir*1.45 }
  }
  for(const p of w.crowd) {
    if(w.ring>0&&distance(p,w)<5) p.dir=Math.atan2(p.x-w.x,p.y-w.y)
    const x=p.x+Math.sin(p.dir)*p.speed/60,y=p.y+Math.cos(p.dir)*p.speed/60
    if(passable(x,y,'foot')&&!solid(x,y,.4)&&Math.abs(y-124)>3) { p.x=x;p.y=y }
    else p.dir+=2.1
  }
}
