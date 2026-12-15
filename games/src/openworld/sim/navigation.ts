import { distance, type Point } from '../../engine/core/game'

export type Stroke={path:number[][],width:number,walk:boolean}
type Link=Omit<Stroke,'path'> & {a:Point,b:Point}
const cross=(x:number,y:number,u:number,v:number)=>x*v-y*u
const coord=(a:number[])=>({x:a[0]!,y:a[1]!})

// Split both lines at each meeting, including a landing on the middle of a
// through line. Overlapping collinear strokes share their endpoints as well.
export function junctions(lines:Stroke[]):Link[] {
  const spans=lines.flatMap(({path,width,walk})=>path.slice(1).map((end,i)=>{
    const a=coord(path[i]!),b=coord(end)
    return {a,b,width,walk,dx:b.x-a.x,dy:b.y-a.y,cuts:new Set([0,1])}
  })).filter(s=>s.dx||s.dy)
  const result:Link[]=[]
  for(const s of spans) {
    const at=(t:number)=>({x:s.a.x+t*s.dx,y:s.a.y+t*s.dy})
    for(const other of spans) {
      if(s===other) continue
      const dx=other.a.x-s.a.x,dy=other.a.y-s.a.y
      const det=cross(s.dx,s.dy,other.dx,other.dy)
      if(!det) {
        if(cross(dx,dy,s.dx,s.dy)) continue
        for(const p of [other.a,other.b]) {
          const t=s.dx?(p.x-s.a.x)/s.dx:(p.y-s.a.y)/s.dy
          if(t>0&&t<1) s.cuts.add(t)
        }
      } else {
        const t=cross(dx,dy,other.dx,other.dy)/det,u=cross(dx,dy,s.dx,s.dy)/det
        if(t>0&&t<1&&u>=0&&u<=1) s.cuts.add(t)
      }
    }
    const cuts=[...s.cuts].sort((a,b)=>a-b)
    for(let i=1;i<cuts.length;i++) {
      result.push({a:at(cuts[i-1]!),b:at(cuts[i]!),width:s.width,walk:s.walk})
    }
  }
  return result
}

type Vertex=Point & {edges:Map<number,number>}
type Clear=(x:number,y:number)=>boolean
const mix=(a:Point,b:Point,f:number)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})
function visible(a:Point,b:Point,clear:Clear) {
  const n=Math.ceil(distance(a,b)*1.6)
  for(let i=1;i<=n;i++) {
    const p=mix(a,b,i/n)
    if(!clear(p.x,p.y)) return false
  }
  return true
}

// Weighted reverse search. Keep the last tree per mode so radar updates as the
// player moves cost only a local attachment and a walk back along the tree.
function directions(nodes:Vertex[],end:number) {
  const next=new Int32Array(nodes.length).fill(-1)
  const costs=new Float64Array(nodes.length).fill(Infinity)
  const heap=[{id:end,cost:0}]
  next[end]=end;costs[end]=0
  while(heap.length) {
    const {id,cost}=heap[0]!,last=heap.pop()!
    if(heap.length) {
      let i=0
      while(i*2+1<heap.length) {
        let j=i*2+1
        if(j+1<heap.length&&heap[j+1]!.cost<heap[j]!.cost) j++
        if(heap[j]!.cost>=last.cost) break
        heap[i]=heap[j]!;i=j
      }
      heap[i]=last
    }
    if(cost>costs[id]!) continue
    for(const [n,length] of nodes[id]!.edges) {
      const candidate=cost+length
      if(candidate>=costs[n]!) continue
      next[n]=id;costs[n]=candidate
      let i=heap.length
      while(i>0&&heap[(i-1)>>1]!.cost>candidate) {
        heap[i]=heap[(i-1)>>1]!;i=(i-1)>>1
      }
      heap[i]={id:n,cost:candidate}
    }
  }
  return next
}

export function network(lines:Stroke[],clear:Clear) {
  const nodes:Vertex[]=[],ids=new Map<string,number>()
  function node(p:Point) {
    const key=Math.round(p.x*1000)+','+Math.round(p.y*1000)
    let n=ids.get(key)
    if(n===undefined) {n=nodes.length;ids.set(key,n);nodes.push({...p,edges:new Map()})}
    return n
  }
  for(const {a,b} of junctions(lines)) {
    const steps=Math.ceil(distance(a,b)/4)
    let prev=-1
    for(let i=0;i<=steps;i++) {
      const p=mix(a,b,i/steps)
      if(!clear(p.x,p.y)) {prev=-1;continue}
      const id=node(p)
      if(prev!==-1&&prev!==id&&visible(nodes[prev]!,p,clear)) {
        const length=distance(nodes[prev]!,p)
        nodes[prev]!.edges.set(id,length);nodes[id]!.edges.set(prev,length)
      }
      prev=id
    }
  }
  function connect(p:Point,fromStart:boolean,tree?:Int32Array) {
    const options:{i:number,d:number}[]=[]
    for(let i=0;i<nodes.length;i++) {
      const q=nodes[i]!,d=(q.x-p.x)**2+(q.y-p.y)**2
      if(!q.edges.size||tree?.[i]===-1) continue
      options.push({i,d})
    }
    options.sort((a,b)=>a.d-b.d)
    for(const {i} of options.slice(0,96)) {
      if(!fromStart||visible(p,nodes[i]!,clear)) return i
    }
    return -1
  }
  let last=-1,tree:Int32Array
  let target:Point|undefined,destination=-1
  return (start:Point,goal:Point):Point[]=>{
    const out:Point[]=[{x:start.x,y:start.y}]
    if(distance(start,goal)<10&&visible(start,goal,clear)) return [...out,{x:goal.x,y:goal.y}]
    const begin=connect(start,true)
    if(begin<0) return out
    if(!target||goal.x!==target.x||goal.y!==target.y) {
      target={x:goal.x,y:goal.y}
      destination=connect(goal,true)
      if(destination<0) destination=connect(goal,false)
    }
    let end=destination
    if(end<0) return out
    if(last!==end) {tree=directions(nodes,end);last=end}
    if(tree[begin]===-1) {
      // The other bank or a closed road. Stop where this mode can get closest.
      const reachable=directions(nodes,begin)
      end=connect(goal,false,reachable)
      if(end<0) return out
      tree=directions(nodes,end);last=end
    }
    for(let i=begin;i!==-1;i=tree[i]!) {
      const {x,y}=nodes[i]!
      if(distance(out.at(-1)!,{x,y})>.01) out.push({x,y})
      if(i===end) break
    }
    const tail=out.at(-1)!
    if(distance(tail,goal)>.01&&distance(tail,goal)<32&&visible(tail,goal,clear)) out.push({x:goal.x,y:goal.y})
    return out
  }
}
