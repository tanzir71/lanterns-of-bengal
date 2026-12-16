import { clamp } from '../../engine/core/game'
import type { Batch, Painter } from '../../engine/render/batch'
import { ellipse, line, shape, ink } from '../../engine/render/brush'
import { cloth, outfits, stride, type Look } from '../content/people'

// Top-down costumes retain their own skin and cloth colours in every district.
// The feet move behind the shoulders on a separate pair of local pivots.
function body(i:number):Painter {
  return c=>{
    const [shirt,trim,thread]=cloth[i]!, skin=i===7?'#9f5433':'#c17b49'
    const hair=i===6?'#878278':'#2f2121'
    shape(c,trim,'M32 64L95 60Q111 101 72 110L43 104 27 92Z',ink,3)
    for(const s of [-1,1]) {
      c.save();c.translate(64,68);c.scale(s,1)
      shape(c,skin,'M35 -11Q48 -21 55 -14Q62 -8 54 6L51 23Q42 32 37 20L39 6Z',ink,3)
      line(c,'#854834',2,49,0,45,11,48,18)
      if(i===3||i===4) line(c,thread,4,41,14,52,16)
      c.restore()
    }
    shape(c,shirt,'M14 68Q11 49 28 40Q44 33 64 36Q96 31 112 53L111 77 94 83Q65 99 32 83L16 79Z',ink,3)
    shape(c,'#34202b42','M19 72L37 65Q66 86 91 62L106 74Q72 105 19 72Z')
    if(i===5) {
      shape(c,trim,'M33 71Q66 57 95 72L94 108Q66 120 34 108Z',ink,3)
      line(c,thread,5,40,82,88,82)
    } else if(i===3||i===4||i===6) {
      shape(c,trim,'M27 45Q54 85 102 71L96 92Q64 105 18 64Z',ink,2)
      line(c,thread,3,22,57,43,76,75,87,98,83)
      for(let n=0;n<6;n++) ellipse(c,31+n*10,57+n*(7-.65*n),2,2,thread)
    } else if(i!==2) {
      shape(c,trim,'M28 45Q54 72 87 55L94 63 76 77 84 106 61 109 54 80 20 56Z',ink,2)
      for(let n=0;n<5;n++) line(c,thread,1.7,58+n,78+n*6,77+n,75+n*6)
      line(c,thread,2,64,74,71,106)
    }
    ellipse(c,64,46,25,26,skin,ink)
    ellipse(c,64,24,6,6,skin,ink)
    for(const s of [-1,1]) ellipse(c,64+s*23,43,5,7,skin,ink)
    ellipse(c,64,49,24,24,hair,ink)
    for(let k=0;k<12;k++) {
      const a=k*Math.PI/6
      ellipse(c,64+Math.cos(a)*18,48+Math.sin(a)*18,7,6,hair)
    }
    for(let n=0;n<4;n++) line(c,i===6?'#d9d3c0':'#594039',1.8,47+n*4,43,54+n*3,34,66+n*3,32)
    if(i===3||i===4||i===6) {
      ellipse(c,64,70,12,11,hair,ink)
      line(c,thread,3,54,65,71,62)
    }
    if(i===7) {
      line(c,trim,9,41,45,65,52,88,46)
      line(c,thread,2,41,44,65,51,88,45)
      shape(c,trim,'M81 50L114 19 110 43 99 40 89 57Z',ink)
    }
    if(i===8) {
      for(const r of [41,37,33]) ellipse(c,64,53,r,r,trim,ink)
      for(let n=0;n<20;n++) line(c,thread,2,64+Math.cos(n)*32,53+Math.sin(n)*32,64+Math.cos(n)*41,53+Math.sin(n)*41)
      for(let n=0;n<12;n++) ellipse(c,64+Math.cos(n*2.4)*Math.sqrt(n)*7,53+Math.sin(n*2.4)*Math.sqrt(n)*7,
        8,9,n%3?'#ba4528':'#808a3e',ink)
    }
    if(i===0) {
      ellipse(c,109,39,13,16,'#9b5627',ink)
      ellipse(c,109,37,10,10,'#ffcf58',ink)
      ellipse(c,109,35,5,6,'#fff2c4')
    }
  }
}
export const people:Record<string,Painter>=Object.fromEntries(outfits.map((id,i)=>[id,body(i)]))
people.sandal=c=>{
  shape(c,'#201e2b','M19 13Q52 -5 99 7L116 30 107 109Q70 137 24 117L10 61Z')
  shape(c,'#bf7947','M25 19Q67 5 96 18L100 46 89 115 39 115 22 64Z')
  line(c,'#4d3331',16,19,54,61,29,104,52)
}
export function pedestrian(b:Batch,look:Look,x:number,y:number,heading:number,z:number,
    distance:number,speed:number,scale=1,seated=false) {
  const size=scale*(look==='ped-schoolchild'?.79:1)
  const effort=seated?0:clamp(speed/.9,0,1)
  const phase=2*Math.PI*distance/(speed>2.2?stride.run:stride.walk)
  const swing=Math.sin(phase)*effort
  const dx=Math.sin(heading),dy=Math.cos(heading)
  if(!seated) {
    b.put('disc',x+.07,.07,-y+.09,.76*size,.56*size,1,heading,0x181521,.34)
    for(const sign of [-1,1]) {
      const side=stride.stance*sign*size,front=(sign*swing*stride.step+.025)*size
      b.put('sandal',x+side*dy+front*dx,z-.1,-y+side*dx-front*dy,.127*size,.248*size,1,heading+sign*.07)
    }
  }
  const sway=Math.cos(phase)*effort*stride.sway*size
  const a=b.atlas.aspects.get(look)??1
  const length=size/Math.max(1,a)
  b.put(look,x+dy*sway,z,-y+dx*sway,length*a,length,1,heading-.105*swing)
}
