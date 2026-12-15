import { el } from '../../engine/platform/hud'

// Paper-cut chapter illustrations for the deed story. The dialogue remains DOM text.
export function illustration(parent:HTMLElement,stage:number) {
  const root=el('div',parent)
  root.setAttribute('aria-hidden','true')
  const dark=stage!==0&&stage!==6
  const sky=dark?'#24234a':'#efa268',water=dark?'#294361':'#588d91'
  const lamp=(x:number,y:number)=>'<g transform="translate('+x+' '+y+')"><circle r="16" fill="#f1ae51" opacity=".18"/>'+
    '<path d="M-6 5L-4-6H4L6 5Z" fill="#ffbf46"/><path d="M-4-6Q0-19 4-6M-6 7H6" stroke="#2e232e" stroke-width="2" fill="none"/>'+
    '<ellipse ry="4" rx="2" fill="#fff6af"/></g>'
  const distant=Array.from({length:18},(_,i)=>{
    const x=26*i-13, y=51-(i*19)%11
    return '<path fill="#444054" d="M'+x+' '+y+'l14 -10 14 10v28h-28Z"/>'+
      '<path fill="#f3a15f" d="M'+(x+8)+' '+(y+2)+'h5v7h-5z"/>'
  }).join('')
  const ripple=Array.from({length:48},(_,i)=>'<rect x="'+(41*i%411)+'" y="'+(68+i*13%41)+
    '" width="'+(5+i%16)+'" height="1" fill="#f1c674" opacity=".46"/>').join('')
  const boat='<path d="M72 68Q169 102 284 63L259 86Q181 109 100 88Z" fill="#171c32"/>'+
    '<path d="M102 80Q174 95 248 80" stroke="#ce7341" fill="none" stroke-width="3"/>'+
    '<path d="M126 80Q134 36 195 56Q209 59 213 83Z" fill="#a86540"/>'+
    '<path d="M126 80Q139 35 158 82M198 81Q198 52 178 53" stroke="#3d2835" stroke-width="4" fill="none"/>'+
    '<path d="M242 42L278 104" stroke="#cf9860" stroke-width="3"/>'+lamp(230,68)
  const tree='<path fill="#172537" d="M70 109Q127 87 117 39L62 22L101 29L84 5L135 27L165 2L152 24L216 8L150 42Q141 92 208 109Z"/>'+
    '<path d="M48 11V55M188 12L190 49M81 20L80 62" stroke="#172537" stroke-width="3"/>'+
    '<ellipse cx="123" cy="6" fill="#223443" rx="121" ry="24"/>'+lamp(186,81)
  const deed='<g transform="translate(265 55)rotate(-12)"><rect x="-57" y="-36" width="114" height="77" fill="#a66743"/>'+
    '<path fill="#ffde99" d="M-56-37H56V32L48 35L37 31L26 36H-56Z"/>'+
    '<path fill="none" d="M-47-29H47V25H-47Z" stroke="#b8884d"/>'+
    '<circle cx="26" cy="10" r="11" fill="#a94333"/><path fill="#ffca66" d="M17 11Q25 14 35 9L31 14H22Z"/></g>'
  root.innerHTML='<svg viewBox="0 0 420 110" style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg">'+
    '<rect width="420" height="110" fill="'+sky+'"/><circle cx="331" cy="29" r="19" fill="#ffe5a6"/>'+distant+
    '<rect y="62" width="420" height="48" fill="'+water+'"/>'+ripple+
    (stage===4||stage===5?tree:boat)+(stage===3||stage>=5?deed:'')+(stage===2?lamp(356,75):'')+
    '<rect x="1" y="1" width="418" height="108" fill="none" stroke="#ebbc77" stroke-width="2"/></svg>'
}
