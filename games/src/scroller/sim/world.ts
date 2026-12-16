import { drift, ledges, shelf } from '../content/encounters'
import { clamp, idle, type Signal } from '../../engine/core/game'
import { base, feel, lanternOrders, routes, terrain, width, type Route } from '../content/routes'
export interface Ground { x:number, y:number, w:number, one:boolean, tile:string, origin:number, area:number }
export type Difficulty = 'calm'|'story'|'dark'
export type Progress = {
  current:number, unlocked:number, mode:Difficulty, memories:number[], wicks:Record<number,number>,
  finished:boolean, checkpoint:number, lit:number[], jars:number[], collected:string[], out:boolean, lost:boolean, parcelLamp?:number,
}
export const fresh = ():Progress => ({current:0, unlocked:0, mode:'story', memories:[], wicks:{}, finished:false,
  checkpoint:0, lit:[], jars:[], collected:[], out:false, lost:false})
export function loadProgress(data: unknown): Progress {
  const p = data as Progress
  if(!p || !Number.isInteger(p.current) || !routes[p.current] || !Number.isInteger(p.unlocked) || p.unlocked<0 ||
      p.unlocked>=15 || !['story','dark','calm'].includes(p.mode) ||
      ![p.memories,p.jars,p.lit].every(a=>Array.isArray(a)&&a.every(Number.isInteger)) ||
      !Number.isInteger(p.checkpoint) || p.checkpoint<0 || p.checkpoint>=routes[p.current]!.chunks.length ||
      !p.wicks || typeof p.wicks!=='object') throw Error('walk')
  const saved={...fresh(), ...p}
  const old=new Set(Array.isArray(p.collected)?p.collected:[])
  saved.collected=[]
  for(const [i,route] of routes.entries()) for(const at of route.jars) {
    const key=route.id+'/'+at
    if(old.has(key)||(p.wicks[i]??0)&1||(p.current===i&&p.jars.includes(at))) saved.collected.push(key)
  }
  if(saved.parcelLamp!==undefined && (!Number.isInteger(saved.parcelLamp)||!routes[p.current]!.chunks[saved.parcelLamp]))
    delete saved.parcelLamp
  return saved
}
export function choose(p:Progress, i:number) {
  delete p.parcelLamp
  Object.assign(p,{current:i,checkpoint:0,lit:[],jars:[],out:false,lost:false})
}
export const puzzleStart=width+160
export const puzzleGate=width+440
export const wickX=(slot:number)=>puzzleStart+slot*110
export const blocked=(w:Walk)=>w.wicksLit<w.order.length
export function wickAt(w:Walk) {
  return w.order.find(slot=>Math.abs(w.x-wickX(slot))<46)
}
export function makeWorld(route: Route, progress = fresh(), seed = 1) {
  const ground: Ground[] = []
  const lamps = route.chunks.map((tile,area)=>{
    const origin = area*width
    for (const cell of terrain[tile]!) {
      const [offset=0,w=0,h=0,one=0]=cell
      ground.push({x:origin+offset,y:base-h,w,one:!!one,tile,origin,area})
    }
    if (['moving','ferry','van'].includes(tile)) ground.push({
      x:origin+(tile==='moving'?166:90), y:base-(tile==='van'?35:0), w:tile==='moving'?122:142,
      one:true,tile:tile==='moving'?'platform':tile==='ferry'?'boat':'cart',origin,area,
    })
    return {x:origin+48,y:base,lit:area%3!==1 || progress.lit.includes(area),area}
  })
  const start = lamps[progress.checkpoint] ?? lamps[0]!
  const parcel=route.item==='oil'?undefined:progress.parcelLamp===undefined?
    (progress.lost?start:undefined):lamps[progress.parcelLamp]
  const order=lanternOrders[route.id]??[]
  start.lit=true
  const spirits=route.threats.map(v=>{
    const home=v.at*width+(v.kind==='drifter'?282:290)
    const y=base-(v.kind==='drifter'?((v.safe?drift.lessonHeight:drift.height)/2+drift.clearance):56)
    return {...v,x:home,home,y,warning:0,gone:false,chase:false,dir:0,grab:0,fade:0,retreat:0}
  })
  const pickups = route.chunks.flatMap((tile,i)=>{
    const items:{kind:string,x:number,y:number,got:boolean,area:number,taken:number}[]=[]
    const add=(kind:keyof typeof shelf,got=false)=>{
      const spots=ledges[tile]??ledges.lane!
      const x=i*width+spots[(i*7+route.chapter+Math.floor(i/3))%spots.length]!
      const top=ground.filter(g=>g.area===i&&x>=g.x&&x<=g.x+g.w&&
        !['boat','platform','cart'].includes(g.tile)).reduce((y,g)=>Math.min(y,g.y),base+16)
      items.push({kind,x,y:top-shelf[kind],got,area:i,taken:-1})
    }
    if(route.jars.includes(i)) add('jar',progress.jars.includes(i))
    else if(route.keepsake===i) add('memory',progress.memories.includes(progress.current))
    else if(i%5===2) add('can')
    return items
  })
  return {
    route,progress,ground,lamps,spirits,pickups,rng:seed,tick:0, events:[] as Signal[], prev:idle(),
    order,wicksLit:start.area>1?order.length:0,
    x:start.x,y:start.y,oldX:start.x,oldY:start.y,dx:0,dy:0,rx:0,ry:0,face:1,walk:0,hold:0,cut:false,
    rider:ground.findIndex(g=>g.x<=start.x&&g.x+g.w>start.x&&g.y===start.y),coyote:0,jump:0,action:0,
    safeX:start.x,safeY:start.y,safeTicks:0,fallStart:start.y,invuln:0,oil:100,swing:0,raise:0,raised:false,
    cargo:!progress.lost&&!parcel,dropAt:parcel?.x??-1,dropY:parcel?.y??start.y,child:start.x-32,finish:false,saved:false,gate:route.id!=='walk-01'||start.area>0,
    shore:0,shoreFrom:0,shoreTo:0,docked:0,rope:0,ropeX:0,wet:false,feedback:0,freeze:0,reduce:false,feel:{...feel},land:0,
    length:route.chunks.length*width, end:(route.chunks.length-1)*width+180,
  }
}
export type Walk = ReturnType<typeof makeWorld>
export const emit = (w:Walk, kind:string, x=w.x, y=w.y) => { w.events.push({kind,x,y}) }
export const feet = (w:Walk) => w.ground[w.rider]
export const areaAt = (w:Walk) => clamp(Math.floor(w.x/width),0,w.lamps.length-1)
export const radius = (w:Walk) => (90+1.3*w.oil)*(w.progress.mode==='dark'?.82:1)*(w.progress.unlocked>=3?1.15:1)*(w.raised?1.25:1)
export function moveTo(w: Walk, x:number,y:number) {
  Object.assign(w,{x,oldX:x,y,oldY:y,dx:0,dy:0,rx:0,ry:0,rider:-1,rope:0,shore:0,docked:0,fallStart:y})
}
export function loseCargo(w:Walk) {
  if (!w.cargo) return
  w.cargo=false;w.progress.lost=true
  if(w.route.item==='oil') {emit(w,'spent');return}
  const lamp=w.lamps[w.progress.checkpoint]!
  w.progress.parcelLamp=lamp.area
  w.dropAt=lamp.x;w.dropY=lamp.y
  emit(w,'lost')
}
export function wake(w: Walk, water:boolean) {
  const lamp = w.lamps[w.progress.checkpoint]!
  moveTo(w,water?w.safeX:lamp.x,water?w.safeY:lamp.y)
  w.invuln=120
  if(!water) { w.oil=50; w.progress.out=true;w.safeX=lamp.x;w.safeY=lamp.y }
  if(water && w.route.item==='letter') loseCargo(w)
  w.child=w.x-20
  emit(w, water?'water':'wake')
}
