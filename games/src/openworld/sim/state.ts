import { idle, type Signal, type Point } from '../../engine/core/game'
import baseVehicles from '../content/vehicles.json'
import baseEconomy from '../content/economy.json'
import islands from '../content/islands.json'
import { additions, monsoon } from './extras'
import gigs from '../content/gigs/templates.json'
import { region, spot, zone } from './region'
export { vehicles, economy, gigs }
const vehicles={...baseVehicles,...islands.vehicles}
const economy={...baseEconomy,buy:{...baseEconomy.buy,...islands.buy},rent:{...baseEconomy.rent,...islands.rent}}
export type Vehicle=keyof typeof vehicles
export type Work=keyof typeof gigs
export type Job={type:Work,from:string,to:string,payload:string,pay:number,mood:number,started:number,count:number,spoiled:boolean,
  wrapped?:boolean,rain?:number,escort?:boolean,closest?:number,late?:boolean}
export interface RoadUser extends Point {
  id:number,kind:Vehicle,dir:number,speed:number,color:number,wait:number
  lane:number,s:number,side:number,pace:number,queue?:string
}
export type Ghost = Point & {kind:string, age:number, gone:boolean}
export const hour=(w:Village)=>w.seconds/60%24
export const day=(w:Village)=>1+Math.floor((w.seconds-300)/1440)
export function part(w:Village) {
  const h=hour(w)
  return h<5||h>=19.5?5:h<7?0:h<11?1:h<15?2:h<18?3:4
}
export const night=(w:Village)=>part(w)===5
export function para(x:number,y:number) {
  const where=zone(x,y)
  return where==='bazaar'?'bazaar':x<190?'majhi':x<322?'middle':'pal'
}
export function create(seed=17,yard=false,stress=false) {
  const x=yard?110:120, y=yard?118:180
  return {
    x,y,oldX:x,oldY:y,heading:0,speed:0,vx:0,vy:0,kind:'foot' as Vehicle,tick:0,rng:seed,
    seconds:420,prev:idle(),events:[] as Signal[],yard,stress,
    owned:['foot'] as Vehicle[],expiry:Object.fromEntries(Object.keys(vehicles).map(k=>[k,0])) as Record<Vehicle,number>,
    extras:additions(),
    parked:[{kind:'bicycle' as Vehicle,x:108,y:118},{kind:'rickshaw' as Vehicle,x:113,y:118},{kind:'nouka' as Vehicle,x:110,y:98}],
    vehicles:structuredClone(vehicles),cash:economy.start,job:null as Job|null,standing:{majhi:0,middle:0,pal:0,bazaar:0},
    trouble:0,fine:0,complaint:0,wear:0,bump:0,bell:0,ring:0,beeps:0,energy:3,oil:100,immune:0,swing:0,
    stage:0,ferries:0,letterDay:0,guide:{x:121,y:183,step:0},tip:0,waypoint:'ghat',jobs:0,
    assists:{slow:false,bright:false,moreTime:false,steer:false},
    streetVersion:2,cars:[] as RoadUser[],crowd:[] as RoadUser[],ghosts:[] as Ghost[],lastZone:'',lastPart:-1,walk:0,
  }
}
export type Village=ReturnType<typeof create>
export const emit=(w:Village,kind:string,value=0)=>{w.events.push({kind,value,x:w.x,y:w.y})}
export function named(w:Village) {
  const shift=part(w)
  return region.people.map(([en,bn,...places],i)=>{
    const place=places[shift]!,at=spot(place)
    return {name:{en:en!,bn:bn!},id:i,place,x:at.x+Math.cos(i*2.4)*2,y:at.y+Math.sin(i*2.4)*1.7}
  })
}
export function migrate(data:unknown,v:number):Village {
  const w=data as Village
  if(!w||![w.x,w.y,w.seconds,w.cash,w.tick].every(Number.isFinite)||w.x<0||w.y<0||w.x>2400||w.y>448||
      !Object.hasOwn(vehicles,w.kind)||w.cash<0||!Array.isArray(w.owned)||w.owned.some(k=>!Object.hasOwn(vehicles,k))) throw Error('village')
  const base=create()
  const out={...base,...w}
  out.vehicles={...vehicles,...w.vehicles};out.expiry={...base.expiry,...w.expiry}
  out.extras={...base.extras,...w.extras}
  if(w.extras?.lastFlood===undefined) out.extras.lastFlood=!monsoon(out)
  if(v===1) {out.assists={...base.assists,...w.assists};out.tip=w.stage*.02}
  if(![out.parked,out.cars,out.crowd,out.ghosts].every(Array.isArray)||!out.standing||!out.expiry||
      !out.assists||!out.vehicles||!out.guide||out.job&&!Object.hasOwn(gigs,out.job.type)) throw Error('save')
  // Rebuild transient traffic when the authored junctions change lane IDs.
  if(w.streetVersion!==base.streetVersion||[...out.cars,...out.crowd].some(r=>!Number.isInteger(r.lane))) {
    out.streetVersion=base.streetVersion
    if(out.extras.trip) delete out.extras.trip.via
    out.cars=[];out.crowd=[];out.lastZone=''
  }
  return out
}
