import { distance, type Point } from '../../engine/core/game'
import { button, el, options, slider, t, type HUD } from '../../engine/platform/hud'
import { download } from '../../engine/platform/storage'
import { ui, type Words } from '../../engine/platform/words'
import { monsoon, stop } from '../sim/extras'
import { extent, map, region, route, spot } from '../sim/region'
import type { Village } from '../sim/state'
import strings from '../content/strings/play.json'
import expanded from '../content/strings/estuary.json'
import street from '../content/strings/street.json'
import lore from '../content/strings/night.json'
import rules from '../content/world/night.json'
import fair from '../content/strings/fair.json'
import './village.css'

const messages:Record<string,Words>={...strings,...expanded,...street,...fair,...lore}
export const message=(k:string)=>messages[k]??region.spots.find(s=>s.id===k)?.name??{en:k,bn:k}
export const text=(k:string)=>t(message(k))
const unit=(v:number)=>Math.round(v*10)/10
const box=(x:number,y:number,w:number,d:number,fill:string)=>
  '<rect x="'+x+'" y="'+(448-y-d)+'" width="'+w+'" height="'+d+'" fill="'+fill+'"/>'
const ground=box(0,0,extent,448,'#768755')+
  region.water.map(([x=0,y=0,bx=0,by=0])=>box(x,y,bx-x,by-y,'#37677a')).join('')+
  box(190,30,120,30,'#c5a36a')+
  map.surfaces.map(r=>box(r.x-r.w/2,r.y-r.d/2,r.w,r.d,r.kind==='brick'?'#bb7750':'#c0aa79')).join('')+
  map.blocks.map(b=>box(b.x-b.w/2,b.y-b.d/2,b.w,b.d,'#354139')).join('')
function drawing(parent:HTMLElement) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  parent.append(svg)
  svg.innerHTML=ground+'<g></g><polyline fill="none" stroke="#ffcf54" stroke-width="2.3"/><circle fill="#fff7d1" stroke="#281c29"/>'
  const player=svg.querySelector('circle')!,points=svg.querySelector('g')!,track=svg.querySelector('polyline')!
  return (w:Village,path:Point[],full:boolean)=>{
    const origin=Math.max(0,Math.min(extent-576,spot(w.waypoint).x-288))
    svg.setAttribute('viewBox',full?[origin,0,576,448].join(' '):[w.x-47,448-w.y-47,94,94].join(' '))
    points.innerHTML=region.spots.map(p=>'<circle fill="'+(p.id===stop(w)?'#ffd24f':'#e6d6ad')+
      '" cx="'+p.x+'" cy="'+(448-p.y)+'" r="'+(full?4.7:1.7)+'"/>').join('')
    track.setAttribute('points',path.map(p=>unit(p.x)+','+unit(448-p.y)).join(' '))
    player.setAttribute('cx',String(w.x));player.setAttribute('cy',String(448-w.y))
    player.setAttribute('r',full?'6':'3')
  }
}
export function navigatorMap(h:HUD,get:()=>Village) {
  const radar=button(h.main,'',()=>show(),'radar')
  radar.setAttribute('aria-label',t(ui.map))
  const draw=drawing(radar)
  let path:Point[]=[], last='',target=spot('ghat')
  function refresh(force=false) {
    const w=get()
    const guided=w.stage===4&&stop(w)==='banyan'&&w.guide.step<rules.guidePath.length
    const key=[w.kind,stop(w),guided?Math.round(w.guide.x/3)+','+Math.round(w.guide.y/3):'',Math.floor(w.x/6),Math.floor(w.y/6),monsoon(w)].join(':')
    if(force||last!==key) {
      target=guided?{...spot('banyan'),...w.guide,name:message('followLamp')}:spot(stop(w))
      path=route(w,target,w.kind,monsoon(w))
      last=key
    }
    radar.hidden=w.extras.confusion>0
    if(force||w.tick%5===0) draw(w,path,false)
    return w.extras.confusion?text('mamdo'):t(target.name)+' · '+Math.round(distance(w,target))+' m'
  }
  function show(editor=false) {
    const w=get()
    h.modal(t(ui.map),p=>{
      const panel=el('div',p,'','region-map')
      const full=drawing(panel)
      const status=el('div',p)
      function redraw() {
        status.textContent=refresh(true)
        full(w,path,true)
      }
      const ids=region.spots
      const picker=options(p,text('route'),ids.map(s=>t(s.name)),ids.findIndex(s=>s.id===w.waypoint),i=>{
        w.waypoint=ids[i]!.id;redraw()
      })
      let drag=false
      function point(e:PointerEvent) {
        const r=panel.getBoundingClientRect()
        const origin=Math.max(0,Math.min(extent-576,spot(w.waypoint).x-288))
        const pt={x:origin+Math.round((e.clientX-r.left)/r.width*576),y:Math.round((r.bottom-e.clientY)/r.height*448)}
        if(editor) Object.assign(spot(w.waypoint),pt)
        else {
          const s=ids.reduce((a,b)=>distance(pt,a)<distance(pt,b)?a:b)
          w.waypoint=s.id;picker.selectedIndex=ids.indexOf(s)
        }
        redraw()
      }
      panel.onpointerdown=e=>{drag=true;panel.setPointerCapture(e.pointerId);point(e)}
      panel.onpointermove=e=>{if(drag&&editor) point(e)}
      panel.onlostpointercapture=()=>{drag=false}
      redraw()
      if(editor) button(p,t(ui.export),()=>download(region,'slice.region.json'))
      button(p,text('go'),h.resume,'primary')
    })
  }
  return {show,refresh,radar}
}
export function tuning(h:HUD,get:()=>Village) {
  const p=el('div',h.main,'','debug')
  p.hidden=true
  button(h.actions,t(ui.tune),()=>{
    p.hidden=!p.hidden
    p.replaceChildren()
    const w=get()
    const kind=w.kind,data=w.vehicles[kind]
    el('strong',p,text(kind))
    for(const key of Object.keys(data) as (keyof typeof data)[]) {
      const v=data[key]
      slider(p,key,v,v*.4,v*1.8,.01,n=>data[key]=n)
    }
    button(p,t(ui.export),()=>download(w.vehicles,'vehicles.json'))
  })
}
