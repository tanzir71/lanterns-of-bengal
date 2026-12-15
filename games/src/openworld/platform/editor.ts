import { clamp } from '../../engine/core/game'
import { button, el, options, t, type HUD } from '../../engine/platform/hud'
import { download } from '../../engine/platform/storage'
import { ui } from '../../engine/platform/words'
import { labels } from '../content/strings/editor'
import slice from '../content/world/slice.region.json'

type Data=typeof slice
const layers=['spots','homesteads','roads','footpaths','waterLanes','moorings','zones','water','landmarks'] as const
type Layer=typeof layers[number]
type Polyline='roads'|'footpaths'|'waterLanes'
const isLine=(layer:Layer):layer is Polyline=>layer==='roads'||layer==='footpaths'||layer==='waterLanes'
type XY=[number,number]
const pair=(a:(number|string)[],i=0):XY=>[Number(a[i]),Number(a[i+1])]
const rect=(x:number,y:number,w:number,h:number,color:string)=>
  '<rect x="'+x+'" y="'+(448-y-h)+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>'
const circle=([x,y]:XY,r:number,color:string)=>
  '<circle cx="'+x+'" cy="'+(448-y)+'" r="'+r+'" fill="'+color+'" stroke="#302033" stroke-width="1.8"/>'
const line=(road:number[][],color:string,width:number)=>
  '<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" points="'+
  road.map(p=>p[0]+','+(448-p[1]!)).join(' ')+'"/>'

function handles(data:Data,layer:Layer,index:number):XY[] {
  if(layer==='spots') {const {x,y}=data.spots[index]!;return [[x,y]]}
  if(isLine(layer)) return data[layer][index]!.map(p=>pair(p))
  if(layer==='moorings') return [pair(data.moorings[index]!,1)]
  const a=data[layer][index]!
  if(layer==='zones') return [pair(a,1),pair(a,3)]
  if(layer==='water') return [pair(a),pair(a,2)]
  return [pair(a)]
}
function adjust(data:Data,layer:Layer,index:number,handle:number,x:number,y:number) {
  if(layer==='spots') {Object.assign(data.spots[index]!,{x,y});return}
  if(layer==='moorings') {
    const row=data.moorings[index]!,[ox,oy]=pair(row,1)
    row[1]=x;row[2]=y
    for(const lane of data.waterLanes) for(const point of lane)
      if(point[0]===ox&&point[1]===oy) {point[0]=x;point[1]=y}
    return
  }
  if(isLine(layer)) {
    const road=data[layer][index]!,point=road[handle]!
    if(layer==='waterLanes') {
      for(const row of data.moorings) if(row[1]===point[0]&&row[2]===point[1]) {row[1]=x;row[2]=y}
      for(const p of data.waterLanes.flat()) if(p!==point&&p[0]===point[0]&&p[1]===point[1]) {p[0]=x;p[1]=y}
      point[0]=x;point[1]=y;return
    }
    // Move adjacent endpoints on their shared axis to preserve orthogonal strips.
    for(const other of [road[handle-1],road[handle+1]]) if(other) {
      if(other[0]===point[0]) other[0]=x
      else other[1]=y
    }
    point[0]=x;point[1]=y;return
  }
  const a=data[layer][index]!
  if(layer==='zones'||layer==='water') {
    const start=layer==='zones'?1:0
    if(handle===0) {
      a[start]=Math.min(x,Number(a[start+2])-1)
      a[start+1]=Math.min(y,Number(a[start+3])-1)
    } else {
      a[start+2]=Math.max(x,Number(a[start])+1)
      a[start+3]=Math.max(y,Number(a[start+1])+1)
    }
    if(layer==='zones'&&a[0]==='char') data.island=a.slice(1).map(Number)
  } else {a[0]=x;a[1]=y}
}
function ground(d:Data) {
  let svg=rect(0,0,576,448,'#768755')
  for(const [x=0,y=0,b=0,c=0] of d.water) svg+=rect(x,y,b-x,c-y,'#37677a')
  const [x=0,y=0,b=0,c=0]=d.island
  svg+=rect(x,y,b-x,c-y,'#d2b77c')
  for(const r of d.roads) svg+=line(r,'#d6bd86',4)
  for(const r of d.footpaths) svg+=line(r,'#f5ebb0',1.8)
  for(const r of d.waterLanes) svg+=line(r,'#90e7ed',1.8)
  for(const r of d.moorings) svg+=circle(pair(r,1),3.4,'#76effe')
  for(const [x=0,y=0] of d.homesteads) svg+=rect(x-9,y-6,18,12,'#9b5b42')+rect(x-5,y-4,10,8,'#e3bc87')
  for(const [x=0,y=0,w=0,h=0] of d.landmarks) svg+=rect(x-w/2,y-h/2,w,h,'#374c52')
  for(const p of d.spots) svg+=circle([p.x,p.y],4,'#f8ebbe')
  return svg
}

export function mapEditor(h:HUD) {
  let draft=structuredClone(slice),layer:Layer='spots',index=0
  const history:Data[]=[]
  function remember() {
    if(history.length>=40) history.shift()
    history.push(structuredClone(draft))
  }
  h.modal(t(ui.editor),body=>{
    el('div',body,t(labels.drag))
    const field=el('div',body,'','region-map')
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 576 448');field.append(svg)
    const status=el('div',body)
    options(body,t(labels.layer),layers.map(k=>t(labels[k])),0,n=>{layer=layers[n]!;index=0;refresh()})
    const select=el('div',body)
    const row=el('div',body,'','row')
    const bend=button(row,t(labels.bend),()=>{
      if(!isLine(layer)) return
      const road=draft[layer][index]!
      const [x,y]=pair(road[0]!),[bx,by]=pair(road[1]!)
      if(Math.hypot(bx-x,by-y)<6) return
      remember()
      // A pair of additional corners keeps both ends of a road fixed.
      const mx=Math.round((x+bx)/2),my=Math.round((y+by)/2)
      const ox=y===by?0:x+12>576?-12:12,oy=x===bx?0:y+12>448?-12:12
      if(layer==='waterLanes') road.splice(1,0,[mx,my])
      else road.splice(1,0,[mx,my],[mx+ox,my+oy],[bx+ox,by+oy])
      render()
    })
    const undo=button(row,t(labels.undo),()=>{draft=history.pop()??draft;refresh()})
    const save=button(row,t(ui.export),()=>download(draft,'slice.region.json'),'primary')
    function render() {
      let html=ground(draft)
      const pts=handles(draft,layer,index)
      if(layer==='water'||layer==='zones') {
        const [x,y]=pts[0]!,[u,v]=pts[1]!
        html+=rect(x,y,u-x,v-y,'#ffd45255')
      }
      if(isLine(layer)) html+=line(draft[layer][index]!,'#ffce57',5)
      svg.innerHTML=html+pts.map(p=>circle(p,7,'#ffce57')).join('')
      undo.disabled=!history.length
      bend.hidden=!isLine(layer)
      save.disabled=[...draft.roads,...draft.footpaths,...draft.waterLanes].some(road=>road.some((p,i)=>i>0&&p[0]===road[i-1]![0]&&p[1]===road[i-1]![1]))
      status.textContent=save.disabled?t(labels.issue):pts.map(p=>p.join(', ')).join('  ·  ')+
        (layer==='water'||layer==='zones'?'   '+t(labels.corner):'')
    }
    function refresh() {
      select.replaceChildren()
      const items=draft[layer].map((_,i)=>layer==='spots'?t(draft.spots[i]!.name):
        layer==='moorings'?t(draft.spots.find(s=>s.id===draft.moorings[i]![0])!.name):
        layer==='zones'?String(draft.zones[i]![0]):t(labels[layer])+' '+(i+1))
      options(select,t(labels.element),items,index,i=>{index=i;render()})
      render()
    }
    let pointer=-1,handle=0
    const locate=(e:PointerEvent)=>{
      const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
      return [clamp(Math.round(pt.x),0,576),clamp(448-Math.round(pt.y),0,448)] as const
    }
    field.onpointerdown=e=>{
      if(pointer!==-1) return
      const [x,y]=locate(e),points=handles(draft,layer,index)
      handle=points.reduce((a,[px,py],i)=>Math.hypot(x-px,y-py)<Math.hypot(x-points[a]![0],y-points[a]![1])?i:a,0)
      if(Math.hypot(x-points[handle]![0],y-points[handle]![1])>30) return
      pointer=e.pointerId;field.setPointerCapture(pointer);remember()
    }
    field.onpointermove=e=>{
      if(e.pointerId!==pointer) return
      adjust(draft,layer,index,handle,...locate(e));render()
    }
    field.onlostpointercapture=()=>{pointer=-1}
    refresh()
  })
}
