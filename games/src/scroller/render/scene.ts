import { Color, OrthographicCamera } from 'three'
import { approach, clamp } from '../../engine/core/game'
import type { Painting } from '../../engine/render/paintings'
import { atlas } from '../../engine/render/batch'
import { Stage, type Tier } from '../../engine/render/stage'
import { swingArc } from '../content/encounters'
import { base, width } from '../content/routes'
import { blocked, feet, puzzleGate, radius, wickX, type Walk } from '../sim/world'
import { figure } from './rig'
import { cargo, cutout } from './carrier'
import { paint } from './paint'
import { bankScene, banks } from './banks'
import { distant } from '../content/banks'
import { apparition, shroud } from './spectre'
import { kit, terrain } from './terrain'
import { transport } from '../../engine/render/street'

export function riverScene(canvas:HTMLCanvasElement,quality:{tier?:Tier,cap:number},study?:Record<string,Painting>) {
  const stage=new Stage(canvas,atlas({...paint,...kit,...banks,...transport,'spirit-sv-drifter':shroud,...study,...cutout(study?.['anchor-sv-boy'])}),quality)
  const aspect=(id:string,fallback:number)=>study?.[id]?.aspect??fallback
  const camera=new OrthographicCamera(-1,1,1,-1,.1,160)
  const b=stage.sprites, m=stage.mask
  let cx=0,cy=0, last=0, face=1, look=0, zoom=1, viewW=0,viewH=0
  let previous:Walk|undefined
  function project(x:number,y:number) {
    const p=stage.pointer(x,y)
    return {x:cx+(p.x/stage.width-.5)*viewW,y:cy+(p.y/stage.height-.5)*viewH}
  }
  function follow(w:Walk,x:number,y:number,dt:number) {
    const riding=feet(w)?.tile==='boat'
    if(previous!==w || Math.abs(cx-x)>Math.max(viewW,800)) {
      cx=x; cy=y-135; last=x; face=w.face; previous=w; look=0
    }
    if((x-last)*face>0) last=x
    if((x-last)*face<-48) { face=-face;last=x }
    const delta=Math.min(dt||1/120,1/24)
    zoom=approach(zoom,riding&&!w.reduce?.9:1,.11*delta)
    viewH=540/zoom; viewW=stage.aspect*viewH
    const ahead=Math.min(viewW*.13,127)
    look+=((riding?0:face*ahead)-look)*(1-Math.exp(-4.6*delta))
    const diff=x+look-cx
    cx+=(diff-clamp(diff,-19,19))*(1-Math.exp(-8*delta))
    const start=viewW/2-Math.min(viewW*.24,275)
    cx=clamp(cx,start,Math.max(start,w.length-viewW/2+12))
    const targetY=feet(w)?y-135:clamp(cy,y-224,y-42)
    cy+=(targetY-cy)*(1-Math.exp(-5.4*delta))
    const px=viewH/stage.height
    const shake=w.reduce?0:Math.sin(w.feedback*2)*(w.feedback/15)**2
    camera.position.set(Math.round((cx+shake)/px)*px,-Math.round(cy/px)*px,60)
    camera.left=-viewW/2; camera.right=viewW/2; camera.top=viewH/2; camera.bottom=-viewH/2
    camera.updateProjectionMatrix()
  }
  function render(w:Walk,alpha:number,dt:number) {
    const x=w.oldX+(w.x-w.oldX)*alpha,y=w.oldY+(w.y-w.oldY)*alpha, clock=w.reduce?0:w.tick/120
    follow(w,x,y,dt)
    const chapter=w.route.chapter
    const morning=w.route.id==='walk-13'?0:w.route.id==='walk-14'?1:2
    const dawn=chapter===5?clamp((morning+x/w.end)/3,0,1):0
    const sun=clamp((dawn-.5)*2,0,1)
    const art=w.route.id==='art'
    const left=cx-viewW/2,right=cx+viewW/2
    const visible=(at:number,margin=330)=>at>=left-margin&&at<=right+margin
    const rect=(x:number,y:number,sx:number,sy:number,col:number,a=1,rot=0)=>b.put('white',x,-y,0,sx,sy,0,rot,col,a)
    const orb=(x:number,y:number,r:number,color:number,a:number)=>m.put('glow',x,-y,9,r,r,0,0,color,a)
    b.put('sky',cx,-cy,-10,viewW+8,viewH+8)
    if(dawn) b.put('dawn',cx,-cy,-9.8,viewW+8,viewH+8,0,0,0xffffff,dawn)
    const moon=cx+viewW*.22, moonY=cy-viewH*(.28-.32*dawn)
    b.put('moon',moon,-moonY,-9,72,72,0,0,0xfff6da,1-dawn)
    m.put('moon',moon,-moonY,-9,72,72,0,0,0xfff9da,.42*(1-dawn))
    orb(moon,moonY,188,0xffedae,.22*(1-dawn))
    const sunrise=cx+viewW*.11, sunY=base-89-165*sun
    if(sun) {
      b.put('disc',sunrise,-sunY,-9,87,87,0,0,0xffecad,sun)
      orb(sunrise,sunY,270,0xffce88,.29*sun)
      for(let i=0;i<9;i++) {
        const fx=left+((viewW*(.4+i*.044)+clock*16)%viewW)
        const fy=base-311+Math.abs(i-4)*13+Math.sin(i+clock)*3
        for(const sign of [-1,1]) rect(fx+sign*4,fy,9,2,0x373249,sun,sign*(.46*Math.sin(i+clock*3)-.24))
      }
    }
    for(let i=0;i<64;i++) {
      const sx=left+((i*197-cx*.03)%viewW+viewW)%viewW
      m.put('disc',sx,-cy+70+(i*47)%233,0,2,2,0,0,0xffefbd,(1-dawn)*(.4+.3*Math.sin(i+clock)))
    }
    const horizon=base-distant.horizon
    for(let layer=0;layer<2;layer++) {
      const speed=layer?.32:.12, period=distant.period*(layer?1:.77),offset=cx*(1-speed)
      const col=layer?0x91a7aa:0xa7b6d4
      for(let i=Math.floor((left-offset)/period);i*period+offset<right;i++) {
        const at=i*period+offset
        b.put('thicket',at,-horizon,-8,period+1,layer?148:211,0,0,col,layer?.96:.61,0,0)
        for(const dx of [86,196,482,684]) {
          const h=83+33*Math.sin(i*17+dx)
          b.put('palm',at+dx,-horizon+22,-8,h,h*1.43,0,0,0x435568,.86,.5,0)
        }
        if(layer) for(const dx of [218,312,588]) {
          const h=39+14*Math.cos(dx*i)
          b.put('house',at+dx,-horizon+3,-7,1.66*h,h,0,0,0x667282,1,.5,0)
          for(const sign of [-1,1]) m.put('disc',at+dx+sign*h*.42,-horizon+h*.37,-7,4,5,0,0,0xffb45e,.67)
        }
      }
    }
    b.put('haze',cx,-horizon+21,-6.5,viewW+4,95,0,0,0xa2bcca,.55)
    b.put('river',cx,-horizon,-6,viewW+6,500,0,0,0xffffff,1,.5,1)
    for(let i=0;i<100;i++) {
      const sy=horizon+(i*31%190),sx=left+((i*89+Math.sin(clock+i)*6-cx*.29)%viewW+viewW)%viewW
      rect(sx,sy,i%5*9+3,1+i%2,Math.abs((sun>.2?sunrise:moon)-sx)<68?0xf9dba6:0xbed2bf,.36)
    }
    const reflection=(at:number,amount:number)=>{
      for(let i=0;i<13;i++) {
        const glint=Math.sin(clock*1.6+i*2.3+at)
        rect(at+13*glint,base+19+i*6,8+(1+glint)*15,2,0xffcc6b,amount*(1-i/14))
      }
    }
    for(const lamp of w.lamps) if(lamp.lit&&visible(lamp.x,200)) reflection(lamp.x,.73)
    if(feet(w)?.tile==='boat') reflection(x,.6)
    if(sun) reflection(sunrise,sun)
    for(let i=Math.floor(left/width)-1;i<=Math.ceil(right/width)+1;i++) {
      const at=i*width
      const tile=w.route.chunks[i]
      if(!tile) continue
      bankScene(stage,w,i,tile)
      if(tile==='rope') {
        const pivot=at+210,high=base-294
        const held=w.rope>0&&Math.abs(w.ropeX-pivot)<185
        const dx=(held?x:at+112)-pivot,dy=(held?y-89:base-90)-high
        rect(pivot+dx/2,high+dy/2,5,Math.hypot(dx,dy),0xb4985d,1,Math.atan2(dx,dy))
        b.put('ring',pivot+dx,-high-dy,2,21,22,0,0,0xffd278)
      }
    }
    if(left<0) terrain(b,{area:-1,x:-540,y:base,w:540,one:false,tile:'bank',origin:-540},chapter)
    for(const g of w.ground) {
      if(!visible(g.x,560)) continue
      if(g.tile==='boat') {
        b.put('boat',g.x+g.w/2,-g.y-32,0,g.w+68,90,0,0,0xffffff,1,.5,0)
        rect(g.x+g.w/2,g.y+4,g.w,8,0xbb8042)
      } else if(g.tile==='cart') {
        b.put('rickshaw',g.x+58,-g.y-39,0,138,155,0,0,0xffffff,1,.5,0)
        rect(g.x+g.w/2,g.y+3,g.w,7,0xb37636)
      } else terrain(b,g,chapter)
      if(g.tile==='marsh'&&g.y>base) rect(g.x+g.w/2,base+8,g.w,32,0x5096b2,.55)
    }
    if(w.order.length&&visible(puzzleGate,520)) {
      for(const [i,slot] of w.order.entries()) {
        const px=wickX(slot),py=base-87,lit=i<w.wicksLit
        rect(px,py+34,6,79,0x895239)
        b.put('part-sv-lantern',px,-py,2,43*aspect('part-sv-lantern',32/43),43,0,0,lit?0xffcd74:0x84757b)
        if(lit) { stage.pool.add(px,-py,2,131,0xffaa43);orb(px,py,99,0xffa738,.63) }
        if(i===w.wicksLit) for(let j=0;j<7;j++) {
          const t=clock*2+j*.897
          const xx=px+Math.cos(t)*24,yy=py-41+Math.sin(t)*14
          m.put('disc',xx,-yy,4,4,5,0,0,0xffff86)
          orb(xx,yy,21,0xffec6c,.72)
        }
      }
      rect(puzzleGate+7,base-88,9,176,0x886037)
      for(let j=0;j<3;j++) rect(puzzleGate+30,base-(blocked(w)?28:145)-j*11,78,8,0xc9974c)
    }
    if(!w.gate) {
      for(let i=0;i<4;i++) rect(1225+i*13,base-46,8,92,0xab703b)
      rect(1244,base-56,66,9,0xdea050)
    }
    for(const lamp of w.lamps) if(visible(lamp.x)) {
      const lx=lamp.x, ly=lamp.y-151
      rect(lx-28,ly+65,7,174,0x49332e);rect(lx-12,ly-21,47,6,0x8c5c36)
      rect(lx-18,ly-11,4,29,0x9f7645,.95,.76)
      for(const dy of [-18,5,127]) rect(lx-28,ly+dy,9,6,0xd29a54)
      b.put('part-sv-lantern',lx,-ly,2,34*aspect('part-sv-lantern',24/34),34,0,0,lamp.lit?0xffdb86:0x5e5960)
      if(lamp.lit) {
        stage.pool.add(lx,-ly,2,206,0xffba59,.97)
        orb(lx,ly,130,0xff9229,.52);m.put('disc',lx,-ly,4,10,15,0,0,0xffeda2)
        for(let i=0;i<4;i++) m.put('disc',lx+Math.sin(i+clock)*42,-ly+Math.cos(i*5+clock)*22,2,3,3,0,0,0xffdf81)
      }
    }
    for(const p of w.pickups) if(visible(p.x)) {
      if(p.got) {
        if(p.taken<0||w.reduce||w.tick-p.taken>=72) continue
        const f=(w.tick-p.taken+alpha)/72
        // Fireflies first spread out, then curve toward the moving lantern.
        const spread=48*Math.sin(Math.PI*f)
        for(let i=0;i<(p.kind==='jar'?9:5);i++) {
          const angle=i*2.4+f*1.6,progress=f*f
          const xx=p.x+(x+w.face*21-p.x)*progress+spread*Math.cos(angle)
          const yy=-p.y+(p.y-y+51)*progress+spread*(1.22+Math.sin(angle))
          const color=p.kind==='jar'?0xfff885:0xffc362
          m.put('glow',xx,yy,8,22,22,0,0,color,1-f)
          m.put('disc',xx,yy,8,4,4,0,0,0xfff9c2,1-f*f)
        }
        continue
      }
      const id=p.kind==='memory'?'letter':p.kind==='jar'?'anchor-sv-jar':p.kind, py=p.y-(p.kind==='can'?0:Math.sin(clock*2+p.x)*2)
      stage.pool.add(p.x,-py,2,67,0xffef94,.82)
      const height=p.kind==='can'?31:p.kind==='memory'?27:36
      b.put('disc',p.x,-p.y-height*.64,1,35,6,0,0,0x171723,.33)
      b.put(id,p.x,-py,3,height*aspect(id,p.kind==='memory'?1.44:34/36),height)
      m.put('flare',p.x+12,-py+16,3,13,19,0,0,0xfff7bd)
    }
    for(const s of w.spirits) if((!s.gone||s.fade>0)&&visible(s.x)) {
      const sy=s.y+Math.sin(clock*2)*8
      if(s.kind==='guide') {
        const carried=figure(stage,s.x,base,1,1.08,clock*4,undefined,0x7e989f,false)
        stage.pool.add(carried.x,carried.y,2,167,0xf5bf79,.9)
        continue
      }
      if(s.kind==='aleya') {
        const exposed=w.raised||w.progress.mode==='calm'
        b.put('part-sv-lantern',s.x,-sy,2,34*aspect('part-sv-lantern',24/34),34,0,0,exposed?0x709aa9:0xffdb86,exposed?.45:.9)
        orb(s.x,sy,exposed?20:83+24*Math.sin(clock*8+s.at),exposed?0x83cadd:0xffac42,.91)
        continue
      }
      if(s.kind==='bamboo') {
        rect(s.x,base-9,82,10,0xabc060,1,-.08)
        for(let j=-1;j<=1;j++) rect(s.x+j*27,base-9,4,13,0x69833b)
        continue
      }
      if(s.kind==='caller'&&!s.chase) continue
      apparition(stage,w,s,clock,x,y)
    }
    for(const px of [-48,w.end+70]) if(visible(px)) figure(stage,px,base,px<0?1:-1,1.06,0,undefined,0xd8b494)
    if(w.route.item==='child') figure(stage,w.child,Math.abs(x-w.child)<radius(w)?y:base, w.face,.66,Math.abs(x-w.child)<radius(w)?w.walk/18:0,undefined,0xffbf72)
    if(w.dropAt>=0) cargo(stage,w.route.item,w.dropAt,-w.dropY+15,1,1.25)
    if(feet(w)) b.put('disc',x,-y+1,0,62,9,0,0,0x161329,.44)
    if(w.land&&!w.reduce&&feet(w)) {
      const f=1-w.land/13,wet=w.wet||feet(w)?.tile==='boat'
      for(let j=0;j<7;j++) {
        const xx=x+(j-3)*(4+f*10),yy=-y+Math.sin(f*Math.PI)*(4+j*7%13)
        b.put('disc',xx,yy,2,8-f*5,3,0,0,wet?0xb0e5e7:0xe9b87d,.52*(1-f))
      }
    }
    const lamp=figure(stage,x,y,w.face,1,feet(w)?w.walk/16:0,w,w.invuln&&w.tick%14<7?0xff7040:0xffffff)
    stage.pool.add(lamp.x,lamp.y,4,radius(w),0xffc272,1.25)
    if(w.swing&&!w.reduce) {
      const elapsed=w.swing/120-w.feel.windup
      const tip=clamp(elapsed/w.feel.swing,0,1)
      const opacity=clamp(1-(elapsed-w.feel.swing)/swingArc.linger,0,1)
      for(let j=0;j<21&&tip>0;j++) {
        const t=tip*(1-j/21),a=(t-.5)*swingArc.sweep
        const reach=swingArc.radius-j*.42
        const px=x+Math.cos(a)*w.face*reach,py=-y+58+Math.sin(a)*reach*.79
        const k=(1-j/21)*opacity
        m.put('glow',px,py,7,25,25,0,0,0xff9c39,k*.28)
        m.put('disc',px,py,7,3+1.6*k,8,0,a*w.face,0xffecad,k)
      }
    }
    if(art) {
      if(study?.['anchor-sv-boy']) b.put('anchor-sv-boy',x+76,-base,0,29,116,0,0,0xffffff,1,.5,0)
      const side=study?.['anchor-sv-rickshaw.side']?'anchor-sv-rickshaw.side':'anchor-sv-rickshaw'
      const top=study?.['anchor-sv-rickshaw.top']?'anchor-sv-rickshaw.top':'veh-rickshaw'
      b.put(side,x+228,-base,0,192,128,0,0,0xffffff,1,.5,0)
      b.put(top,x+402,-base,0,88,193,0,0,0xffffff,1,.5,0)
      stage.pool.add(x+228,-base+80,0,170)
    }
    for(let i=0;i<32;i++) {
      const fx=left+((i*251-cx+Math.sin(i+clock*.6)*24)%viewW+viewW)%viewW,fy=base-18-(i*51%142)+Math.sin(clock+i)*14
      orb(fx,fy,7,0xffec69,.58+.4*Math.sin(clock*2+i))
    }
    const tint=new Color(chapter===1?0x697ca3:chapter===3?0x577795:chapter===4?0x576b82:0x616f9b)
    if(dawn) tint.lerp(new Color(0xffd5ab),dawn*dawn)
    stage.draw(camera,art?0xffffff:tint.getHex(),0x101b39,dt)
  }
  return { stage, render, project }
}
