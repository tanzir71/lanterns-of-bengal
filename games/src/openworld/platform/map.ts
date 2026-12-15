import { clamp, distance, type Point } from '../../engine/core/game'
import { button, el, options, slider, t, type HUD } from '../../engine/platform/hud'
import { download } from '../../engine/platform/storage'
import { ui, type Words } from '../../engine/platform/words'
import { monsoon, stop } from '../sim/extras'
import { extent, map, moorings, region, tripPlan, spot } from '../sim/region'
import type { Village } from '../sim/state'
import strings from '../content/strings/play.json'
import expanded from '../content/strings/estuary.json'
import street from '../content/strings/street.json'
import lore from '../content/strings/night.json'
import rules from '../content/world/night.json'
import fair from '../content/strings/fair.json'
import { mapEditor } from './editor'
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
  region.yards.map(r=>box(r.x-r.w/2,r.y-r.d/2,r.w,r.d,r.id==='gardens'?'#4c723f':'#ae915f')).join('')+
  map.surfaces.map(r=>box(r.x-r.w/2,r.y-r.d/2,r.w,r.d,r.kind==='brick'?'#bb7750':'#c0aa79')).join('')+
  map.blocks.map(b=>box(b.x-b.w/2,b.y-b.d/2,b.w,b.d,'#354139')).join('')
const line=(path:number[][],color:string)=>
  '<polyline fill="none" stroke="'+color+'" stroke-width="1.2" stroke-dasharray="3 2" points="'+
  path.map(([x,y])=>x+','+(448-y!)).join(' ')+'"/>'
const trails=region.footpaths.map(p=>line(p,'#f4dfac')).join('')
const channels=(wet:boolean)=>region.waterLanes
  .filter(path=>wet||!path.some(([x=0,y=0])=>y>=268&&y<=326&&x!==320))
  .map(p=>line(p,'#93d6db')).join('')
const flood=box(238,268,46,58,'#37677a')+box(288,268,92,58,'#37677a')
type Frame={x:number,y:number,width:number,height:number}
function drawing(parent:HTMLElement) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  parent.append(svg)
  svg.innerHTML=ground+'<g class="channels"></g><g class="pins"></g>'+
    '<polyline class="track" fill="none" stroke="#ffcc3e" stroke-linecap="round" stroke-linejoin="round"/>'+
    '<circle class="marker" fill="#fff7d1" stroke="#281c29"/>'
  const player=svg.querySelector('.marker')!,points=svg.querySelector('.pins')!,track=svg.querySelector('.track')!
  const layer=svg.querySelector('.channels')!
  let key='',last=''
  function draw(w:Village,path:Point[],frame?:Frame) {
    const scale=frame?frame.width/576:1
    const box=frame??{x:w.x-47,y:448-w.y-47,width:94,height:94}
    svg.setAttribute('viewBox',[box.x,box.y,box.width,box.height].join(' '))
    const wet=monsoon(w),flags=[wet,w.kind].join('/')
    if(key!==flags) {
      key=flags
      layer.innerHTML=(w.kind==='foot'?trails:'')+(wet?flood:'')+
        (['nouka','launch','engineboat'].includes(w.kind)?channels(wet):'')
    }
    const dest=stop(w),id=[dest,scale,wet].join('/')
    if(last!==id) {
      last=id
      const dot=frame?4.9*scale:1.7
      points.innerHTML=region.spots.map(p=>'<circle stroke="#453630" stroke-width="'+(.22*dot)+
        '" fill="'+(p.id===dest?'#ffd24f':'#f2dfb4')+'" cx="'+p.x+'" cy="'+(448-p.y)+
        '" r="'+(p.id===dest?1.4*dot:dot)+'"/>').join('')+
        moorings.filter(p=>wet||p.id!=='flood').map(p=>'<circle fill="#76effe" cx="'+p.x+'" cy="'+
          (448-p.y)+'" r="'+(.6*dot)+'"/>').join('')
    }
    track.setAttribute('stroke-width',String(frame?3.1*scale:1.85))
    track.setAttribute('points',path.map(p=>unit(p.x)+','+unit(448-p.y)).join(' '))
    player.setAttribute('cx',String(w.x));player.setAttribute('cy',String(448-w.y))
    player.setAttribute('r',String(frame?6*scale:3))
  }
  return {svg,draw}
}
export function navigatorMap(h:HUD,get:()=>Village) {
  const radar=button(h.main,'',()=>show(),'radar')
  radar.setAttribute('aria-label',t(ui.map))
  const mini=drawing(radar)
  let path:Point[]=[],last='',target=spot('ghat'),len=0,via='',reached=true
  function refresh(force=false) {
    const w=get()
    const guided=w.stage===4&&stop(w)==='banyan'&&w.guide.step<rules.guidePath.length
    const key=[w.kind,stop(w),guided?Math.round(w.guide.x/2)+','+Math.round(w.guide.y/2):'',
      Math.floor(w.x/2),Math.floor(w.y/2),monsoon(w)].join(':')
    if(force||last!==key) {
      target=guided?{...spot('banyan'),...w.guide,name:message('followLamp')}:spot(stop(w))
      const plan=tripPlan(w,target,w.kind,monsoon(w))
      path=plan.path;via=plan.transfer;reached=plan.reached
      len=0
      for(let i=2;i<path.length;i++) len+=distance(path[i-1]!,path[i]!)
      last=key
    }
    radar.hidden=w.extras.confusion>0
    if(force||w.tick%5===0) mini.draw(w,path)
    const metres=Math.round(len+(path[1]?distance(w,path[1]):0))
    const label=via?t(spot(via).name)+' → '+t(target.name):t(target.name)
    return w.extras.confusion?text('mamdo'):label+' · '+
      (!reached&&metres<5?text('changeMode'):metres+' '+text('mapMetres'))
  }
  function turn() {
    const w=get()
    return path.find((p,i)=>i>0&&distance(w,p)>Math.max(3,w.speed*.65))??path.at(-1)
  }
  function show(editor=false) {
    if(editor) return mapEditor(h)
    const w=get()
    h.modal(t(ui.map),p=>{
      const layout=el('div',p,'','map-layout')
      const panel=el('div',layout,'','region-map')
      const full=drawing(panel)
      const controls=el('div',layout,'','map-tools')
      const status=el('strong',controls)
      const locked=!!(w.job||w.extras.trip)
      const ids=region.spots
      const frame={x:0,y:0,width:576,height:448}
      function paint() {
        frame.x=clamp(frame.x,0,extent-frame.width);frame.y=clamp(frame.y,0,448-frame.height)
        full.draw(w,path,frame)
      }
      function center(point:Point) {
        frame.x=point.x-frame.width/2;frame.y=448-point.y-frame.height/2;paint()
      }
      function choose(i:number) {
        if(locked) return
        w.waypoint=ids[i]!.id;picker.selectedIndex=i
        status.textContent=refresh(true);center(target)
      }
      const picker=options(controls,text('route'),ids.map(s=>t(s.name)),ids.findIndex(s=>s.id===stop(w)),choose)
      picker.disabled=locked
      const row=el('div',controls,'','row')
      function zoom(factor:number) {
        const point={x:frame.x+frame.width/2,y:448-frame.y-frame.height/2}
        frame.width=clamp(frame.width*factor,144,576);frame.height=frame.width*448/576
        plus.disabled=frame.width===144;minus.disabled=frame.width===576
        center(point)
      }
      const minus=button(row,'−',()=>zoom(2)),plus=button(row,'+',()=>zoom(.5))
      minus.setAttribute('aria-label',text('mapOut'));plus.setAttribute('aria-label',text('mapIn'))
      minus.disabled=true
      button(row,text('mapHere'),()=>center(w))
      button(row,text('mapGoal'),()=>center(target))
      el('small',controls,text(locked?'mapBusy':'mapPan'))
      let drag:{id:number,matrix:DOMMatrix,x:number,y:number,origin:Point,moved:boolean}|undefined
      panel.onpointerdown=e=>{
        const matrix=full.svg.getScreenCTM()?.inverse()
        if(!matrix||drag) return
        drag={id:e.pointerId,matrix,x:e.clientX,y:e.clientY,origin:{x:frame.x,y:frame.y},moved:false}
        panel.setPointerCapture(e.pointerId)
      }
      panel.onpointermove=e=>{
        if(!drag||drag.id!==e.pointerId) return
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y
        if(!drag.moved&&Math.hypot(dx,dy)<6) return
        drag.moved=true
        frame.x=drag.origin.x-dx*drag.matrix.a;frame.y=drag.origin.y-dy*drag.matrix.d
        paint()
      }
      panel.onpointerup=e=>{
        if(!drag||drag.id!==e.pointerId) return
        const {matrix,moved}=drag;drag=undefined
        if(moved||locked) return
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix)
        const pt={x:p.x,y:448-p.y}
        const s=ids.reduce((a,b)=>distance(pt,a)<distance(pt,b)?a:b)
        if(distance(s,pt)<frame.width*.065) choose(ids.indexOf(s))
      }
      panel.onlostpointercapture=()=>{drag=undefined}
      status.textContent=refresh(true)
      center(w)
      button(controls,text('go'),h.resume,'primary')
    })
  }
  return {show,refresh,turn,radar}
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
