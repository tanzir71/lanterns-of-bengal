import { Color } from 'three'
import { cameraTuning as cam } from '../content/camera'
import { clamp, distance, type Point } from '../../engine/core/game'
import type { Painting } from '../../engine/render/paintings'
import { atlas } from '../../engine/render/batch'
import { Stage, type Tier } from '../../engine/render/stage'
import { buildings, StreetCamera } from '../../engine/render/street'
import { boatKind, chunkId, flooding, map, region, ring, spot, water } from '../sim/region'
import { riverTraffic } from '../sim/boats'
import { marketDay, festival, monsoon, stop, weather } from '../sim/extras'
import rules from '../content/world/night.json'
import islands from '../content/islands.json'
import { hour, named, night, type Vehicle, type Village } from '../sim/state'
import { has, open } from '../sim/life'
import { errand } from '../sim/neighbours'
import { districtArt, districts, yards } from './districts'
import { footpaths, riverside } from './riverside'
import { ground } from './ground'
import { roofs, roofId } from './roofs'
import { facade, walls } from './walls'
import { paint, signboards } from './paint'
import { people, pedestrian } from './people'
import { household, outfits, type Look } from '../content/people'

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
export function scenery(canvas:HTMLCanvasElement,quality:{tier?:Tier,cap:number},art:Record<string,Painting>={}) {
  const boards=signboards(region.spots)
  const stage=new Stage(canvas,atlas({...paint,...districtArt,...ground,...roofs,...walls,...people,...art,...boards}),quality), eye=new StreetCamera()
  const b=stage.sprites,m=stage.mask
  const framing={zoom:cam.defaultZoom}
  let started=false
  let cx=0,cy=0,key='',mesh:ReturnType<typeof buildings>|undefined
  let blocks=map.blocks
  function rebuild(x:number,y:number) {
    key=chunkId(x,y)
    if(mesh) {stage.scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();mesh.material.dispose()}
    blocks=[...ring(x,y)].flatMap(id=>map.chunks.get(id)??[])
    mesh=buildings(blocks)
    stage.scene.add(mesh)
  }
  function render(w:Village,alpha:number,dt:number,reduce:boolean,turn?:Point) {
    const x=w.oldX+(w.x-w.oldX)*alpha,y=w.oldY+(w.y-w.oldY)*alpha
    if(key!==chunkId(x,y)) rebuild(x,y)
    const onRoad=cam.riding+(reduce?0:w.speed*cam.speedRise)
    const height=w.kind==='foot'?cam.onFoot:Math.min(cam.top,onRoad)
    const targetHeight=Math.min(cam.maxHeight,height*100/framing.zoom)
    // Start at the requested field of view, then ease changes of vehicle and pace.
    if(!started||!dt||reduce) eye.height=targetHeight
    else eye.height+=(targetHeight-eye.height)*(1-Math.exp(-cam.rate*dt))
    const tangent=Math.tan(eye.fov*Math.PI/360)
    const half=eye.height*tangent
    const ahead=reduce?0:w.kind==='foot'?cam.footLead:cam.rideLead
    const s=!dt||!started||Math.hypot(cx-x,cy-y)>15?1:1-Math.exp(-cam.followRate*dt)
    // Bound the lead by what fits on each axis, even while rotating a phone.
    const follow=(p:number,old:number,speed:number,extent:number)=>{
      const limit=Math.min(extent*cam.leadFraction,cam.maxLead)
      const target=p+clamp(speed*ahead,-limit,limit)
      return clamp(old+(target-old)*s,p-extent*.5,p+extent*.5)
    }
    cx=follow(x,cx,w.vx,half*stage.aspect)
    cy=follow(y,cy,w.vy,half)
    started=true
    const camera=eye.view(cx,cy,stage.aspect)
    // The far corners of a tilted view see beyond the straight-down footprint.
    const tilt=eye.tilt*Math.PI/180
    const far=half/(Math.cos(tilt)-Math.sin(tilt)*tangent)
    const spanX=Math.min(cam.maxExtent,far*stage.aspect+cam.margin)
    const spanY=far/Math.cos(tilt)+cam.margin
    const near=(px:number,py:number,r=0)=>Math.abs(px-cx)<spanX+r&&Math.abs(py-cy)<spanY+r
    const nightfall=hour(w)>=18 || hour(w)<6, time=w.tick/60
    function flat(id:string,px:number,py:number,z:number,sw:number,sh:number,col=0xffffff,a=1,angle=0) {
      const aspect=art[id]?.aspect
      const repeated=id.startsWith('gnd-')||id.startsWith('roof-')||id==='anchor-ow-paddy'||id==='anchor-ow-tin'
      if(aspect&&!repeated) {
        sw=Math.min(sw,sh*aspect);sh=sw/aspect
      }
      const period=repeated?2:0
      b.put(id,px,z,-py,sw,sh,1,angle,col,a,.5,.5,period)
    }
    function wick(px:number,py:number,h:number,range:number) {
      flat('lamp',px,py,h,.52,.68)
      stage.pool.add(px,h*.45,-py,range,0xffba52,.88,true)
      m.put('glow',px,h,-py,1.8,1.8,1,0,0xffc65c,.67)
      for(let k=0;k<3;k++) {
        const phase=k*2.1+px+(reduce?0:time*(1.5+k*.3))
        m.put('disc',px+.62*Math.cos(phase),h+.1,-py+.53*Math.sin(phase*1.8),.09,.07,1,phase,0xffefb4,.87)
      }
    }
    const tile=(id:string,px:number,py:number,z:number,sw:number,sh:number,col=0xffffff)=>{
      if(!near(px,py,Math.max(sw,sh)/2)) return
      flat(id,px,py,z,sw,sh,col)
    }
    for(let i=Math.floor((cx-spanX)/8);i<=(cx+spanX)/8;i++) for(let j=Math.floor((cy-spanY)/8);j<=(cy+spanY)/8;j++) {
      const tx=i*8+4,ty=j*8+4
      const field=ty>260||tx>402
      const id=field?(i*3+j)%7===0?'gnd-paddy-stubble':'anchor-ow-paddy':'gnd-grass'
      flat(id,tx,ty,-.14,8.01,8.01,field?(i+j)%2?0xfffddc:0xdeddaf:0xe0edca)
      if(field) {flat('white',tx,ty+3.9,-.13,8,.24,0x6d7c43);flat('white',tx+3.9,ty,-.13,.25,8,0x717c41)}
    }
    for(const h of region.homesteads) tile('gnd-courtyard-earth',h[0]!,h[1]!,-.1,21,17)
    tile('gnd-market-ground',510,127,-.1,126,32)
    yards(flat,near)
    tile('gnd-market-ground',426,152,-.1,23,36)
    tile('gnd-mud-bank',region.size[0]!/2,101,-.11,region.size[0]!,4)
    tile('gnd-courtyard-earth',110,108,-.1,35,16)
    footpaths(flat,near)
    for(const r of region.water) {
      const [ax=0,ay=0,bx=0,by=0]=r
      const left=Math.max(ax,cx-spanX),right=Math.min(bx,cx+spanX)
      const bottom=Math.max(ay,cy-spanY),top=Math.min(by,cy+spanY)
      if(left<right&&bottom<top) {
        for(let i=Math.floor(left/8);i*8<right;i++) for(let j=Math.floor(bottom/8);j*8<top;j++) {
          const x0=Math.max(ax,8*i),x1=Math.min(bx,8*i+8),y0=Math.max(ay,8*j),y1=Math.min(by,8*j+8)
          const river=ay===0||ax===317, sw=x1-x0, sh=y1-y0
          flat(river?'gnd-water-river':'gnd-water-pond',(x0+x1)/2,(y0+y1)/2,-.07,sw+.01,sh+.01)
          if(!river) {
            // Keep bank vegetation inside the same water bounds the boat uses.
            const band=Math.min(sw,sh,1.25+.45*Math.cos(i*7+j*3))
            if(x0===ax||x1===bx) flat('gnd-marsh-grass',x0===ax?ax+band/2:bx-band/2,(y0+y1)/2,-.064,band,sh)
            if(y0===ay||y1===by) flat('gnd-marsh-grass',(x0+x1)/2,y0===ay?ay+band/2:by-band/2,-.063,sw,band)
          }
          if(sw<1.6||sh<.5) continue
          for(let k=0;k<3;k++) {
            const beat=i*7.3+j*4.1+k*5.8+(reduce?0:time*(river?.72:.33))
            const ripple=x0+.76+(sw-1.52)*(.5+.5*Math.sin(beat))
            flat('disc',ripple,y0+sh*(k+.5)/3,-.06,.96+.47*Math.cos(beat),.068,0xd0efda,.28+.15*Math.sin(beat*4))
          }
        }
      }
    }
    if(monsoon(w)) {
      tile('gnd-water-pond',261,297,-.055,46,58)
      tile('gnd-water-pond',334,297,-.055,92,58)
    }
    tile('gnd-sand',250,45,-.05,120,30)
    for(const road of map.surfaces) {
      if(!near(road.x,road.y,Math.max(road.w,road.d)*.5)) continue
      flat('white',road.x,road.y,-.04,road.w+.7,road.d+.7,0x916d50)
      const paved=road.x>576&&road.kind!=='trail'
      tile(paved?'gnd-asphalt-worn':road.kind==='brick'?'gnd-brick-herringbone':'gnd-dirt-track',road.x,road.y,-.02,road.w,road.d)
      if(road.x>1600&&road.w>road.d) for(const sign of [-1,1])
        tile('gnd-footpath-slab',road.x,road.y+sign*(road.d/2+.78),-.01,road.w,1.56)
    }
    riverside(flat,near,reduce?0:time,nightfall)
    districts(flat,near,reduce?0:time,nightfall)
    if(near(119,108,8)) {
      // A small rice nursery on the dry side of the landing steps.
      flat('earth',119,108,.001,8.8,6.8,0xa3ad87)
      for(let i=0;i<4;i++) for(let j=0;j<3;j++)
        flat('anchor-ow-paddy',116+i*2,106+j*2,.012,2.015,2.015,0xc2cc88)
    }
    tile('gnd-ghat-steps',110,101.3,0,7,2.55)
    for(let i=0;i<4;i++) flat('white',104+4*i,99,0,.22,3,0x745036)
    if(near(555,118,6)) flat('bus',555,116,.6,2.5,10,0xffffff,1,Math.PI/2)
    for(const id of ['launch','port','launchcity']) {
      const dock=spot(id)
      if(!near(dock.x,dock.y,24)) continue
      for(let j=0;j<18;j++) flat('white',dock.x,100+j*.36,.07,9,.33,j%2?0x805635:0xa46d40)
      for(let j=0;j<3;j++) flat('veh-engineboat',dock.x-9-j*3,96-.3*j,.28,1.5,6,colors[j]!,1,.14)
      for(let j=0;j<5;j++) flat('basket',dock.x+6+j,103+j%2,.29,1.3,1.3)
    }
    if(near(1300,260,36)) for(let i=0;i<3;i++) {
      const px=1280+17*i,py=247
      tile('brick',px,py,.03,12,11)
      flat('disc',px,py,1,6,6,0x73382c)
      flat('disc',px,py,4.7,3,3,0xc86543)
      flat('disc',px,py,4.8,2,2,0x40252c)
      for(let k=0;k<4;k++) flat('glow',px+1.5*k,py+Math.cos(k+time)*.8,5+k*.42,4+k,4+k,0x988f80,.4)
    }
    for(const id of ['station','terminus']) {
      const station=spot(id)
      if(!near(station.x,station.y,36)) continue
      for(let j=-30;j<=30;j++) flat('white',station.x+j,station.y+6,.015,.24,2.6,0x795236)
      for(const dy of [5.1,6.9]) flat('white',station.x,station.y+dy,.04,62,.13,0x404345)
      for(let j=-1;j<=1;j++) flat('carriage',station.x+11*j,station.y+6,.7,3.1,11,0xffffff,1,Math.PI/2)
    }
    if(near(426,152,18)&&(marketDay(w)||festival(w))) {
      for(let i=0;i<14;i++) {
        const px=419+(i%2)*14,py=140+Math.floor(i/2)*4
        flat('white',px,py,.3,4,3,colors[i%6]!)
        for(let k=0;k<3;k++) flat('basket',px+k-1,py,.5,.82,.82)
      }
    }
    if(w.extras.home) flat('anchor-ow-tin',115,186,3.7,5,6,islands.paint[w.extras.home]!)
    for(const p of islands.tokens) {
      const point=spot(p)
      if(near(point.x,point.y)&&!w.extras.tokens.includes(p)) m.put('flare',point.x+1,.7,-point.y,1.2,1.5,1,0,0xf6ce73)
    }
    for(const f of blocks) if(near(f.x,f.y,9)) {
      flat('white',f.x+.7,f.y-.7,0,f.w+.4,f.d+.2,0x242536,.22)
      const sign=f.x<472?'garage':f.x>520?'clerk':'bazaar'
      const trading=open(w,sign)
      facade(stage.cutouts,f,camera.position,trading,nightfall)
      const roof=roofId(f)
      flat(roof,f.x,f.y,f.h+.015,f.w+.3,f.d+.28)
      if(roof.startsWith('roof-concrete')) {
        for(const s of [-1,1]) {
          flat('white',f.x+s*f.w/2,f.y,f.h+.08,.18,f.d+.3,0xd2c6af)
          flat('white',f.x,f.y+s*f.d/2,f.h+.08,f.w+.3,.18,s<0?0xe3d9c1:0x887666)
        }
      } else {
        flat('white',f.x,f.y-f.d*.25,f.h+.028,f.w+.3,f.d*.5,0x322535,.19)
        flat('white',f.x,f.y,f.h+.038,f.w+.38,.17,roof==='roof-thatch'?0x967344:0xbfc2ae)
      }
      if(f.h>6&&f.x>1600) {
        flat('disc',f.x+2.1,f.y+1.3,f.h+.05,2.2,2.2,0x223445)
        flat('disc',f.x+2.1,f.y+1.3,f.h+.95,1.94,1.94,0x485a5d)
        flat('disc',f.x+2.1,f.y+1.3,f.h+1,.75,.75,0x253849)
      }
      if(nightfall) stage.pool.add(f.x,.1,-f.y+f.d/2+1,4,0xffac4e,.55,true)
      if(f.x>=448) {
        flat('white',f.x,f.y+(f.y<124?1:-1)*(f.d/2+.6),1.4,f.w*.8,1.25,
          trading?colors[Math.floor(f.x)%6]!:0x696464)
      }
    }
    function tree(tx:number,ty:number,size:number,palm=false) {
      if(!near(tx,ty,size)||water(tx,ty)) return
      const fade=Math.hypot(x-tx,y-ty)<size*.68?.23:1
      flat('disc',tx+.56,ty-.38,.02,size*.94,size*.94,0x263638,.25)
      flat(palm?'anchor-ow-palm':'tree',tx,ty,3.9,size,size,0xffffff,fade,tx*.4)
    }
    for(const p of region.homesteads) {
      tree(p[0]!-9,p[1]!+7,5.7);tree(p[0]!+8,p[1]!+6,6.5,true)
    }
    for(let i=0;i<48;i++) {
      tree(i*12+3,116,5.2,i%4!==0)
      tree(i*12+1,134,4.6,i%3===0)
    }
    for(let i=0;i<20;i++) {tree(148+Math.sin(i)*10,301+Math.cos(i*2)*8,4,true);tree(193+i*6,35+Math.sin(i)*3,5.5,true)}
    tree(106,103,4.8,true)
    tree(200,341,16)
    for(let i=0;i<8;i++) flat('basket',358+i%4*1.2,173+Math.floor(i/4)*1.2,.18,.93,.93)
    function person(px:number,py:number,angle:number,look:Look,z=.48,size=1,d=0,speed=0) {
      if(near(px,py,1)) pedestrian(b,look,px,py,angle,z,d,reduce?0:speed,size,z>.7)
    }
    function vehicle(k:Vehicle,px:number,py:number,angle:number,color:number,driver=true) {
      if(!near(px,py,5)) return
      if(k==='foot') { person(px,py,angle,'ped-player',.48,1,w.walk,w.speed);return }
      const [sw,sh]=k==='bus'?[2.5,10]:k==='launch'?[3.5,12]:k==='nouka'?[1.4,6]:boatKind(k)?[1.65,6.1]:
        k==='bicycle'||k==='motorbike'?[.8,1.97]:k==='rickshaw'?[1.1,2.4]:[1.65,3.25]
      flat('disc',px+.12,py-.16,.06,sw,sh,0x202232,.36,angle)
      flat(k==='bus'?'bus':k==='rickshaw'||k==='nouka'?'anchor-ow-'+k:'veh-'+k,px,py,.38,sw,sh,color,1,angle)
      // Only exposed seats need a visible rider. Keep the driver off closed roofs.
      if(driver&&['bicycle','motorbike','rickshaw','nouka'].includes(k)) {
        const seat=k==='nouka'?-1.72:k==='rickshaw'?.46:.08
        const look=k===w.kind&&px===x&&py===y?'ped-player':boatKind(k)?'ped-boatman':'ped-man-lungi'
        person(px+Math.sin(angle)*seat,py+Math.cos(angle)*seat,angle,look,.93,.84)
      }
      if(nightfall) stage.pool.add(px,.52,-py,6,0xfdbc74,.82,true,angle,.78)
    }
    for(const v of riverTraffic(w,monsoon(w))) if(!v.under&&near(v.x,v.y,6)) {
      vehicle(v.kind,v.x,v.y,v.angle,colors[v.color]!)
      if(v.kind==='nouka') person(v.x+Math.sin(v.angle),v.y+Math.cos(v.angle),v.angle,'ped-man-panjabi',.85,.78)
    }
    for(const v of w.parked) if(has(w,v.kind)) vehicle(v.kind,v.x,v.y,0,0xffffff,false)
    for(const v of w.cars) vehicle(v.kind,v.x,v.y,v.dir,colors[v.color]!)
    for(const p of w.crowd) person(p.x,p.y,p.dir,outfits[1+Math.abs(p.id)%8]!, .48,1,p.s,p.queue||p.wait?0:p.speed)
    const responder=w.extras.respondent
    if(w.trouble&&responder&&near(responder.x,responder.y)) {
      person(responder.x,responder.y,Math.atan2(x-responder.x,y-responder.y),'ped-man-panjabi')
      m.put('ring',responder.x,.2,-responder.y,1.5,1.5,1,0,0xff8159)
    }
    const neighbours=named(w)
    for(const p of neighbours) if(near(p.x,p.y)) {
      flat('disc',p.x,p.y,.04,1,1,0xf5cc57,.33)
      const facing=Math.hypot(x-p.x,y-p.y)<3.5?Math.atan2(x-p.x,y-p.y):Math.PI*1.5-p.id*2.4
      person(p.x,p.y,facing,household[p.id]!)
      if(errand(w,p.id)) m.put('flare',p.x,1.3,-p.y-.82,.47,.54,1,0,0xffce62)
    }
    for(const p of region.spots) if(near(p.x,p.y)) {
      const active=p.id===(stop(w))
      const col=active?0xffce59:0xfff4c9
      if(boards['sign-'+p.id]&&eye.height<43) {
        // Leave clear space for a shopkeeper on the north side of the meeting point.
        const sy=p.y+3.45
        const clear=(actor:Point)=>Math.max(Math.abs(actor.x-p.x)-3.4,Math.abs(actor.y-sy)-1.32)
        let gap=clear(w)
        for(const npc of neighbours) gap=Math.min(gap,clear(npc))
        for(const npc of w.crowd) gap=Math.min(gap,clear(npc))
        const opacity=clamp(gap+.22,.22,active?1:.88)*clamp((43-eye.height)/4,0,1)
        flat('sign-'+p.id,p.x,sy,1.82,5.6,1.16,0xffffff,opacity)
      }
      flat('ring',p.x,p.y,.1,2.4,2.4,col,active?1:.52)
      if(nightfall&&!['river','beel','flood','pond','grove','banyan'].includes(p.id)) wick(p.x+1.1,p.y-.7,.8,5)
      if(active) m.put('arrow',p.x,1,-p.y,1,1,1,Math.PI,col)
    }
    for(const g of w.ghosts) if(!g.gone) {
      if(g.kind==='aleya') {
        const offbeat=reduce?.76:.6+Math.sin(time*7.4+g.x)*.24+Math.sin(time*3.3)*.13
        flat('lamp',g.x,g.y,.65,.52,.68,0xffe5b0,offbeat)
        m.put('glow',g.x,.68,-g.y,1.8,1.8,1,0,0xffc65c,offbeat)
      }
      else {
        flat('spirit',g.x,g.y,.65,1.4,1.8,g.kind==='thief'?0x74e8b2:0xcdfafa,.82)
        stage.pool.add(g.x,.3,-g.y,3,0x55d3ff,.8,true)
      }
    }
    if(w.stage===4&&night(w)) {
      const g=w.guide,next=rules.guidePath[g.step]
      if(next) {
        const a=Math.atan2(next[0]!-g.x,next[1]!-g.y)
        flat('guide',g.x,g.y,.87,1.22,1.31,0xffffff,.9,a)
        wick(g.x+.44*Math.cos(a),g.y-.44*Math.sin(a),1.1,4)
      } else {
        flat('white',g.x-.52,g.y,.21,.63,.47,0x839097)
        flat('white',g.x-.52,g.y,.23,.08,.47,0xfac366)
        wick(g.x+.65,g.y,.45,5)
      }
    }
    const angle=w.heading
    if(boatKind(w.kind)&&w.speed>.22&&!reduce) {
      const dx=Math.sin(angle),dy=Math.cos(angle), strength=Math.min(1,w.speed/3)
      const beam=w.kind==='launch'?1.64:.65
      for(let n=0;n<9;n++) for(const side of [-1,1]) {
        const t=((time*.64+n/9)%1), trail=(w.kind==='launch'?4:1.5)+t*(1.8+strength*4)
        const spread=side*(beam+t*1.38)
        const px=x-dx*trail+dy*spread,py=y-dy*trail-dx*spread
        if(water(px,py)||monsoon(w)&&flooding(px,py)) flat('disc',px,py,.01,.09+t*.13,.69,
          0xe1f4db,strength*.65*(1-t),angle-side*.28)
      }
    }
    vehicle(w.kind,x,y,angle,w.kind==='foot'?0xffffff:islands.paint[w.extras.coat]!)
    if(w.job?.escort&&w.kind==='foot') person(x-.91*Math.cos(angle),y+.91*Math.sin(angle),angle,'ped-woman-kameez',.48,1,w.walk,w.speed)
    if(w.job?.type==='fare'||w.job?.type==='ferry'||w.stage===2&&w.kind==='nouka') {
      const count=w.job?.count??1
      for(let i=0;i<count;i++) {
        if(w.kind!=='nouka'&&w.kind!=='rickshaw'&&w.kind!=='motorbike'&&w.kind!=='bicycle') break
        const seat=w.kind==='nouka'?1.66-Math.floor(i/2)*.78:-.67
        const offset=count>1?(i%2?-.25:.25):0
        person(x+seat*Math.sin(angle)+offset*Math.cos(angle),y+seat*Math.cos(angle)-offset*Math.sin(angle),
          angle,outfits[1+(i+2)%8]!,.76,count>1?.58:.76)
      }
    }
    if(w.kind==='rickshaw'&&w.extras.hood) for(let i=-1;i<=1;i++)
      flat(w.extras.hood===1?'disc':'flare',x-.8*Math.sin(angle)+i*.28*Math.cos(angle),y-.8*Math.cos(angle)-i*.28*Math.sin(angle),
        .6,.2,.24,0xffde74,1,angle)
    m.put('ring',x,.17,-y,1.34,1.34,1,0,0xffdb86,.8)
    if(w.ring) m.put('ring',x,.75,-y,4-w.ring*.04,4-w.ring*.04,1,0,0xfff7ac,.52)
    if(nightfall&&w.oil>0) {
      const dx=.34*Math.cos(angle)+.18*Math.sin(angle),dy=-.34*Math.sin(angle)+.18*Math.cos(angle)
      stage.pool.add(x+dx,.7,-y-dy,2+w.oil*.038,0xffbb62,1,true)
      m.put('glow',x+dx,.75,-y-dy,1,1,1,0,0xffcd5f)
    }
    if(w.swing) m.put('ring',x,.72,-y,5-w.swing*.18,5-w.swing*.18,1,0,0xffc259,w.swing/20)
    const target=turn??(w.stage===4&&stop(w)==='banyan'?w.guide:spot(stop(w)))
    if(!w.extras.confusion&&distance(w,target)>2.3) m.put('arrow',x+1.35*(target.x-x)/distance(w,target),1,-y-1.35*(target.y-y)/distance(w,target),
      .62,.77,1,Math.atan2(target.x-x,target.y-y),0xffda73)
    if(w.extras.bamboo) flat('white',150,302,.3,14,.4,0x9ba259)
    if(w.extras.confusion) flat('spirit',360,124,.8,2,2.6,0x9ed0cf,.76)
    if(w.extras.nishi) flat('spirit',x-2,y-2,.7,1.5,2,0x98bacf,.65)
    if(night(w)&&w.extras.warnings.includes('brahmo')) flat('spirit',197,340,.4,1.7,2.2,0xffe5ad,.7)
    const sky=weather(w)
    if(sky===1||sky===3) m.put('white',cx,6,-cy,spanX*2,spanY*2,1,0,0x9caab0,sky===1?.31:.12)
    if(sky>=2) for(let i=0;i<(sky===3?235:115);i++) {
      const offset=i*31.7, fall=reduce?0:time
      const px=cx+spanX*(((offset+fall*2)%80)/40-1),py=cy+spanY*(1-((i*13.67+fall*17)%40)/20)
      m.put('white',px,3,-py,.025,.72,1,-.2,0xbfdce1,.46)
    }
    stage.draw(camera,lighting(w),0x334a50,dt)
  }
  return {stage,render,eye,framing}
}
