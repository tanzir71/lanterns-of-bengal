import cfg from '../content/fair.json'
import { hoop, type Round, type FairInput } from '../sim/fair'

const dot=(x:number,y:number,r:number,fill:string,stroke='none',sw=1)=>
  '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'
const path=(d:string,fill:string,stroke='none',sw=1)=>
  '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'
const rect=(x:number,y:number,w:number,h:number,fill:string)=>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'
const tile=(x:number,y:number,a:number,body:string)=>
  '<g transform="translate('+x+' '+y+') rotate('+a+')">'+body+'</g>'
const indigo='#2a2532',gold='#ffce6e',cream='#fff2c5',ruby='#be3a35'
const board=rect(0,0,300,300,'#502d28')+rect(7,7,286,286,'#a66937')+rect(13,13,274,274,'#f5ce8a')+
  Array.from({length:22},(_,i)=>path('M14 '+(i*13+17)+'q146 -4 272 0','none','#a763301f')).join('')+
  dot(150,150,51,'none','#663732',2)+dot(150,150,42,'none',ruby)+
  Array.from({length:8},(_,i)=>tile(150,150,i*45,path('M0 -39L6 -13L0 -6L-6 -13Z',i%2?ruby:indigo))).join('')+
  Array.from({length:4},(_,i)=>tile(150,150,i*90,
    path('M-84 84H84 M-84 100H84 M-76 -76L-109 -109','none',indigo,1.7)+
    dot(-84,92,8,ruby,indigo)+dot(84,92,8,ruby,indigo)+dot(-73,-73,4,indigo))).join('')+
  cfg.carrom.holes.map(([x,y])=>dot(x!,y!,15,'#341d18','#9d572e',3)+dot(x!,y!,12,'#150f14')).join('')
const sky='<defs><linearGradient id="fair-sky" x2="0" y2="1"><stop stop-color="#336982"/><stop offset=".85" stop-color="#ffc37f"/></linearGradient></defs>'+
  rect(0,0,300,300,'url(#fair-sky)')+dot(242,194,26,'#ffe09b')+
  path('M0 228Q80 209 130 231T300 210V300H0Z','#8a8d61')+
  path('M0 242L31 224L56 242H70V225L113 217L144 244L210 231L244 241L281 218L300 224V300H0Z','#485e54')+
  path('M0 245L31 229L58 245M70 227L113 218L146 245M246 243L281 221L302 227','none','#283d40',7)+
  path('M0 276Q148 240 300 270V300H0Z','#203d42')+
  Array.from({length:5},(_,i)=>rect(15+56*i,248-i%2*7,8,9,gold)).join('')+
  dot(150,263,6,indigo)+path('M141 285L144 270H155L160 285Z',ruby)+path('M149 273L162 259','none',indigo,4)
const pitch=rect(0,0,300,300,'#34644d')+
  Array.from({length:8},(_,i)=>rect(0,i*40,300,20,'#3a6f52')).join('')+
  dot(150,148,132,'none','#dbebb1',2)+rect(112,18,76,257,'#cba371')+
  path('M110 45H190 M110 218H190M110 241H190 M118 208V255 M182 208V255','none',cream,2)+
  [28,252].map(y=>tile(150,y,0,rect(-12,-3,24,6,'#764c30')+[-8,0,8].map(x=>dot(x,0,3,cream,indigo)).join(''))).join('')+
  [[57,80],[248,72],[36,193],[245,236]].map(([x,y])=>dot(x!,y!,7,'#efcc56',indigo)+dot(x!,y!,4,indigo)).join('')
export const backdrop=(i:number)=>[sky,board,pitch][i]!

function kite(g:Round) {
  const goal=hoop(g),rad=cfg.kite.radius
  return dot(goal.x,goal.y,rad,'#ffe79821',gold,3)+
    '<circle cx="'+goal.x+'" cy="'+goal.y+'" r="'+(rad-4)+'" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="'+
    (2*Math.PI*(rad-4)*g.steady/cfg.kite.hold)+' 200"/>'+
    path('M162 259 Q'+(g.x+g.wind*69)+' '+(g.y*.5+160)+' '+g.x+' '+g.y,'none',cream,1.1)+
    tile(g.x,g.y,g.vx*5,path('M0 21Q-10 30 4 36T0 50','none',ruby,2)+
      path('M0 -19L18 -3L0 24L-18 -3Z','#db493b',indigo,1.6)+path('M0 -19V24L18 -3Z',gold)+
      path('M-17 -3Q0 -9 17 -3M0 -19V24','none',indigo)+path('M-6 32L5 26V32L-6 26Z',gold))+
    rect(12,284,276*(1-g.clock/cfg.kite.time),4,gold)
}
function carrom(g:Round) {
  const start=g.coins[0]!
  let body=!g.moving?tile(start.x,start.y,g.angle*180/Math.PI,
    '<path d="M0 -14V-178" stroke="#4f3345" stroke-width="2" stroke-dasharray="4 5"/>'):''
  for(const [i,p] of g.coins.entries()) if(!p.out) {
    const color=!i?'#318b8d':i===3?ruby:i%2?indigo:cream
    body+=dot(p.x+1.5,p.y+2.4,p.r,'#42241580')+dot(p.x,p.y,p.r,color,indigo,1.4)+
      dot(p.x,p.y,p.r-3,'none',i&&i%2?gold:'#66382a')+dot(p.x-2,p.y-3,1.5,'#fff8')
  }
  return body
}
function cricket(g:Round,c:FairInput) {
  const side=g.swing<0?c.side:g.side
  const progress=g.swing<0?0:Math.min(1,(g.clock+g.flight-g.swing)/15)
  const angle=side*(75-162*progress)
  const x=150-side*18
  return tile(x,236,0,dot(0,4,13,indigo)+rect(-13,-8,26,15,cream)+dot(0,0,8,'#22404b',indigo))+
    tile(x,232,angle,rect(-1.6,-16,3.2,16,indigo)+rect(-4,-44,8,29,'#fada90')+rect(-4,-25,8,3,ruby))+
    dot(g.x+3,g.y+4,5,'#2d1c2055')+dot(g.x,g.y,5,ruby,cream,1.5)+
    path('M'+(g.x-3)+' '+(g.y-3)+'l6 6','none',cream)
}
export function pieces(g:Round,c:FairInput) {
  return g.index===0?kite(g):g.index===1?carrom(g):cricket(g,c)
}
