import { approach, clamp, distance, type Point } from '../../engine/core/game'
import data from '../content/fair.json'
import { day, type Village } from './state'
import { festival } from './extras'

export type FairInput={x:number,y:number,base:number,side:number,hit:boolean}
export const fairInput=():FairInput=>({x:150,y:98,base:150,side:-1,hit:false})
const disc=(x:number,y:number,r=10)=>({x,y,r,vx:0,vy:0,out:false})
type Disc=ReturnType<typeof disc>
const {kite,carrom,cricket}=data
export function round(index:number) {
  return {
    index,score:0,turn:0,clock:0,done:false,feedback:'',value:0,
    x:150,y:178,vx:0,vy:0,steady:0,wind:0,
    coins:[disc(150,242,12),...carrom.coins.map(([x,y])=>disc(x!,y!))],moving:false,
    contact:false,swing:-1,flight:0,side:1,angle:0,miss:false,
  }
}
export type Round=ReturnType<typeof round>
export function award(w:Village,g:Round) {
  if(!g.done) return 0
  const e=w.extras
  e.games[g.index]=Math.max(g.score,e.games[g.index]??0)
  if(g.score<data.qualifying[g.index]!||!festival(w)||e.festival===day(w)) return 0
  e.festival=day(w);w.cash+=data.reward
  return data.reward
}
function finishTurn(g:Round) {
  g.turn++;g.clock=0
  g.done=g.turn>=data.turns
}
export function hoop(g:Round):Point {
  const n=Math.min(g.turn,data.turns-1)
  return {x:kite.targetX[n]!,y:kite.targetY[n]!}
}
function fly(g:Round,c:FairInput) {
  g.wind=Math.sin(g.clock*.046+g.turn)*.21+Math.cos(g.clock*.019)*.11
  g.vx=(g.vx+clamp((c.x-g.x)*.016,-.62,.62)+g.wind)*.884
  g.vy=(g.vy+clamp((c.y-g.y)*.016,-.54,.54)+.075)*.895
  g.x=clamp(g.x+g.vx,18,282);g.y=clamp(g.y+g.vy,20,249)
  g.steady=clamp(g.steady+(distance(g,hoop(g))<kite.radius?1:-2),0,kite.hold)
  if(g.steady===kite.hold||g.clock>=kite.time) {
    g.value=g.steady===kite.hold?3:0;g.feedback=g.value?'held':'outBall'
    g.score+=g.value;g.steady=0;finishTurn(g)
  }
}
function impact(a:Disc,b:Disc) {
  const d=distance(a,b)
  if(a.out||b.out||d>=a.r+b.r||!d) return
  const nx=(b.x-a.x)/d,ny=(b.y-a.y)/d
  const gap=(a.r+b.r-d)*.5
  a.x-=nx*gap;a.y-=ny*gap;b.x+=nx*gap;b.y+=ny*gap
  const impulse=Math.max(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.94
  a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse
}
function slide(g:Round,c:FairInput) {
  const striker=g.coins[0]!
  if(!g.moving) {
    striker.x=c.base
    g.angle=Math.atan2(c.x-striker.x,Math.max(16,striker.y-c.y))
    if(!c.hit||g.coins.slice(1).some(d=>!d.out&&distance(d,striker)<d.r+striker.r)) return
    g.feedback='';g.value=0
    striker.vx=Math.sin(g.angle)*carrom.power
    striker.vy=-Math.cos(g.angle)*carrom.power
    g.moving=true
  }
  for(const [i,p] of g.coins.entries()) {
    if(p.out) continue
    p.x+=p.vx;p.y+=p.vy
    if(carrom.holes.some(([x,y])=>Math.hypot(p.x-x!,p.y-y!)<15)) {
      p.out=true
      g.value+=i===0?-1:i===3?5:3
      g.feedback=i===0?'foul':'pocket'
      continue
    }
    for(const [pos,axis] of [['x','vx'],['y','vy']] as const) {
      const low=13+p.r,high=287-p.r
      if(p[pos]<low||p[pos]>high) {
        p[axis]*=-carrom.bounce;p[pos]=clamp(p[pos],low,high)
      }
      p[axis]=approach(p[axis]*carrom.drag,0,.011)
    }
    for(let j=i+1;j<g.coins.length;j++) impact(p,g.coins[j]!)
  }
  if(g.coins.some(p=>!p.out&&Math.hypot(p.vx,p.vy)>.045)) return
  g.score=Math.max(0,g.score+g.value)
  g.moving=false;finishTurn(g)
  if(g.coins.slice(1).every(p=>p.out)) g.done=true
  Object.assign(striker,disc(c.base,242,12))
}
function bat(g:Round,c:FairInput) {
  const time=cricket.delivery[g.turn]!,target=cricket.pitch[g.turn]!
  if(g.flight) {
    g.x+=g.vx;g.y+=g.vy;g.flight++
    if(g.flight>=cricket.delay) {
      finishTurn(g);g.flight=0;g.swing=-1;g.contact=false;g.miss=false
    }
    return
  }
  const t=g.clock/time
  g.x=150+(target-150)*t;g.y=39+t*185-Math.abs(Math.sin(t*Math.PI*1.55))*7
  if(c.hit&&g.swing<0) {g.swing=g.clock;g.side=c.side}
  if(g.clock<time) return
  const error=g.swing<0?Infinity:time-g.swing
  const match=target<150?g.side<0:g.side>0
  g.value=error>cricket.window?0:error<=cricket.perfect?(match?6:4):match?4:1
  g.score+=g.value;g.contact=g.value>0;g.miss=!g.contact
  g.feedback=g.contact?'runs':'outBall'
  g.vx=g.contact?g.side*(1+g.value*.64):0;g.vy=g.contact?-2-g.value:2
  g.flight=1
}
export function playTurn(g:Round,c:FairInput) {
  if(g.done) return
  g.clock++
  if(g.index===0) fly(g,c)
  if(g.index===1) slide(g,c)
  if(g.index===2) bat(g,c)
}
