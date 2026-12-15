import { Color } from 'three'
import { clamp, distance } from '../../engine/core/game'
import { atlas } from '../../engine/render/batch'
import { Stage, type Tier } from '../../engine/render/stage'
import { buildings, StreetCamera } from '../../engine/render/street'
import { chunkId, map, region, ring, spot, water } from '../sim/region'
import { hour, named, night, type Vehicle, type Village } from '../sim/state'
import { has, open } from '../sim/life'
import { paint } from './paint'

const colors=[0xffb4a5,0x85d3da,0xffeaaa,0xcbb2e8,0xbdc970,0xf98c6e]
const lightStops=[[0,0x464d8c],[5,0x776b91],[6,0xffc5a0],[8,0xfff5da],[12,0xffffff],[16,0xffe6b3],
  [18,0xffad76],[19.5,0x5b5f97],[22,0x424c82],[24,0x464d8c]] as const
function lighting(w:Village) {
  const now=hour(w), n=lightStops.findIndex(([h])=>now<h)
  const [start,a]=lightStops[n-1]!,[end,b]=lightStops[n]!
  const c=new Color(a).lerp(new Color(b),(now-start)/(end-start))
  if(w.assists.bright&&night(w)) c.lerp(new Color(0xffffff),.2)
  return c.getHex()
}
export function scenery(canvas:HTMLCanvasElement,quality:{tier?:Tier,cap:number}) {
  const stage=new Stage(canvas,atlas(paint),quality), eye=new StreetCamera()
  const b=stage.sprites,m=stage.mask
  let cx=0,cy=0,key='',mesh:ReturnType<typeof buildings>|undefined
  let blocks=map.blocks
  function rebuild(x:number,y:number) {
    key=chunkId(x,y)
    if(mesh) {stage.scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();mesh.material.dispose()}
    blocks=[...ring(x,y)].flatMap(id=>map.chunks.get(id)??[])
    mesh=buildings(blocks)
    stage.scene.add(mesh)
  }
  function render(w:Village,alpha:number,dt:number,reduce:boolean) {
    const x=w.oldX+(w.x-w.oldX)*alpha,y=w.oldY+(w.y-w.oldY)*alpha
    if(key!==chunkId(x,y)) rebuild(x,y)
    const s=1-Math.exp(-5*(dt||1))
    if(Math.hypot(cx-x,cy-y)>15) {cx=x;cy=y}
    cx+=(x+clamp(w.vx*1.4,-6,6)-cx)*s
    cy+=(y+clamp(w.vy*1.4,-6,6)-cy)*s
    eye.height+=((w.kind==='foot'?26:reduce?34:30+3.2*w.speed)-eye.height)*s
    const camera=eye.view(cx,cy,stage.aspect)
    const radius=eye.height*.5*Math.max(1,stage.aspect)+12
    const near=(px:number,py:number,r=0)=>Math.abs(px-cx)<radius+r&&Math.abs(py-cy)<radius+r
    const nightfall=hour(w)>=18 || hour(w)<6, time=w.tick/60
    function flat(id:string,px:number,py:number,z:number,sw:number,sh:number,col=0xffffff,a=1,angle=0) {
      b.put(id,px,z,-py,sw,sh,1,angle,col,a)
    }
    const tile=(id:string,px:number,py:number,z:number,sw:number,sh:number,col=0xffffff)=>{
      if(!near(px,py,Math.max(sw,sh)/2)) return
      const nx=Math.ceil(sw/6),ny=Math.ceil(sh/6)
      for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) {
        const tx=px-sw/2+(i+.5)*sw/nx,ty=py-sh/2+(j+.5)*sh/ny
        if(near(tx,ty,5)) flat(id,tx,ty,z,sw/nx+.03,sh/ny+.03,col)
      }
    }
    for(let i=Math.floor((cx-radius)/8);i<=(cx+radius)/8;i++) for(let j=Math.floor((cy-radius)/8);j<=(cy+radius)/8;j++) {
      const tx=i*8+4,ty=j*8+4
      const field=ty>260||tx>402
      flat('paddy',tx,ty,-.14,8.03,8.03,field?(i+j)%2?0xe4f08f:0xb1cb66:0xb8cb93)
      if(field) {flat('white',tx,ty+3.9,-.13,8,.24,0x6d7c43);flat('white',tx+3.9,ty,-.13,.25,8,0x717c41)}
    }
    for(const h of region.homesteads) tile('earth',h[0]!,h[1]!,-.1,21,17)
    tile('earth',510,127,-.1,126,32)
    tile('earth',110,108,-.1,35,16)
    for(const r of region.water) {
      const [ax=0,ay=0,bx=0,by=0]=r
      const left=Math.max(ax,cx-radius),right=Math.min(bx,cx+radius)
      const bottom=Math.max(ay,cy-radius),top=Math.min(by,cy+radius)
      if(left<right&&bottom<top) {
        for(let i=Math.floor(left/8);i*8<right;i++) for(let j=Math.floor(bottom/8);j*8<top;j++) {
          const x0=Math.max(ax,8*i),x1=Math.min(bx,8*i+8),y0=Math.max(ay,8*j),y1=Math.min(by,8*j+8)
          flat('water',(x0+x1)/2,(y0+y1)/2,-.07,x1-x0+.01,y1-y0+.01)
          for(let k=0;k<3;k++) flat('disc',x0+((time*.5+7*k+i*j)%8),y0+1+k*2.6,-.065,1.4,.09,0xd0efda,.38)
        }
      }
    }
    tile('earth',250,45,-.05,120,30,0xffeab1)
    for(const road of map.roads) {
      if(!near(road.x,road.y,Math.max(road.w,road.d)*.5)) continue
      flat('white',road.x,road.y,-.04,road.w+.7,road.d+.7,0x916d50)
      tile(road.kind==='brick'?'brick':'path',road.x,road.y,-.02,road.w,road.d)
    }
    for(let i=0;i<6;i++) flat('white',110,100.3+i*.42,0,7,.36,i%2?0x9f694c:0xc38c68)
    for(let i=0;i<4;i++) flat('white',104+4*i,99,0,.22,3,0x745036)
    if(near(555,118,6)) flat('bus',555,116,.6,2.5,10,0xffffff,1,Math.PI/2)
    for(const f of blocks) if(near(f.x,f.y,9)) {
      flat('white',f.x+.7,f.y-.7,0,f.w+.4,f.d+.2,0x242536,.22)
      flat('roof',f.x,f.y,f.h+.015,f.w+.3,f.d+.28,f.color)
      if(nightfall) stage.pool.add(f.x,.1,-f.y+f.d/2+1,4,0xffac4e,.55,true)
      if(f.x>=448) {
        const sign=f.x<472?'garage':f.x>520?'clerk':'bazaar'
        flat('white',f.x,f.y+(f.y<124?1:-1)*(f.d/2+.6),1.4,f.w*.8,1.25,
          open(w,sign)?colors[Math.floor(f.x)%6]!:0x696464)
      }
    }
    function tree(tx:number,ty:number,size:number,palm=false) {
      if(!near(tx,ty,size)||water(tx,ty)) return
      const fade=Math.hypot(x-tx,y-ty)<size*.68?.23:1
      flat('disc',tx+.56,ty-.38,.02,size*.94,size*.94,0x263638,.25)
      flat(palm?'palm':'tree',tx,ty,3.9,size,size,0xffffff,fade,tx*.4)
    }
    for(const p of region.homesteads) {
      tree(p[0]!-9,p[1]!+7,5.7);tree(p[0]!+8,p[1]!+6,6.5,true)
    }
    for(let i=0;i<48;i++) {
      tree(i*12+3,116,5.2,i%4!==0)
      tree(i*12+1,134,4.6,i%3===0)
    }
    for(let i=0;i<20;i++) {tree(148+Math.sin(i)*10,301+Math.cos(i*2)*8,4,true);tree(193+i*6,35+Math.sin(i)*3,5.5,true)}
    tree(200,341,16)
    for(let i=0;i<8;i++) flat('basket',358+i%4*1.2,173+Math.floor(i/4)*1.2,.18,.93,.93)
    function person(px:number,py:number,angle:number,tint:number,z=.48,size=1) {
      flat('disc',px+.09,py-.1,.08,.7,.6,0x242332,.38)
      flat('ped-player',px,py,z,size,size,tint,1,angle)
    }
    function vehicle(k:Vehicle,px:number,py:number,angle:number,color:number,driver=true) {
      if(!near(px,py,5)) return
      if(k==='foot') { person(px,py,angle,color);return }
      const [sw,sh]=k==='rickshaw'?[1.18,2.55]:k==='bicycle'?[.77,1.95]:[1.65,6.1]
      flat('disc',px+.12,py-.16,.06,sw,sh,0x202232,.36,angle)
      flat('veh-'+k,px,py,.38,sw,sh,color,1,angle)
      if(driver) person(px+Math.sin(angle)*.24,py+Math.cos(angle)*.24,angle,0xffeec4,.93,.84)
      if(nightfall) stage.pool.add(px,.52,-py,6,0xfdbc74,.82,true,angle,.78)
    }
    for(const v of w.parked) if(has(w,v.kind)) vehicle(v.kind,v.x,v.y,0,0xffffff,false)
    for(const v of w.cars) vehicle(v.kind,v.x,v.y,v.dir*Math.PI/2,colors[v.color]!)
    for(const p of w.crowd) person(p.x,p.y,p.dir,colors[p.color]!)
    for(const p of named(w)) if(near(p.x,p.y)) {
      person(p.x,p.y,p.id,colors[p.id%6]!)
      flat('disc',p.x,p.y,.04,1,1,0xf5cc57,.45)
    }
    for(const p of region.spots) if(near(p.x,p.y)) {
      const active=p.id===(w.job?.to??w.waypoint)
      const col=active?0xffce59:0xfff4c9
      flat('ring',p.x,p.y,.1,2.4,2.4,col,active?1:.52)
      if(nightfall) stage.pool.add(p.x,.1,-p.y,5,0xffc764,.72,true)
      if(active) m.put('arrow',p.x,1,-p.y,1,1,1,Math.PI,col)
    }
    for(const g of w.ghosts) if(!g.gone) {
      if(g.kind==='aleya') m.put('glow',g.x,.6,-g.y,1.4,1.4,1,0,0xffbe4e,.69+Math.sin(time*8)*.25)
      else {
        flat('spirit',g.x,g.y,.65,1.4,1.8,g.kind==='thief'?0x74e8b2:0xcdfafa,.82)
        stage.pool.add(g.x,.3,-g.y,3,0x55d3ff,.8,true)
      }
    }
    if(w.stage===4&&night(w)) {
      flat('lamp',w.guide.x,w.guide.y,.9,.68,.85)
      stage.pool.add(w.guide.x,.3,-w.guide.y,3,0xffbe4e,1,true)
    }
    const angle=w.heading+(w.kind==='foot'&&!reduce?Math.sin(w.walk*6)*.07:0)
    vehicle(w.kind,x,y,angle,0xffffff)
    m.put('ring',x,.17,-y,1.34,1.34,1,0,0xffdb86,.8)
    if(w.ring) m.put('ring',x,.75,-y,4-w.ring*.04,4-w.ring*.04,1,0,0xfff7ac,.52)
    if(nightfall) {
      stage.pool.add(x,.7,-y,2+w.oil*.038,0xffbb62,1,true)
      m.put('glow',x+.35,.75,-y,1,1,1,0,0xffcd5f)
    }
    if(w.swing) m.put('ring',x,.72,-y,5-w.swing*.18,5-w.swing*.18,1,0,0xffc259,w.swing/20)
    const target=spot(w.job?.to??w.waypoint)
    if(distance(w,target)>5) m.put('arrow',x+1.35*(target.x-x)/distance(w,target),1,-y-1.35*(target.y-y)/distance(w,target),
      .62,.77,1,Math.atan2(target.x-x,target.y-y),0xffda73)
    stage.draw(camera,lighting(w),0x334a50,dt)
  }
  return {stage,render,eye}
}
