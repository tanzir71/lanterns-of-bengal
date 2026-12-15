import { block, ellipse, gradient, ink, line, shape, effects } from '../../engine/render/brush'
import { boat, palm } from '../../engine/render/river'
import type { Brush, Painter } from '../../engine/render/batch'

const skin='#c67a49'
function hut(c:Brush) {
  block(c,ink,11,44,106,84)
  block(c,'#b88050',13,47,102,79)
  for(let x=14;x<116;x+=5) line(c,x%3?'#865239':'#d79e62',1,x,48,x,124)
  block(c,'#553931',12,51,103,11)
  block(c,ink,49,66,27,62)
  for(const x of [20,85]) {
    block(c,ink,x-2,69,24,29);block(c,'#ffd27a',x,71,20,25)
    for(let i=1;i<4;i++) line(c,'#694534',1.2,x+5*i,71,x+5*i,96)
    line(c,'#694534',2,x,83,x+20,83)
    block(c,'#734931',x-4,98,28,4)
  }
  block(c,'#915531',49,66,5,60)
  block(c,'#74402d',52,66,9,60)
  shape(c,'#657984','M3 51 23 11H105L125 51Z',ink,3)
  for(let x=23;x<=105;x+=4) line(c,'#9cabb0',1.5,x,13,x+(x-64)*.45,49)
  line(c,'#35404a',4,4,53,124,53)
  line(c,'#d7b47b',2,22,10,106,10)
  for(const x of [12,114]) line(c,'#543626',4,x,55,x,127)
  block(c,'#875a43',6,122,116,6)
}
function ground(c:Brush) {
  gradient(c,'#a97547','#754832','#4a3132','#3a2831')
  for(let i=0;i<75;i++) {
    const x=(i*23)%128,y=10+(i*i*17)%112
    ellipse(c,x,y,1+i%7,.4+i%2,i%3?'#422e2c55':'#e4a67147')
  }
  block(c,'#78783c',0,0,128,6)
  for(let i=0;i<42;i++) {
    const x=i*3.2
    shape(c,i%2?'#898943':'#a39b51','M'+x+' 2l6 1 -4 '+(3+i%6)+'Z')
  }
  block(c,'#d0ad62',0,0,128,1.4)
}
function rickshaw(c:Brush) {
  for (const x of [29,101]) {
    ellipse(c,x,99,21,21,'#ffffff0a',ink)
    for(let i=0;i<12;i++) line(c,'#a7a99c',.7,x,99,x+20*Math.cos(i*Math.PI/6),99+20*Math.sin(i*Math.PI/6))
    ellipse(c,x,99,3,3,'#edb958',ink)
  }
  line(c,'#4da19d',3,29,99,40,74,65,99,86,70,101,99)
  line(c,'#c99b6e',3,65,99,56,65,86,70,92,54,83,52)
  block(c,'#2e2734',48,63,15,4)
  shape(c,'#d24533','M12 77Q-1 12 35 11Q57 10 62 35L43 37 34 75Z',ink,2)
  shape(c,'#176762','M19 72 Q3 22 35 17 L45 33 Q27 41 34 68Z')
  for(let i=0;i<4;i++) ellipse(c,20+i,31+i*10,3,3,'#ffcf5b')
  line(c,'#eead44',4,11,75,46,75,48,88)
  line(c,'#ffc753',3,14,23,58,29)
}
export const paint:Record<string,Painter>={
  ...effects,house:hut,ground,rickshaw,'anchor-sv-rickshaw':rickshaw,
  'anchor-sv-house':hut,
  'part-sv-basket':c=>paint.mango!(c),
  'part-sv-lantern':c=>paint.lamp!(c),
  'anchor-sv-banana':c=>{
    for(const x of [60,67]) line(c,'#788544',7,x,126,62,36)
    for(const [x,y] of [[4,60],[21,23],[46,6],[96,9],[124,43],[120,81],[18,95]] as const) {
      const dx=x-63,dy=y-46
      c.save();c.translate(63,46);c.rotate(Math.atan2(dy,dx));c.scale(Math.hypot(dx,dy)/55,1)
      shape(c,'#537742','M0 0 Q18 -25 55 0 Q40 3 32 9 L26 5 L28 10 Q10 13 0 0Z','#234a3c')
      line(c,'#acc05e',1.4,0,0,29,-3,53,0);c.restore()
    }
    for(let i=0;i<7;i++) ellipse(c,72+i%2*5,53+i*2.7,3,6,'#9fba49',ink,.4)
  },
  'anchor-sv-bank':c=>{c.scale(1,4);ground(c)},
  'anchor-sv-jar':c=>paint.jar!(c),
  sky:c=>gradient(c,'#23345c','#526895','#b88177','#e7ad73'),
  dawn:c=>gradient(c,'#606e9c','#be8e9a','#ffc784','#ffefc2'),
  river:c=>gradient(c,'#6299a3','#52788b','#325770','#263d54'),
  palm:c=>palm(c,58,128,.318,'#29493e'),
  boat:c=>{c.translate(64,125); c.scale(.34,.93); boat(c,true)},
  grove:c=>{
    for(let i=0;i<12;i++) {
      const x=(i*33)%120
      const tilt=i%3===0?10:-5
      line(c,i%2?'#465d36':'#6d7739',3+i%3,x,128,x+tilt,0)
      for(let j=0;j<7;j++) {
        const px=x+tilt*j/7,y=128-j*19-i%5
        line(c,'#a49a50',1,px-2,y,px+2,y)
        if(j<2) continue
        for (let k=0;k<5;k++) ellipse(c,px+8*Math.cos(k*1.4),y-3*k,9,1.5,'#354f37','',k*1.4)
      }
    }
  },
  mangoTree:c=>{
    shape(c,'#5e4230','M44 127 Q66 97 55 64 L34 38 63 58 82 28 Q65 73 71 100 L85 127Z',ink)
    for(let i=0;i<35;i++) {
      const a=i*2.4, r=47*Math.sqrt(i/35)
      ellipse(c,64+Math.cos(a)*r,46+Math.sin(a)*r*.68,17,15,['#31583d','#42683f','#576f37'][i%3]!)
    }
    for(let i=0;i<12;i++) ellipse(c,23+i*7,44+Math.sin(i*16)*19,2,3,'#d3943f')
  },
  reeds:c=>{
    for(let i=0;i<37;i++) {
      const x=i*3.5
      shape(c,i%2?'#466840':'#628443','M'+x+' 128q0 -40 '+(i%3-1)*24+' -'+(55+i*23%60)+'q-4 28 7 108Z')
    }
  },
  planks:c=>{
    block(c,'#74472c',0,20,128,99)
    for(let i=0;i<9;i++) block(c,i%2?'#bc8850':'#9b683d',14.4*i,2,13.7,90)
    block(c,'#634228',0,82,128,13)
  },
  head:c=>{
    shape(c,skin,'M43 72L30 44 Q57 10 100 38 L103 64 113 76 103 78 Q103 103 79 102 L75 123 42 116Z',ink,4)
    shape(c,'#27202a','M17 83 Q5 63 18 44 L5 43 Q17 26 30 27 Q20 20 24 15 L51 17 Q80 -2 101 19 L112 15 L108 29 121 35 Q99 56 74 45 L65 67 54 63 47 86 33 91 27 81Z',ink,3)
    shape(c,'#534042','M17 44 Q30 17 75 20 Q47 21 40 39 L37 29Z')
    ellipse(c,51,70,10,12,skin); ellipse(c,89,63,4,6,ink); ellipse(c,90,62,1.6,2,'white')
    line(c,ink,3,82,53,95,52); line(c,'#783c31',2,91,88,101,87)
  },
  torso:c=>{
    shape(c,'#f7e4bb','M38 9 Q68 24 80 6 Q112 29 104 75 L116 116 L16 119 26 62 Q5 25 38 9Z',ink,4)
    shape(c,'#bfab89','M29 35 Q20 89 93 102 L30 116Z')
    shape(c,'#ad392a','M13 17 Q31 0 92 14 L83 26 37 23 64 99 46 103Z',ink,2)
    line(c,'#f2b249',4,36,38,48,76)
  },
  cloth:c=>{
    shape(c,'#3f405d','M23 4 100 4 117 112 94 124 35 115 6 120Z',ink,4)
    for (let i=0;i<4;i++) line(c,'#9b82a2',2,19+23*i,8,13+i*29,113)
    for (let i=1;i<6;i++) line(c,'#9486a4',2,20-i*2,18*i,100+i*2,18*i+3)
    line(c,'#252b45',8,14,107,108,110)
  },
  arm:c=>{line(c,ink,52,58,22,67,102);line(c,skin,42,58,22,67,102);ellipse(c,67,104,28,20,skin)},
  foot:c=>{line(c,ink,46,43,21,44,100);line(c,skin,38,43,21,44,100);line(c,skin,25,44,105,99,107);line(c,ink,12,25,119,111,119);line(c,'#3e4541',9,61,95,75,118)},
  fish:c=>{shape(c,'#a3d1cd','M6 67 Q53 12 100 59 L122 38 120 93 97 75 Q56 110 6 67Z',ink,3);ellipse(c,28,61,5,5,ink)},
  letter:c=>{block(c,'#ffe6a8',5,26,118,76);line(c,'#9e6240',4,6,28,64,72,122,28);ellipse(c,64,70,10,10,'#bf4632')},
  pots:c=>{shape(c,'#c26139','M31 20H96L88 43Q147 90 84 118H44Q-19 90 40 43Z',ink,4);line(c,'#ffb260',6,29,21,99,21);line(c,'#913e28',8,18,76,110,76)},
  mango:c=>{
    for(const [x,y] of [[31,51],[64,38],[90,48],[54,65]] as const) ellipse(c,x,y,18,23,'#ffa836',ink,.7)
    shape(c,'#9f5936','M4 62 H124 L99 111 H29Z',ink,3);line(c,'#f4b35e',8,12,71,116,71);line(c,'#d0a25e',5,22,90,106,90)
  },
  can:c=>{block(c,'#762f29',20,30,88,86);block(c,'#cd5838',24,36,77,72);block(c,ink,30,11,30,20);ellipse(c,63,70,22,24,'#ffcf5f')},
  jar:c=>{shape(c,'#84bcaf','M35 20H93L104 37V103Q102 122 64 122Q26 122 24 103V37Z',ink,5);block(c,'#865a32',28,6,72,19);ellipse(c,64,72,27,31,'#fafa82');line(c,'#fffad7',5,37,45,37,80)},
}
