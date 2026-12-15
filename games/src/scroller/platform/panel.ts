import { el } from '../../engine/platform/hud'
import type { Painting } from '../../engine/render/paintings'
import { block, ellipse, line, shape } from '../../engine/render/brush'
import { paint } from '../render/paint'

// Painted in code until a commissioned rickshaw panel is available.
export function panel(parent:HTMLElement,chapter:number) {
  const div=el('div',parent)
  const bloom=['#ec6447','#fbbc49','#d26e93','#db8445','#e64b37','#ead2a7'][chapter-1]!
  const petals=Array.from({length:8},(_,i)=>'<ellipse cy="-11" rx="4.2" ry="9.6" fill="'+bloom+'" stroke="#852837" transform="rotate('+45*i+')"/>').join('')
  const ornament='<g><path d="M0 20Q14 35 50 0Q34 26 0 20 M23 17Q26 -8 39 -7Q39 6 23 17" fill="#70af5c"/>'+petals+
    '<circle r="6" fill="#ffe59c"/></g>'
  div.innerHTML='<svg viewBox="0 0 400 78" aria-hidden="true" style="width:100%;height:auto;display:block">'+
    '<rect x="2" y="2" width="396" height="74" rx="5" fill="#174a4b" stroke="#e6b04e" stroke-width="2"/>'+
    '<rect x="7" y="7" width="386" height="64" rx="2" fill="none" stroke="#e46437"/>'+
    '<g transform="translate(42 36)">'+ornament+'</g><g transform="translate(358 36) scale(-1 1)">'+ornament+'</g>'+
    '<path fill="#f9b53c" d="M105 53 Q200 -45 295 53Z"/><path fill="#29899a" d="M94 45 Q142 39 200 46 T306 45 L270 65 H130Z"/>'+
    '<path fill="#212e39" d="M138 41Q190 57 254 38L235 54H158Z"/><path fill="#9d3227" d="M189 15L192 43H158Z"/>'+
    '<path fill="#ffec99" d="M193 13L226 41H195Z"/><path d="M116 55H149M184 60H214M249 55H282" stroke="#ffcf5a" stroke-width="2"/></svg>'
}

// A wide notebook illustration using the same house, bank and carrier as the last walk.
export function morning(parent:HTMLElement,art?:Record<string,Painting>) {
  const canvas=el('canvas',parent)
  canvas.width=1040;canvas.height=376
  canvas.setAttribute('aria-hidden','true')
  Object.assign(canvas.style,{display:'block',position:'static',zIndex:'auto',width:'100%',height:'auto',
    border:'2px solid #cfa159',borderRadius:'3px'})
  const c=canvas.getContext('2d')!
  c.scale(2,2)
  const scene=(id:string,x:number,y:number,h:number,aspect=1,mirror=false)=>{
    const w=(art?.[id]?.aspect??aspect)*h
    c.save()
    c.translate(x+(mirror?w/2:-w/2),y-h)
    c.scale((mirror?-w:w)/128,h/128)
    ;(art?.[id]??paint[id]!)(c)
    c.restore()
  }
  const sky=c.createLinearGradient(0,0,0,135)
  sky.addColorStop(0,'#8c82a2');sky.addColorStop(.56,'#f79d74');sky.addColorStop(1,'#ffe7a8')
  c.fillStyle=sky;c.fillRect(0,0,520,188)
  ellipse(c,208,89,35,35,'#fff4bd')
  for(let i=0;i<24;i++) ellipse(c,23*i,112,23,7+12*Math.sin(i)**2,'#81736e')
  block(c,'#be9280',0,110,520,74)
  for(let i=0;i<17;i++) {
    const x=208+Math.sin(i*17)*18
    line(c,'#ffe4a7',1.6,x-13-i,112+i*2,x+9+i,112+i*2)
  }
  for(let j=0;j<6;j++) {
    const x=138+17*j,y=28+Math.abs(3-j)*7
    line(c,'#564358',1.4,x-6,y-3,x,y,x+5,y-4)
  }
  scene('palm',66,142,184,.86)
  scene('anchor-sv-banana',488,149,116)
  scene('anchor-sv-house',383,151,138,1.35)
  scene('anchor-sv-banana',16,151,112)
  block(c,'#745136',0,147,520,41)
  for(let k=0;k<5;k++) scene('anchor-sv-bank',k*128+62,181,34,4)
  ellipse(c,250,149,42,2.8,'#644a37')
  if(art?.['anchor-sv-boy']) {
    scene('anchor-sv-boy',260,150,90)
    scene('anchor-sv-boy',232,150,59)
  }
  shape(c,'#493126','M0 181H520V188H0Z')
}
