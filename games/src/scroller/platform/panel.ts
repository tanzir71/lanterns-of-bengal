import { el } from '../../engine/platform/hud'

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
