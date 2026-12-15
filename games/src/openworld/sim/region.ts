import { distance, type Point } from '../../engine/core/game'
import region from '../content/world/slice.region.json'
export { region }
export type Block = Point & {w:number,d:number,h:number,color:number}
export type Spot = typeof region.spots[number]
export const spot=(id:string)=>region.spots.find(s=>s.id===id)??region.spots[0]!
export function inside(x:number,y:number,r:(number|string)[],i=0) {
  return x>=Number(r[i])&&y>=Number(r[i+1])&&x<=Number(r[i+2])&&y<=Number(r[i+3])
}
export const zone=(x:number,y:number)=>String(region.zones.find(r=>inside(x,y,r,1))?.[0]??'fields')
export const water=(x:number,y:number)=>!inside(x,y,region.island)&&region.water.some(r=>inside(x,y,r))
export function passable(x:number,y:number,kind:string) {
  if(x<1||x>575||y<1||y>447) return false
  if(kind==='nouka') return water(x,y)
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
    const size=i===0?6:i===5?2.5:3.5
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
    add(455+i*9,136,8,7,i%3?3.4:6,true)
    if(i%2) add(456+i*9,112,7,6,3.2,true)
  }
  return {blocks,chunks,roads}
}
export const map=bake()
export function ring(x:number,y:number,r=2) {
  const ids=new Set<string>()
  for(let dx=-r;dx<=r;dx++) for(let dy=-r;dy<=r;dy++) ids.add(chunkId(x+dx*64,y+dy*64))
  return ids
}
export function solid(x:number,y:number,margin:number) {
  return map.blocks.some(b=>Math.abs(b.x-x)<b.w*.5+margin && Math.abs(b.y-y)<b.d*.5+margin)
}

// Four-metre navigation grid, with an independent passability graph for each travel class.
export function route(start:Point,goal:Point,kind:string) {
  const step=4, cols=145
  const cell=(x:number,y:number)=>Math.round(y/step)*cols+Math.round(x/step)
  const point=(n:number)=>({x:n%cols*step,y:Math.floor(n/cols)*step})
  const first=cell(start.x,start.y)
  const queue=[first], prev=new Map<number,number>([[first,-1]])
  let best=first, score=distance(start,goal)
  for(let k=0;k<queue.length;k++) {
    const id=queue[k]!
    const p=point(id),d=distance(p,goal)
    if(d<score) {best=id;score=d}
    if(d<3) break
    for(const delta of [1,-1,cols,-cols]) {
      const n=id+delta
      if(prev.has(n)) continue
      const q=point(n)
      if(!passable(q.x,q.y,kind)||solid(q.x,q.y,.65)) continue
      prev.set(n,id);queue.push(n)
    }
  }
  const path:Point[]=[]
  for(let n=best;n!==-1;n=prev.get(n)??-1) path.push(point(n))
  path.reverse()
  if(score<7) path.push(goal)
  return path
}
