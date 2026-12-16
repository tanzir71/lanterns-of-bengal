import { clamp } from '../../engine/core/game'
import type { Painter } from '../../engine/render/batch'
import { shape, line, ellipse } from '../../engine/render/brush'
import type { Stage } from '../../engine/render/stage'
import { drift } from '../content/encounters'
import type { Spirit } from '../sim/drifter'
import type { Walk } from '../sim/world'

// A windblown shroud, weathered cowl and pale mask read even on a small screen.
export const shroud:Painter=c=>{
  const ink='#111c2a',fold='#334858',edge='#74998e'
  shape(c,'#435d63','M100 19Q86 8 69 20C47 36 55 70 21 69Q34 77 44 72C32 94 14 75 3 100Q15 91 27 96Q19 110 7 111Q26 113 45 101Q47 117 26 123C58 123 73 99 83 79L84 99Q90 86 95 72Q98 87 111 90Q104 71 109 46Z',ink,3)
  shape(c,fold,'M84 30Q58 31 58 64T32 91Q62 90 67 73Q66 94 46 108Q69 97 80 67L84 81 97 48Z')
  shape(c,edge,'M72 28C54 45 59 65 39 71C65 69 60 41 82 32ZM81 48Q75 68 61 74Q72 72 76 65L65 88Q77 78 84 57Z')
  shape(c,'#94b8ae','M98 40Q110 41 111 56L117 65 122 73Q122 77 118 74L114 70 115 80Q112 85 110 77L107 66 102 60Z',ink,2)
  shape(c,'#61837c','M50 51C63 32 68 23 72 14Q86 -2 104 9Q118 16 110 39L102 50 94 40Q80 55 64 58L76 42Z',ink,2.8)
  shape(c,fold,'M81 16Q93 6 103 13Q96 12 91 26L90 35 76 47 83 32 65 43Z')
  shape(c,ink,'M91 22Q98 5 109 16C119 32 104 47 97 41Q89 37 91 22Z')
  shape(c,'#c7d7bf','M96 19Q105 10 110 22L109 27 112 30 109 32 107 38 101 39 95 31Z')
  shape(c,'#749593','M95 22Q96 30 106 38L101 39 95 31Z')
  ellipse(c,105,24,3.2,3.7,ink);ellipse(c,106,24,1,1.35,'#d9fff1')
  line(c,ink,1.6,103,33,107,34)
  shape(c,'#516f73','M79 42Q62 42 56 59L51 82 59 79 61 88 71 71 81 58Z',ink,2)
  line(c,edge,2,61,69,65,55,77,46)
  shape(c,'#b0c7b6','M63 76 62 86 66 94 70 96 68 86 75 92 77 90 68 78Z',ink,1.8)
  line(c,'#afe4d2',1.6,75,14,86,7,97,7)
}

export function apparition(stage:Stage,w:Walk,s:Spirit,clock:number,x:number,y:number) {
  const b=stage.sprites,m=stage.mask
  const fading=s.gone?1-s.fade/drift.dissolve:0
  const entry=w.reduce?1:clamp(s.warning/drift.appear,0,1)
  const alpha=entry*(1-fading)
  if(!alpha) return
  const t=clock*3.6+s.at*1.74
  const dir=s.kind==='drifter'?s.dir||1:Math.sign(w.x-s.x)||1
  const h=(s.safe?drift.lessonHeight:drift.height)*(1-fading*.31)
  const id='spirit-sv-drifter',width=h*(b.atlas.aspects.get(id)??1.04)
  const hue=s.kind==='thief'?0x84f4bf:s.chase?0xd9b2ff:0x96e4df
  const sx=s.x-dir*width*.13,sy=-s.y+fading*49
  if(s.kind==='drifter') b.put('disc',sx,-s.y-h/2-drift.clearance,1,width*.74,8,0,0,0x111423,.32*alpha)
  stage.pool.add(sx,sy,2,151,hue,.67*alpha)
  m.put('glow',sx,sy,3,201,164,0,0,hue,.18*alpha)
  const bend=(v:number)=>{
    const tail=(1-v)**2
    return dir*tail*(w.reduce?0:Math.sin(t-6*v)*10+Math.cos(t*1.36-11*v)*4-24*fading)
  }
  b.drape(id,sx,sy,2,width*dir,h,s.kind==='thief'?0xaffed4:0xffffff,alpha*.97,bend,1-alpha)
  if(!w.reduce) for(let j=0;j<9;j++) {
    const age=(clock*.69+j/9)%1
    const px=sx-dir*(width*(.18+.59*age)+fading*22)+Math.sin(j*13+t)*7
    const py=sy+h*(.15-.56*age)+Math.sin(j*24+clock*3)*14+fading*46
    const power=Math.sin(age*Math.PI)*alpha
    m.put('glow',px,py,3,13,13,0,0,hue,power*.5)
    m.put('disc',px,py,3,2.7,2,0,0,0xc7fff3,power)
  }
  if(s.grab) m.put('glow',w.cargo?x:w.dropAt,w.cargo?60-y:18-w.dropY,4,90,90,0,0,0xddfffa,.85)
}
