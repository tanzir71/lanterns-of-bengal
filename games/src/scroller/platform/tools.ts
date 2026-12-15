import { button, el, options, slider, t, type HUD } from '../../engine/platform/hud'
import { download } from '../../engine/platform/storage'
import { ui } from '../../engine/platform/words'
import { terrain, width, type Route } from '../content/routes'
import { names } from '../content/strings/play'
import type { Walk } from '../sim/world'

export function workshop(h:HUD,get:()=>Walk,project:(x:number,y:number)=>{x:number,y:number},replace:(route:Route)=>void) {
  const box=el('div',h.main,'','debug')
  box.hidden=true
  function tune() {
    box.hidden=!box.hidden
    if(box.hidden) return
    box.replaceChildren()
    const f=get().feel
    for(const key of Object.keys(f) as (keyof typeof f)[]) {
      const v=f[key]
      slider(box,key,v,v/2,v*1.6,v>=10?1:.01,n=>f[key]=n)
    }
    button(box,t(ui.export),()=>download(f,'feel.json'))
  }
  const edit=()=>{
    const w=get(),r=structuredClone(w.route)
    const cells=Object.keys(terrain)
    const p=el('div',h.main,'','debug')
    let at=Math.floor(w.x/width),drag=false
    const picker=options(p,t(names.piece!),cells,cells.indexOf(r.chunks[at]!),i=>{
      r.chunks[at]=cells[i]!
      replace(r)
    })
    options(p,t(names.pick!),['jar','memory','drifter','aleya','thief','bamboo','caller','guide'],0,()=>{})
    const kind=p.querySelectorAll('select')[1]!
    const abort=new AbortController()
    const place=(e:PointerEvent)=>{
      if(!drag) return
      const point=project(e.clientX,e.clientY)
      at=Math.max(0,Math.min(r.chunks.length-1,Math.floor(point.x/width)))
      picker.selectedIndex=cells.indexOf(r.chunks[at]!)
      const k=kind.value
      if(k==='jar') r.jars[0]=at
      else if(k==='memory') r.keepsake=at
      else {
        const spirit=r.threats.find(s=>s.kind===k)
        if(spirit) spirit.at=at
        else r.threats.push({kind:k,at,safe:false})
      }
      replace(r)
    }
    h.input.enabled=false;h.input.clear()
    h.main.addEventListener('pointerdown',e=>{
      if((e.target as HTMLElement).closest('button,.debug,.toolbar,.overlay')) return
      drag=true; place(e)
    },{signal:abort.signal})
    window.addEventListener('pointermove',place,{signal:abort.signal})
    window.addEventListener('pointerup',()=>{drag=false},{signal:abort.signal})
    button(p,t(ui.export),()=>download(r,r.id+'.json'))
    button(p,t(ui.close),()=>{abort.abort();p.remove();h.input.enabled=true})
  }
  return {tune,edit}
}
