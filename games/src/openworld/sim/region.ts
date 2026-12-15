import { distance, type Point } from '../../engine/core/game'
import village from '../content/world/slice.region.json'
import estuary from '../content/world/estuary.json'
export const region={ ...village,size:estuary.size,
  roads:[...village.roads,...estuary.roads],landmarks:[...village.landmarks,...estuary.landmarks],
  spots:[...village.spots,...estuary.spots],zones:[...village.zones,...estuary.zones],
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
  if(x>=316&&x<=324&&(Math.abs(y-124)<=4||kind==='foot'&&Math.abs(y-250)<1.6)) return true
  return !water(x,y) && !(kind==='rickshaw' && y>260 && Math.abs(x-200)>3 && Math.abs(y-340)>3)
}
export const chunkId=(x:number,y:number)=>Math.floor(x/64)+','+Math.floor(y/64)
export interface Strip {x:number,y:number,w:number,d:number,angle:number,kind:string}
export function bake(data=region) {
  const blocks:Block[]=[], roads:Strip[]=[], chunks=new Map<string,Block[]>()
  const colors=[0x86a1a1,0xb86d47,0x8da9b2,0xbb9956,0x617e85,0xb18f71]
  const add=(x:number,y:number,w:number,d:number,h:number,force=false)=>{
    if(!force && (data.spots.some(s=>Math.abs(s.x-x)<w/2+3&&Math.abs(s.y-y)<d/2+3)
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
    const size=i===0?6:i===5?2.5:i===village.roads.length?10:a[0]!>=576?6:3.5
    roads.push({x:(a[0]!+b[0]!)/2,y:(a[1]!+b[1]!)/2,w:Math.abs(a[0]!-b[0]!)+size,d:Math.abs(a[1]!-b[1]!)+size,
      angle:0,kind:i===0?'brick':i===5?'trail':'path'})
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
  // Preserve one road per segment for lane construction, but stop each path
  // at the edge of the northern khal in both the map and the street view.
  const surfaces=roads.flatMap(r=>{
    if(r.y!==340||r.x-r.w/2>317||r.x+r.w/2<323) return [r]
    return [[r.x-r.w/2,316.6],[323.4,r.x+r.w/2]].map(([a=0,b=0])=>({...r,x:(a+b)/2,w:b-a}))
  })
  return {blocks,chunks,roads,surfaces}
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

// Cache per-destination distances. The radar can then follow a long trip without
// flooding the full 2.4 km grid again every time the player moves a few metres.
const step=4,cols=extent/step+1,rows=region.size[1]!/step+1
const cell=(x:number,y:number)=>Math.round(y/step)*cols+Math.round(x/step)
// Put grid samples on the narrow footbridge instead of the water beside it.
const point=(n:number)=>{
  const x=n%cols*step,y=Math.floor(n/cols)*step
  return {x,y:y===248&&x>=312&&x<=328?250:y}
}
const neighbors=[1,-1,cols,-cols]
const paths=new Map<string,Int32Array>()
const terrain=new Map<string,Uint8Array>()
function lookup(kind:string,flood:boolean) {
  const key=(boatKind(kind)?'boat':kind==='foot'||kind==='rickshaw'||kind==='easybike'?kind:'road')+Number(flood)
  if(!terrain.has(key)) {
    const cells=new Uint8Array(cols*rows)
    for(let i=0;i<cells.length;i++) {
      const {x,y}=point(i)
      if(passable(x,y,kind,flood)&&!solid(x,y,.65)) cells[i]=1
    }
    terrain.set(key,cells)
  }
  return {key,cells:terrain.get(key)!}
}
function closest(p:Point,cells:Uint8Array) {
  const at=cell(p.x,p.y)
  if(cells[at]) return at
  let best=-1,score=Infinity
  for(let i=0;i<cells.length;i++) if(cells[i]) {
    const d=(p.x-i%cols*step)**2+(p.y-Math.floor(i/cols)*step)**2
    if(d<score) {best=i;score=d}
  }
  return best
}
function field(target:number,key:string,cells:Uint8Array) {
  const id=key+'@'+target
  const existing=paths.get(id)
  if(existing) return existing
  const next=new Int32Array(cells.length).fill(-1)
  const queue=new Int32Array(cells.length)
  let count=1
  queue[0]=target
  next[target]=target
  for(let head=0;head<count;head++) {
    const current=queue[head]!
    for(const delta of neighbors) {
      const n=current+delta
      if(!cells[n]||next[n]!==-1) continue
      next[n]=current
      queue[count++]=n
    }
  }
  if(paths.size>=8) paths.delete(paths.keys().next().value!)
  paths.set(id,next)
  return next
}
export function route(start:Point,goal:Point,kind:string,flood=false) {
  const {key,cells}=lookup(kind,flood)
  const at=closest(start,cells),end=closest(goal,cells)
  if(at<0||end<0) return [start]
  let next=field(end,key,cells)
  // Disconnected shores are reached by changing travel mode at a landing.
  if(next[at]===-1) {
    const landing=boatKind(kind)?spot('ghat'):inside(start.x,start.y,region.island)?spot('char'):spot('ghat')
    next=field(closest(landing,cells),key,cells)
  }
  const path:Point[]=[{x:start.x,y:start.y}]
  for(let i=at;i!==-1&&next[i]!==i;i=next[i]!) {
    if(next[i]===-1) break
    path.push(point(next[i]!))
  }
  if(distance(path.at(-1)!,goal)<6&&passable(goal.x,goal.y,kind,flood)&&!solid(goal.x,goal.y,.4)) path.push({x:goal.x,y:goal.y})
  return path
}
