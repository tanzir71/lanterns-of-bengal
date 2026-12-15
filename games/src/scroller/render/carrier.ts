import { clamp } from '../../engine/core/game'
import { ellipse, line, shape } from '../../engine/render/brush'
import type { Brush, Painter } from '../../engine/render/batch'
import type { Stage } from '../../engine/render/stage'
import { bones, cycle, master, type Bone } from '../content/rigs/carrier'
import { feet, type Walk } from '../sim/world'

// The scarf, wrist and lamp cover sections of the vest, cloth and shin in the
// painting. Draw the hidden surfaces below their masks so a bent joint stays solid.
function joint(c:Brush,key:Bone) {
  if(key==='body') {
    shape(c,'#f4da99','M207 220Q231 199 248 212L264 341L197 352Z','#59372a',3)
    ellipse(c,241,200,19,24,'#bf8042')
  }
  if(key==='wrap') {
    shape(c,'#4c4362','M200 337Q243 329 283 348L286 464L247 518Q212 530 193 487L196 375Z','#281c32',4)
    for(let n=0;n<6;n++) line(c,n%2?'#302844':'#736080',6,199,368+n*22,265,355+n*22)
    for(let n=0;n<3;n++) line(c,'#372c4b',7,207+17*n,340,202+17*n,494)
  }
  if(key==='sandal') ellipse(c,220,654,14,14,'#b67b42')
  if(key==='calf') {
    line(c,'#442722',44,221,503,220,572)
    line(c,'#b67b42',26,220,641,220,665)
    line(c,'#b67b42',39,221,503,220,572)
  }
  if(key==='hand'||key==='sleeve') ellipse(c,211,307,13,15,'#bc8049')
  if(key==='sleeve') ellipse(c,224,225,20,21,'#bc8049')
}
export function cutout(portrait?:Painter) {
  const result:Record<string,Painter>={}
  if(!portrait) return result
  for(const key of Object.keys(bones) as Bone[]) {
    const bone=bones[key]
    result['carrier-'+key]=c=>{
      c.translate(64,64)
      c.scale(64/bone.r,64/bone.r)
      c.translate(-bone.x,-bone.y)
      joint(c,key)
      c.clip(new Path2D(bone.mask))
      c.translate(master.left,master.top)
      c.scale(master.width/128,master.height/128)
      portrait(c)
    }
  }
  return result
}
export function cargo(stage:Stage,item:string,x:number,y:number,dir:number,scale=1) {
  const id=item==='oil'?'can':item==='mango'?'part-sv-basket':item
  const height=item==='mango'?22:item==='fish'?17:24
  const width=height*(stage.sprites.atlas.aspects.get(id)??(item==='mango'?31/22:item==='fish'?2:1))
  stage.sprites.put(id,x,y,5,width*dir*scale,height*scale,0,.07*dir)
}
export function carrier(stage:Stage,w:Walk,x:number,y:number,dir:number,scale:number,tint:number) {
  const riding=feet(w)?.tile==='boat',air=!feet(w),scarlet=w.invuln>0
  const step=w.walk/cycle.stride, stride=Math.min(1,Math.abs(w.dx)/w.feel.speed)
  const walk=air||riding?0:stride, swing=Math.sin(step)*walk
  const bounce=w.reduce?0:cycle.stepBob*walk*Math.abs(Math.cos(step))
  const squash=w.reduce?1:1-w.land*cycle.landing
  const unit=scale*116/master.height
  const px=(u:number)=>x+dir*(u-master.centre)*unit
  const py=(v:number)=>-y+(master.sole-v)*unit
  const waist=master.sole-(master.sole-bones.wrap.y)*squash-bounce
  const torso=waist-bones.wrap.y, bend=air?.08:stride*.058
  const paddle=riding&&!w.reduce?Math.sin(w.tick/38)*.32:0
  const paint=(key:Bone,u:number,v:number,a=0,col=tint)=>{
    const size=bones[key].r*2*unit
    stage.sprites.put('carrier-'+key,px(u),py(v),5,dir*size,size,0,dir*a,col)
  }
  // Solve each knee using the ankle target and two constant-length links.
  // Stance feet stay on the baseline, swing feet lift clear of it.
  for(const side of [-1,1]) {
    const off=side*(air?75:riding?30:swing*cycle.reach)
    const lift=air?(side===1?72:43):cycle.lift*Math.max(0,side*Math.cos(step))*walk
    const ankle=660-lift,dy=ankle-waist,dx=off-14
    const d=clamp(Math.hypot(dx,dy),1,cycle.thigh+cycle.shin)
    // Extend only the covered knee overlap when the target is out of reach.
    const knee=Math.atan2(dx,dy)+Math.acos(clamp((cycle.thigh**2+d*d-cycle.shin**2)/(2*d*cycle.thigh),-1,1))
    const reach=Math.max(cycle.thigh,Math.hypot(dx,dy)-cycle.shin)
    const kx=235+Math.sin(knee)*reach,ky=waist+Math.cos(knee)*reach
    const lower=-Math.atan2(221+off-kx,ankle-ky)
    const colour=side===1?tint:scarlet?tint:0xb7a4a1
    paint('calf',kx,ky,lower,colour)
    paint('sandal',221+off,ankle,air?.21:lift*.004,colour)
    paint('wrap',235,waist,-knee*.82,colour)
  }
  const arc=w.swing?Math.sin(Math.PI*Math.min(1,w.swing/cycle.swingTicks)):0
  const carry=w.raised||w.rope>0
  const shoulderX=224+118*bend,shoulderY=226+torso
  function arm(back:boolean) {
    const armAngle=back?(w.rope?-2.6:-.24-swing*cycle.armAngle):
      (carry?-1.47:-.18)-arc*cycle.arc+swing*.16+paddle
    const elbow=armAngle+(back?-.23:carry?-.74:-.46)-arc*.18
    const sx=shoulderX+(back?10:0),sy=shoulderY
    const ex=sx-13*Math.cos(armAngle)-81*Math.sin(armAngle),ey=sy-13*Math.sin(armAngle)+81*Math.cos(armAngle)
    const col=back?0xb29a90:tint
    paint('sleeve',sx,sy,armAngle,col)
    paint('hand',ex,ey,elbow,col)
    return [ex+16*Math.cos(elbow)-125*Math.sin(elbow),ey+16*Math.sin(elbow)+125*Math.cos(elbow)] as const
  }
  const [bx,by]=arm(true)
  if(riding) stage.sprites.put('white',px(bx),py(by)-23,5,4,145,0,dir*(.38+paddle),0x815237)
  paint('body',234,344+torso,bend)
  paint('face',243+166*bend,178+torso,bend+(w.reduce?0:cycle.headTilt*swing))
  if(w.cargo&&w.route.item!=='child')
    cargo(stage,w.route.item,px(154),py(389+torso),dir,scale)
  const [hx,hy]=arm(false)
  paint('scarf',222+147*bend,197+torso,bend+stride*cycle.scarfDrag+(w.reduce?0:.05*swing))
  const lag=w.reduce?0:Math.sin(step-.5)*cycle.lanternLag*walk+arc*.75
  paint('light',hx,hy,lag)
  const lx=px(hx-72*Math.sin(lag)),ly=py(hy+72*Math.cos(lag))
  stage.mask.put('glow',lx,ly,8,92,92,0,0,0xff9b2e,.44)
  stage.mask.put('disc',lx,ly,8,5,8,0,0,0xffecae)
  if(arc) stage.mask.put('glow',lx+dir*arc*43,ly,8,150,140,0,0,0xffcc54,arc*.85)
  return {x:lx,y:ly}
}
