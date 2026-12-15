import { clamp, distance, type Point } from '../../engine/core/game'
import village from '../content/world/slice.region.json'
import estuary from '../content/world/estuary.json'
import { network, type Stroke } from './navigation'
import traffic from '../content/world/traffic.json'
import baseVehicles from '../content/vehicles.json'
import islands from '../content/islands.json'
const vehicles={...baseVehicles,...islands.vehicles}
export const region={ ...village,size:estuary.size,
  yards:estuary.yards.map(([id,x,y,w,d])=>({id:String(id),x:Number(x),y:Number(y),w:Number(w),d:Number(d)})),
  roadKinds:[...village.roadKinds,...estuary.roadKinds],
  roads:[...village.roads,...estuary.roads],landmarks:[...village.landmarks,...estuary.landmarks],
  spots:[...village.spots,...estuary.spots],zones:[...village.zones,...estuary.zones],
  footpaths:[...village.footpaths,...estuary.footpaths],
  waterLanes:[...village.waterLanes,...estuary.waterLanes],
  currents:[...village.currents,...estuary.currents],
  moorings:[...village.moorings,...estuary.moorings],
  water:[...village.water,...estuary.water] }
export const extent=region.size[0]!
export const boatKind=(kind:string)=>['nouka','engineboat','launch'].includes(kind)
export const flooding=(x:number,y:number)=>x>=238&&x<=380&&y>=268&&y<=326&&Math.abs(x-286)>2
export type Block = Point & {w:number,d:number,h:number,color:number}
export type Spot = typeof region.spots[number]
export const spot=(id:string)=>region.spots.find(s=>s.id===id)??region.spots[0]!
export function inside(x:number,y:number,r:(number|string)[],i=0) {
  return x>=Number(r[i])&&y>=Number(r[i+1])&&x<=Number(r[i+2])&&y<=Number(r[i+3])
}
export const zone=(x:number,y:number)=>String(region.zones.find(r=>inside(x,y,r,1))?.[0]??'fields')
export const water=(x:number,y:number)=>!inside(x,y,region.island)&&region.water.some(r=>inside(x,y,r))
export function passable(x:number,y:number,kind:string,flood=false) {
  if(x<1||x>extent-1||y<1||y>447) return false
  const wet=flood&&flooding(x,y)
  if(boatKind(kind)) return water(x,y)||wet
  if(wet || x>1030 && Math.abs(y-124)<4 && ['rickshaw','easybike'].includes(kind)) return false
  if(region.decks.some(d=>(kind==='foot'||!d.footOnly)&&Math.abs(x-d.x)<=d.length/2&&Math.abs(y-d.y)<=d.width/2)) return true
  return !water(x,y) && !(kind==='rickshaw' && x<576 && y>260 && Math.abs(x-200)>3 && Math.abs(y-340)>3)
}
export const chunkId=(x:number,y:number)=>Math.floor(x/64)+','+Math.floor(y/64)
export interface Strip {x:number,y:number,w:number,d:number,angle:number,kind:string}
const width=(kind:string)=>traffic.widths[kind as keyof typeof traffic.widths]??traffic.widths.path
export function bake(data=region) {
  const paths=data.footpaths.flatMap(line=>line.slice(1).map((b,i)=>{
    const a=line[i]!,w=width('footpath')
    return {x:(a[0]!+b[0]!)/2,y:(a[1]!+b[1]!)/2,w:Math.abs(a[0]!-b[0]!)+w,d:Math.abs(a[1]!-b[1]!)+w}
  }))
  const blocks:Block[]=[], roads:Strip[]=[], chunks=new Map<string,Block[]>()
  const colors=[0x86a1a1,0xb86d47,0x8da9b2,0xbb9956,0x617e85,0xb18f71]
  const add=(x:number,y:number,w:number,d:number,h:number,force=false)=>{
    if(!force && (data.spots.some(s=>Math.abs(s.x-x)<w/2+3&&Math.abs(s.y-y)<d/2+3)
      || data.yards.some(r=>Math.abs(r.x-x)<(w+r.w)/2&&Math.abs(r.y-y)<(d+r.d)/2)
      || paths.some(r=>Math.abs(r.x-x)<(w+r.w)/2+.3&&Math.abs(r.y-y)<(d+r.d)/2+.3)
      || roads.some(r=>Math.abs(r.x-x)<(w+r.w)/2+1&&Math.abs(r.y-y)<(d+r.d)/2+1)
      || blocks.some(b=>Math.abs(b.x-x)<(w+b.w)/2+1&&Math.abs(b.y-y)<(d+b.d)/2+1))) return
    const b={x,y,w,d,h,color:colors[blocks.length%colors.length]!}
    blocks.push(b)
    const id=chunkId(x,y)
    if(!chunks.has(id)) chunks.set(id,[])
    chunks.get(id)!.push(b)
  }
  for(const [i,line] of data.roads.entries()) for(let j=1;j<line.length;j++) {
    const a=line[j-1]!,b=line[j]!
    const kind=data.roadKinds[i]??'path',size=width(kind)
    roads.push({x:(a[0]!+b[0]!)/2,y:(a[1]!+b[1]!)/2,w:Math.abs(a[0]!-b[0]!)+size,d:Math.abs(a[1]!-b[1]!)+size,
      angle:0,kind})
  }
  for(const cell of data.landmarks) add(cell[0]!,cell[1]!,cell[2]!,cell[3]!,cell[4]!,true)
  for(const [i,p] of data.homesteads.entries()) {
    const x=p[0]!,y=p[1]!
    add(x,y+6,9+i%3,5,3)
    add(x-8,y,4,6,2.7)
    add(x+7,y-1,4,5,2.4)
  }
  for(let i=0;i<12;i++) {
    add(i===0?452:455+i*9,136,i===1?7:8,7,i%3?3.4:6,true)
    if(i%2) add(456+i*9,112,7,6,3.2,true)
  }
  for(let x=586;x<extent-6;x+=16) {
    const port=x>1030&&x<1610,city=x>=1610
    const height=port?5:city?7+(x%13)*.55:3+x%4
    for(const y of (city?[111,139,159,185,216,242,317,344]:port?[146,248,272]:[112,137,173,197,231,254,287,312])) {
      if(port&&x%5>1) continue
      add(x,y,port?14:city?12:9,port?16:9,height)
    }
  }
  return {blocks,chunks,paths,roads,surfaces:roads}
}
export const map=bake()
export function ring(x:number,y:number,r=2) {
  const ids=new Set<string>()
  for(let dx=-r;dx<=r;dx++) for(let dy=-r;dy<=r;dy++) ids.add(chunkId(x+dx*64,y+dy*64))
  return ids
}
export function solid(x:number,y:number,margin:number) {
  const hit=(b:Block)=>Math.abs(b.x-x)<b.w*.5+margin && Math.abs(b.y-y)<b.d*.5+margin
  const dx=x%64<10?-64:x%64>54?64:0,dy=y%64<10?-64:y%64>54?64:0
  return !!(map.chunks.get(chunkId(x,y))?.some(hit)||
    dx&&map.chunks.get(chunkId(x+dx,y))?.some(hit)||dy&&map.chunks.get(chunkId(x,y+dy))?.some(hit)||
    dx&&dy&&map.chunks.get(chunkId(x+dx,y+dy))?.some(hit))
}

export function flow(x:number,y:number) {
  const band=region.currents.find(b=>inside(x,y,b))
  if(!band) return {x:0,y:0}
  const scale=band[1]===0?clamp(Math.min(band[3]!-y,y)/14,0,1):clamp((band[3]!-y)/8,0,1)
  return {x:band[4]!*scale,y:band[5]!*scale}
}
export const moorings=region.moorings.map(([id,x,y])=>({id:String(id),x:Number(x),y:Number(y)}))
export const streets:Stroke[]=region.roads.map((path,i)=>{
  const kind=region.roadKinds[i]!
  return {path,width:width(kind),walk:kind==='trail'}
})
export const trails:Stroke[]=region.footpaths.map(path=>({path,width:width('footpath'),walk:true}))
const waterways:Stroke[]=region.waterLanes.map(path=>({path,width:3,walk:false}))
const routes=new Map<string,ReturnType<typeof network>>()
function graph(kind:string,flood:boolean) {
  const key=kind+Number(flood)
  if(!routes.has(key)) {
    const lines=boatKind(kind)?waterways:kind==='foot'?[...streets,...trails]:
      streets.filter(s=>!s.walk&&(kind!=='bus'||s.width>=6))
    const margin=vehicles[kind as keyof typeof vehicles]?.radius??.5
    routes.set(key,network(lines,(x,y)=>passable(x,y,kind,flood)&&!solid(x,y,margin)))
  }
  return routes.get(key)!
}

export function tripPlan(start:Point,goal:Point,kind:string,flood=false) {
  const boating=boatKind(kind),onIsland=inside(start.x,start.y,region.island)
  const islandGoal=inside(goal.x,goal.y,region.island)
  let end=goal,transfer=''
  if(boating) {
    // An inland marker leads a boat to a usable jetty first. Do not choose
    // a nearby landlocked pond for a player sailing up the Rupali.
    const dock=moorings.filter(p=>p.id==='char'?islandGoal:!islandGoal&&
      (p.id==='pond'||p.id==='beel'?distance(start,p)<70&&zone(start.x,start.y)===zone(p.x,p.y):
        p.id!=='flood'||flood)).sort((a,b)=>distance(a,goal)-distance(b,goal))[0]
    if(dock&&!passable(goal.x,goal.y,kind,flood)) {
      end=dock
      if(distance(dock,goal)>8) transfer=dock.id
    }
  } else if(onIsland!==islandGoal||water(goal.x,goal.y)&&!passable(goal.x,goal.y,'foot',flood)) {
    transfer=onIsland?'char':'ghat'
    end=spot(transfer)
  }
  const path=graph(kind,flood)(start,end)
  const reached=distance(path.at(-1)!,end)<(boating?8:4.5)
  return {path,transfer:reached?transfer:'',reached}
}
export const route=(start:Point,goal:Point,kind:string,flood=false)=>tripPlan(start,goal,kind,flood).path
