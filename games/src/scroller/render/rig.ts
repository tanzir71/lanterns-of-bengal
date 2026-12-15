import type { Stage } from '../../engine/render/stage'
import { cargo, carrier } from './carrier'
import { feet, type Walk } from '../sim/world'

export const role = { id:'anchor-sv-boy', height:116 }

export function figure(stage:Stage,x:number,y:number,dir:number,scale:number,step:number,pose?:Walk,tint=0xffffff,head=true) {
  const still=pose?.reduce, ride=pose && feet(pose)?.tile==='boat'
  const swing=pose?.swing??0, raised=pose?.raised
  const walking=!still && step!==0
  const stride=walking?Math.sin(step):0
  const bob=walking?-Math.abs(Math.cos(step))*2.5:0
  const air=pose && !feet(pose)
  const stretch=still?1:1-(pose?.land??0)*.004
  const part=(id:string,dx:number,dy:number,w:number,h:number,angle=0,anchor=.5,colour=tint)=>{
    stage.sprites.put(id,x+dx*dir*scale,-y-(dy+bob)*scale*stretch,5,w*dir*scale,h*scale*stretch,0,angle*dir,colour,1,.5,anchor)
  }
  const arm=(angle:number,back:boolean)=>{
    const sx=back?-6:4, sy=-77
    const elbow=angle+(back?.18:-.68)
    const ex=sx-16*Math.sin(angle), ey=sy+16*Math.cos(angle)
    const hx=ex-17*Math.sin(elbow), hy=ey+17*Math.cos(elbow)
    const shade=back?0xb69e94:tint
    part('arm',sx,sy,18,22,angle,.9,shade)
    part('arm',ex,ey,18,22,elbow,.9,shade)
    return {hx,hy}
  }
  const leg=(front:boolean)=>{
    const side=front?1:-1
    const a=air?side*.45-.35:stride*side*.52
    const clr=front?tint:0xb8a696
    const kx=side*5+Math.sin(a)*21
    const ky=-44+Math.cos(a)*21
    part('foot',kx+3,ky-2,21,27,air?.5:-a+.12,.95,clr)
    part('cloth',side*4,-48,24,32,-a,1,clr)
  }
  if(pose && !ride && !air && Math.abs(pose.dx)<1 && !swing && !raised && !pose.land && stage.sprites.atlas.frames.has(role.id)) {
    stage.sprites.put(role.id,x,-y,5,29*dir*scale,role.height*scale,0,0,tint,1,36/58,0)
    if(pose.cargo&&pose.route.item!=='child') cargo(stage,pose.route.item,x-14*dir*scale,-y+58*scale,dir,scale)
    const lx=x-4*dir*scale,ly=-y+36*scale
    stage.mask.put('glow',lx,ly,8,66,66,0,0,0xff9129,.52)
    stage.mask.put('disc',lx,ly,8,5,8,0,0,0xffe89e)
    return {x:lx,y:ly}
  }
  if(pose && stage.sprites.atlas.frames.has('carrier-face')) return carrier(stage,pose,x,y,dir,scale,tint)
  arm(.46+stride*.55,true)
  leg(false);leg(true)
  part('torso',0,-66,29,45,stride*.03)
  if(head) part('head',3,-102,27,29,stride*.04)
  if(pose?.cargo && pose.route.item!=='child') part(pose.route.item==='oil'?'can':pose.route.item,-16,-57,29,29,.12)
  const arc=swing?Math.sin(Math.PI*Math.min(1,swing/31)):0
  const angle=raised?-2.05:-.78-arc*1.3+stride*.11
  const {hx,hy}=arm(angle,false)
  if(pose||!head) {
    const f=still?0:Math.sin(step-.5)*.16+arc*.8
    const lx=hx+Math.sin(f)*10, ly=hy+10*Math.cos(f)
    part('lamp',lx,ly,17,24,-f)
    const px=x+lx*dir*scale, py=-y-(ly+bob)*scale*stretch
    stage.mask.put('glow',px,py,8,96,96,0,0,0xff9b2e,.42)
    stage.mask.put('disc',px,py,8,7,11,0,0,0xfff1a2)
    if(arc) stage.mask.put('glow',px+dir*arc*43,py,8,150,140,0,0,0xffcc54,arc*.85)
    if(ride) stage.sprites.put('white',px,py-29,5,4,149,0,dir*(.35+stride*.4),0x764129)
    return {x:px,y:py}
  }
  return {x,y:-y}
}
