import { button, el, options, slider, t, toggle, type HUD } from '../../engine/platform/hud'
import { download } from '../../engine/platform/storage'
import { ui } from '../../engine/platform/words'
import { terrain, width, type Route } from '../content/routes'
import { names } from '../content/strings/play'
import { tools } from '../content/strings/editor'
import prices from '../content/threats.json'
import type { Walk } from '../sim/world'

export function workshop(h:HUD,get:()=>Walk,project:(x:number,y:number)=>{x:number,y:number},replace:(route:Route,at:number)=>void) {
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
  let editing=false
  const edit=()=>{
    if(editing) return
    editing=true
    box.hidden=true
    const w=get(),cells=Object.keys(terrain)
    const cost:Record<string,number>=prices
    const caption:typeof names={...names,...tools}
    const title=(id:string)=>t(caption[id]!)
    const kinds=['jar','memory',...Object.keys(prices)]
    const history:Route[]=[]
    const p=el('div',h.main,'','debug')
    let r=structuredClone(w.route),at=Math.floor(w.x/width),key='jar',selected=0,safe=false
    const position=slider(p,title('segment'),at+1,1,r.chunks.length,1,n=>{at=n-1;preview()})
    const picker=options(p,t(names.piece!),cells.map(title),cells.indexOf(r.chunks[at]!),i=>{
      remember();r.chunks[at]=cells[i]!;preview()
    })
    options(p,title('object'),kinds.map(title),0,i=>{key=kinds[i]!;selected=key==='memory'?0:-1;refresh()})
    const group=el('div',p)
    const hint=el('div',p,title('drag'))
    const row=el('div',p,'','row')
    const put=button(row,title('move'),()=>{remember();place(at);preview()})
    const remove=button(row,title('remove'),()=>{
      remember()
      if(key==='jar') r.jars.splice(selected,1)
      else if(key!=='memory') r.threats.splice(selected,1)
      selected=-1;preview()
    })
    const undo=button(row,title('undo'),()=>{r=history.pop()??r;selected=key==='memory'?0:-1;preview()})
    const save=button(p,t(ui.export),()=>download(r,r.id+'.json'),'primary')
    function remember() {
      if(history.length>=40) history.shift()
      history.push(structuredClone(r))
    }
    function preview() {
      replace(r,at);refresh()
    }
    function refresh() {
      picker.selectedIndex=cells.indexOf(r.chunks[at]!)
      position.value=String(at+1)
      position.parentElement!.querySelector('output')!.value=position.value
      group.replaceChildren()
      const entries=key==='jar'?r.jars.map((at,i)=>({at,i})):key==='memory'?[{at:r.keepsake,i:0}]:
        r.threats.map((v,i)=>({...v,i})).filter(v=>v.kind===key)
      if(key!=='memory') entries.unshift({at:-1,i:-1})
      options(group,title('edit'),entries.map(v=>v.i<0?title('new'):'#'+(v.at+1)),
        entries.findIndex(v=>v.i===selected),i=>{
          const entry=entries[i]!
          selected=entry.i
          if(entry.at>=0) at=entry.at
          preview()
        })
      if(key!=='jar'&&key!=='memory') {
        if(selected>=0) safe=r.threats[selected]!.safe
        toggle(group,title('safe'),safe,value=>{
          safe=value
          if(selected>=0) {remember();r.threats[selected]!.safe=safe;preview()}
        })
      }
      put.textContent=selected<0?title('new'):title('move')
      remove.disabled=key==='memory'||selected<0
      undo.disabled=!history.length
      const dread=r.threats.reduce((n,s)=>n+(s.safe?0:cost[s.kind]??0),0)
      const clash=new Set([...r.jars,r.keepsake]).size!==r.jars.length+1
      hint.textContent=title('budget')+' '+dread+'/6\n'+title(clash?'overlap':'drag')
      save.disabled=clash||dread>6
    }
    function place(index:number) {
      if(key==='memory') r.keepsake=index
      else if(key==='jar') {
        if(selected<0) selected=r.jars.length
        r.jars[selected]=index
      } else {
        if(selected<0) selected=r.threats.length
        r.threats[selected]={at:index,kind:key,safe}
      }
    }
    const abort=new AbortController()
    let pointer=-1,last=-1
    function drag(e:PointerEvent) {
      if(e.pointerId!==pointer) return
      const point=project(e.clientX,e.clientY)
      const index=Math.max(0,Math.min(r.chunks.length-1,Math.floor(point.x/width)))
      if(last===index) return
      last=index;place(index);replace(r,at);refresh()
    }
    h.input.enabled=false;h.input.clear()
    h.main.addEventListener('pointerdown',e=>{
      if(pointer!==-1||(e.target as HTMLElement).closest('button,.debug,.toolbar,.overlay')) return
      remember();last=-1;pointer=e.pointerId;h.main.setPointerCapture(pointer);drag(e)
    },{signal:abort.signal})
    h.main.addEventListener('pointermove',drag,{signal:abort.signal})
    h.main.addEventListener('lostpointercapture',()=>{pointer=-1},{signal:abort.signal})
    button(p,t(ui.close),()=>{abort.abort();p.remove();editing=false;h.input.enabled=true})
    preview()
  }
  return {tune,edit,editing:()=>editing}
}
