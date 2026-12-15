import { distance, random, type Point } from '../../engine/core/game'
import settings from '../content/islands.json'
import lore from '../content/world/night.json'
import prices from '../content/economy.json'
import { boatKind, spot, zone } from './region'
import transit from '../content/world/transit.json'
import { conduct, conductorAction, onBeat } from './transit'
import type { Village,Vehicle } from './state'

export type Goods=keyof typeof settings.goods
export type Contract='courier'|'conductor'|'driver'|'launch'|'civic'|'return'|'rush'
type Run={kind:Contract,route:string[],pay:number,started:number,group:number,vehicle:Vehicle,passengers:number,via?:Point[],called?:boolean,boarded?:number}
export function additions() {
  return {
    goods:{rice:0,mango:0,jute:0,catch:0},wallet:0,sent:0,home:0,coat:0,bell:0,hood:0,radio:true,station:0,
    lastFerry:-1,lastFlood:false,charge:100,speech:true,bilingual:false,teaDebt:0,caseZone:'',
    standingFloor:{majhi:0,middle:0,pal:0,bazaar:0},
    respondent:null as {x:number,y:number,goalX:number,goalY:number}|null,
    favour:[0,0,0],tokens:[] as string[],returns:[] as string[],trip:null as Run|null,
    catchAt:-1,offering:false,impounded:false,trafficCase:0,season:-1,weather:-1,
    confusion:0,nishi:0,bamboo:0,warnings:[] as string[],games:[0,0,0],festival:0,banChoice:0,
  }
}
const calendar=(w:Village)=>1+Math.floor((w.seconds-300)/1440)
export const season=(w:Village)=>w.extras.season<0?Math.floor((calendar(w)-1)/4)%3:w.extras.season
export const monsoon=(w:Village)=>season(w)===1
export const weather=(w:Village)=>w.extras.weather>=0?w.extras.weather:
  monsoon(w)?(Math.floor(w.seconds/240)%4===0?3:2):season(w)===2&&w.seconds%1440<545?1:0
export const marketDay=(w:Village)=>calendar(w)%3===1
export const festival=(w:Village)=>calendar(w)%4===1
export const rush=(w:Village)=>[7,8,16,17].includes(Math.floor(w.seconds/60)%24)
export const ban=(w:Village)=>monsoon(w)&&calendar(w)%2===1
export const stop=(w:Village)=>w.extras.trip?.route[0]??w.job?.to??w.waypoint
function signal(w:Village,kind:string,value=0) {w.events.push({kind,value})}
export function quote(w:Village,good:Goods,place:string,selling:boolean) {
  const cycle=(calendar(w)+Object.keys(settings.goods).indexOf(good))%4
  const premium=place==='haat'&&marketDay(w)?1.6:place==='market'?1.22:place==='port'?1.14:1
  return Math.round(settings.goods[good]*premium*(.93+cycle*.05)*(selling?.89:1))
}
export function trade(w:Village,k:Goods,place:string,sell:boolean) {
  const bags=w.extras.goods
  const n=quote(w,k,place,sell)
  if(sell) {
    if(!bags[k]) return
    bags[k]--;w.cash+=n;signal(w,'paid',n)
  } else if(w.cash>=n&&Object.values(bags).reduce((a,b)=>a+b,0)<12) {
    bags[k]++;w.cash-=n
  } else signal(w,'full')
}
export function cast(w:Village,ignore=false) {
  if(!boatKind(w.kind)||w.extras.catchAt>0) return
  if(ban(w)&&!ignore) {w.extras.banChoice=calendar(w);signal(w,'release');return}
  if(ban(w)) {w.trouble=Math.max(2,w.trouble);w.fine=Math.min(200,w.fine+75)}
  w.extras.catchAt=w.tick+120+Math.floor(random(w)*150)
  signal(w,'cast')
}
export function contract(w:Village,kind:Contract,route:string[],pay:number,group=0) {
  if(w.job||w.extras.trip||!route.length) return
  w.extras.trip={kind,route:[...route],pay,started:w.tick,group,vehicle:w.kind,passengers:0}
  w.waypoint=route[0]!
  signal(w,'accepted')
}
export function completeStop(w:Village) {
  const e=w.extras,j=e.trip
  if(!j||!j.route.length) return false
  if(j.kind==='conductor') {
    const action=conductorAction(w)
    if(!action) return false
    if(action==='callStop') {
      j.called=true
      if(w.speed>0) j.pay+=transit.callBonus
      signal(w,'stopCalled');signal(w,'save');return true
    }
    if(action==='tickets') {
      j.boarded=w.tick
      const n=1+Math.floor(random(w)*5)
      j.passengers+=n;signal(w,'faresTaken',n);signal(w,'save');return true
    }
    if(onBeat(w)) {j.pay+=transit.beatBonus;signal(w,'double')}
    else signal(w,'bell')
    delete j.boarded;delete j.called
  }
  if(distance(w,spot(j.route[0]!))>(j.kind==='launch'?8:5)) return false
  if(w.kind!==j.vehicle && ['driver','launch','courier'].includes(j.kind)) {signal(w,'vehicle');return false}
  if(['driver','launch'].includes(j.kind)) {
    j.passengers+=1+Math.floor(random(w)*5)
    signal(w,'bell')
  }
  const last=j.route.shift()!
  delete j.via
  if(j.route.length) {w.waypoint=j.route[0]!;signal(w,'nextStop');return true}
  let n=j.pay+j.passengers*4
  if(j.kind==='rush'&&(w.tick-j.started)/60>(w.assists.moreTime?165:110)) n=Math.round(n*.6)
  if(j.kind==='civic') e.favour[j.group]=Math.min(100,e.favour[j.group]!+8)
  if(j.kind==='return') w.standing.majhi=Math.min(100,w.standing.majhi+5)
  w.cash+=n;w.jobs++;w.waypoint=last;e.trip=null;signal(w,'paid',n);signal(w,'save')
  return true
}
export function transfer(w:Village,where:'deposit'|'withdraw'|'send',n:number) {
  const e=w.extras
  if(n<=0||!Number.isInteger(n)) return
  if(where==='deposit' && w.cash>=n) { w.cash-=n;e.wallet+=n }
  else if(where!=='deposit'&&e.wallet>=n) {
    e.wallet-=n
    if(where==='send') e.sent+=n
    else w.cash+=n-Math.ceil(n*prices.cashOutFee)
  } else signal(w,'poor')
}
export function answerCall(w:Village) {
  const e=w.extras
  if(!e.nishi) return false
  if(e.nishi>lore.callTicks) {
    w.energy=Math.max(1,w.energy-1)
    signal(w,'hurt')
  } else signal(w,'quiet')
  e.nishi=0
  return true
}
function folklore(w:Village) {
  const e=w.extras, now=w.seconds%1440
  if(now>=300&&now<1170) {
    e.warnings=[];e.confusion=e.bamboo=e.nishi=0
    return
  }
  if(e.confusion>0) {
    if(w.speed>.08) e.confusion=lore.stillTicks
    else if(--e.confusion===0) signal(w,'clearMap')
  }
  if(e.nishi>0) {
    e.nishi--
    if(e.nishi===lore.callTicks*2) signal(w,'nishiTwo')
    if(e.nishi===lore.callTicks) signal(w,'nishiThree')
  }
  if(e.bamboo>0) e.bamboo--
  const once=(id:string,act:()=>void)=>{
    if(e.warnings.includes(id)) return
    e.warnings.push(id);act();signal(w,id)
  }
  if(zone(w.x,w.y)==='grove') once('besho',()=>{e.bamboo=300})
  if((now>=lore.late||now<300)&&w.kind==='foot'&&w.speed>.75&&w.stage!==4)
    once('nishi',()=>{e.nishi=lore.callTicks*3})
  if(distance(w,spot('banyan'))<8&&w.stage!==4) once('brahmo',()=>{
    if(e.offering) {w.oil=100;w.energy=3;e.offering=false}
  })
  if(Math.abs(w.x-360)<4&&Math.abs(w.y-124)<4) once('mamdo',()=>{e.confusion=lore.stillTicks})
}
export function extraStep(w:Village) {
  const e=w.extras
  if(e.catchAt>0&&w.tick>=e.catchAt) {
    e.catchAt=-1
    if(boatKind(w.kind)&&w.speed<.85) {
      if(Object.values(e.goods).reduce((sum,n)=>sum+n,0)>=12) signal(w,'full')
      else {e.goods.catch++;signal(w,'caught')}
    } else signal(w,'escaped')
  }
  if(e.trip?.kind==='conductor') conduct(w,monsoon(w))
  folklore(w)
}
