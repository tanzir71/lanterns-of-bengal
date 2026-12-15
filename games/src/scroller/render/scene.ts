import { Color, OrthographicCamera } from 'three'
import { approach, clamp } from '../../engine/core/game'
import type { Painting } from '../../engine/render/paintings'
import { atlas } from '../../engine/render/batch'
import { Stage, type Tier } from '../../engine/render/stage'
import { base, width } from '../content/routes'
import { blocked, feet, puzzleGate, radius, wickX, type Walk } from '../sim/world'
import { figure } from './rig'
import { cargo, cutout } from './carrier'
import { paint } from './paint'
import { transport } from '../../engine/render/street'

export function riverScene(canvas:HTMLCanvasElement,quality:{tier?:Tier,cap:number},study?:Record<string,Painting>) {
  const stage=new Stage(canvas,atlas({...paint,...transport,...study,...cutout(study?.['anchor-sv-boy'])}),quality)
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
    const delta=dt||1
    zoom=approach(zoom,riding&&!w.reduce?.9:1,.11*delta)
    viewH=540/zoom; viewW=stage.aspect*viewH
    look=approach(look,riding?0:face*viewW*.12,360*delta)
    const diff=x+look-cx
    cx+=(diff-clamp(diff,-32,32))*(1-Math.exp(-6*delta))
    cx=clamp(cx,viewW/2-24,Math.max(viewW/2,w.length-viewW/2+12))
    if(feet(w)||Math.abs(cy+135-y)>130) cy+=(y-135-cy)*(1-Math.exp(-7.5*delta))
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
    b.put('disc',moon,-moonY,-9,72,72,0,0,0xf2e6ba,1-dawn)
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
    const horizon=base-95
    for(let layer=0;layer<2;layer++) {
      const speed=layer?.36:.13, period=layer?152:97
      for(let i=Math.floor((left-cx*(1-speed))/period)-2;i*period+cx*(1-speed)<right+210;i++) {
        const at=i*period+cx*(1-speed), h=layer?130+54*Math.sin(i*17):64+27*Math.cos(5*i)
        const col=layer?0x486164:0x858b8f
        b.put('disc',at,-horizon,-8,period*1.86,h,0,0,col)
        if(i%3===0) b.put('palm',at,-horizon,-8,h,h*1.34,0,0,col,.95,.5,0)
        if(i%4===1) b.put('house',at,-horizon,-8,88,52,0,0,col,.87,.5,0)
      }
    }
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
      if(!tile||tile==='ferry'||tile==='moving') continue
      const hut=i%4===0||chapter===5&&i%2===0
      const parked=chapter===5?i%3===1:i%11===1&&chapter!==4
      if(hut) {
        b.put('anchor-sv-house',at+237,-base,-4,400,400/aspect('anchor-sv-house',400/280),0,0,0xd6bfac,1,.5,0)
        for(const dx of [-77,77]) {
          stage.pool.add(at+237+dx*1.32,-base+96,0,104,0xff993f,.82)
          orb(at+237+dx*1.32,base-96,63,0xffaf41,.35)
        }
      }
      const tree=chapter===4?'grove':i%3===1?'mangoTree':'palm'
      if(chapter!==3||i%2===0) b.put(tree,at+(hut?430:260),-base,-4,tree==='palm'?348:290,
        tree==='mangoTree'?310:448,0,0,0xbbc7ac,1,.5,0)
      if(chapter===4) b.put('grove',at+39,-base,-4,245,526,0,0,0x929e78,.9,.5,0)
      if(chapter===1&&i%3===0) b.put('anchor-sv-banana',at+42,-base,-3,240*aspect('anchor-sv-banana',215/240),240,0,0,0xdde6bc,1,.5,0)
      if(tile==='rope') {
        const pivot=at+210,high=base-294
        const held=w.rope>0&&Math.abs(w.ropeX-pivot)<185
        const dx=(held?x:at+112)-pivot,dy=(held?y-89:base-90)-high
        rect(pivot+dx/2,high+dy/2,5,Math.hypot(dx,dy),0xb4985d,1,Math.atan2(dx,dy))
        b.put('ring',pivot+dx,-high-dy,2,21,22,0,0,0xffd278)
      }
      for(let j=0;j<4;j++) b.put('reeds',at+50+j*109,-base,-3,110,45+20*Math.sin(i+j),0,0,0xb3c793,1,.5,0)
      if(parked&&['lane','stile','bank','steps'].includes(tile))
        b.put('anchor-sv-rickshaw',at+334,-base+6,-2,192,128,0,0,0xffeddb,1,.5,0)
    }
    for(const g of w.ground) {
      if(!visible(g.x,560)) continue
      if(g.tile==='boat') {
        b.put('boat',g.x+g.w/2,-g.y-32,0,g.w+68,90,0,0,0xffffff,1,.5,0)
        rect(g.x+g.w/2,g.y+4,g.w,8,0xbb8042)
      } else if(g.tile==='cart') {
        b.put('rickshaw',g.x+58,-g.y-39,0,138,155,0,0,0xffffff,1,.5,0)
        rect(g.x+g.w/2,g.y+3,g.w,7,0xb37636)
      } else if(g.one) {
        if(g.tile!=='platform') for(let j=8;j<g.w;j+=76) rect(g.x+j,g.y+100,6,200,0x745030)
        b.put('planks',g.x,-g.y,0,g.w+1,15,0,0,0xffffff,1,0,1)
      } else {
        const n=Math.ceil(g.w/185)
        for(let k=0;k<n;k++) b.put('ground',g.x+k*g.w/n,-g.y,0,g.w/n+.6,300,0,0,0xffffff,1,0,1)
        if(study?.['anchor-sv-bank']) {
          const pieces=Math.max(1,Math.round(g.w/240)), size=g.w/pieces
          for(let k=0;k<pieces;k++)
            b.put('anchor-sv-bank',g.x+k*size,-g.y,.04,size+.5,size/aspect('anchor-sv-bank',3),0,0,0xffffff,1,0,1)
        }
      }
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
      const lx=lamp.x, ly=lamp.y-122
      rect(lx-22,ly+50,6,145,0x50352b);rect(lx-10,ly-21,42,5,0x8c5c36)
      b.put('part-sv-lantern',lx,-ly,2,34*aspect('part-sv-lantern',24/34),34,0,0,lamp.lit?0xffdb86:0x5e5960)
      if(lamp.lit) {
        stage.pool.add(lx,-ly,2,206,0xffba59,.97)
        orb(lx,ly,130,0xff9229,.52);m.put('disc',lx,-ly,4,10,15,0,0,0xffeda2)
        for(let i=0;i<4;i++) m.put('disc',lx+Math.sin(i+clock)*42,-ly+Math.cos(i*5+clock)*22,2,3,3,0,0,0xffdf81)
      }
    }
    for(const p of w.pickups) if(!p.got&&visible(p.x)) {
      const id=p.kind==='memory'?'letter':p.kind==='jar'?'anchor-sv-jar':p.kind, py=p.y+Math.sin(clock*2+p.x)*4
      stage.pool.add(p.x,-py,2,67,0xffef94,.82)
      b.put(id,p.x,-py,3,36*aspect(id,34/36),36)
      m.put('flare',p.x+12,-py+16,3,13,19,0,0,0xfff7bd)
    }
    for(const s of w.spirits) if(!s.gone&&visible(s.x)) {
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
      if(s.kind==='caller'&&!s.chase&&!s.safe) continue
      const hue=s.kind==='thief'?0x93f6bf:s.chase?0xe2baff:0xacfbff
      stage.pool.add(s.x,-sy,2,153,hue,.74)
      b.put('spirit',s.x,-sy,2,88,139,0,Math.sin(clock*1.7)*.07,hue,.86)
      if(s.kind==='thief') for(const side of [-1,1]) rect(s.x+side*47,sy+23,8,92,hue,.72,side*.58)
      orb(s.x,sy,192,hue,.33)
      if(s.grab) orb(w.cargo?x:w.dropAt,w.cargo?y-60:w.dropY-18,90,0xddfffa,.85)
    }
    for(const px of [86,w.end+53]) if(visible(px)) figure(stage,px,base,px===86?1:-1,1.12,0,undefined,0xc98c79)
    if(w.route.item==='child') figure(stage,w.child,Math.abs(x-w.child)<radius(w)?y:base, w.face,.66,Math.abs(x-w.child)<radius(w)?w.walk/18:0,undefined,0xffbf72)
    if(w.dropAt>=0) cargo(stage,w.route.item,w.dropAt,-w.dropY+15,1,1.25)
    if(feet(w)) b.put('disc',x,-y+1,0,62,9,0,0,0x161329,.44)
    const lamp=figure(stage,x,y,w.face,1,feet(w)?w.walk/16:0,w,w.invuln&&w.tick%14<7?0xff7040:0xffffff)
    stage.pool.add(lamp.x,lamp.y,4,radius(w),0xffc272,1.25)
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
    const tint=new Color(chapter===1?0x8886ae:chapter===3?0x577795:chapter===4?0x576b82:0x616f9b)
    if(dawn) tint.lerp(new Color(0xffd5ab),dawn*dawn)
    stage.draw(camera,art?0xffffff:tint.getHex(),0x101b39,dt)
  }
  return { stage, render, project }
}
