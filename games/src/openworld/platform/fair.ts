import { accumulator, clamp } from '../../engine/core/game'
import { button, el, slider, t, type HUD } from '../../engine/platform/hud'
import { ui } from '../../engine/platform/words'
import cfg from '../content/fair.json'
import { award, fairInput, playTurn, round } from '../sim/fair'
import { day, type Village } from '../sim/state'
import { festival } from '../sim/extras'
import { backdrop, pieces } from '../render/fair'
import { text } from './map'

export function fair(h:HUD,w:Village,index:number,save:()=>void) {
  const g=round(index),c=fairInput(),clock=accumulator(60)
  const id=cfg.ids[index]!,e=w.extras
  h.modal(text(id),p=>{
    const wrap=el('div',p,'','fair-game')
    const area=el('div',wrap,'','fair-board')
    const board=document.createElementNS('http://www.w3.org/2000/svg','svg')
    board.setAttribute('viewBox','0 0 300 300')
    board.setAttribute('aria-label',text(id))
    board.innerHTML=backdrop(index)+'<g class="moving"></g>'
    const layer=board.querySelector('.moving')!
    area.append(board)
    const panel=el('div',wrap,'','fair-controls')
    const help=el('div',panel,text(id+'Help'))
    const score=el('strong',panel)
    const note=el('div',panel)
    note.setAttribute('aria-live','polite')
    const controls=el('div',panel,'','fair-controls')
    if(festival(w)&&day(w)!==e.festival)
      note.textContent=text('fairPrize')+' · '+cfg.qualifying[index]+' → ৳'+cfg.reward
    let active=false,last=0,turn=0
    const held=new Set<string>(),events=new AbortController()
    const show=()=>{
      layer.innerHTML=pieces(g,c)
      score.textContent=text('turn')+' '+Math.min(cfg.turns,g.turn+1)+'/'+cfg.turns+'  ·  '+
        text('score')+' '+g.score+'  ·  '+text('result')+' '+(e.games[index]??0)
    }
    const start=button(controls,text('startFair'),()=>{
      active=true;start.remove();last=0
      actions.hidden=false
      if(index===2) hit?.focus({preventScroll:true})
    },'primary')
    const actions=el('div',controls,'','fair-controls')
    actions.hidden=true
    let aim:HTMLInputElement|undefined,hit:HTMLButtonElement|undefined
    if(index===1) {
      slider(actions,text('baseline'),c.base,70,230,1,v=>{c.base=v})
      aim=slider(actions,text('aim'),c.x,16,284,1,v=>{c.x=v;c.y=98})
    }
    const align=(s:number)=>{
      c.side=s
      for(const b of actions.querySelectorAll<HTMLButtonElement>('[data-side]'))
        b.setAttribute('aria-pressed',String(Number(b.dataset.side)===s))
    }
    if(index===2) {
      const row=el('div',actions,'','row')
      for(const dir of [-1,1]) button(row,text(dir<0?'leftField':'rightField'),()=>align(dir)).dataset.side=String(dir)
      align(c.side)
    }
    if(index!==0) hit=button(actions,text(index===1?'shot':'bat'),()=>{c.hit=true},'primary')
    function target(ev:PointerEvent) {
      const rect=area.getBoundingClientRect()
      c.x=clamp((ev.clientX-rect.left)*300/rect.width,0,300)
      c.y=clamp((ev.clientY-rect.top)*300/rect.height,0,300)
      if(aim) aim.value=String(c.x)
      if(index===2) {align(c.x<150?-1:1);c.hit=true}
    }
    area.onpointerdown=ev=>{
      if(!active||g.done) return
      area.setPointerCapture(ev.pointerId);target(ev)
    }
    area.onpointermove=ev=>{if(area.hasPointerCapture(ev.pointerId)&&index!==2) target(ev)}
    const key=(ev:KeyboardEvent)=>{
      if(!active||g.done||ev.target instanceof HTMLInputElement) return
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(ev.code)) return
      ev.preventDefault()
      if(ev.type==='keyup') {held.delete(ev.code);return}
      held.add(ev.code)
      if(ev.code==='Space'&&!ev.repeat)c.hit=true
      if(index===2&&ev.code.startsWith('Arrow'))align(ev.code==='ArrowLeft'?-1:1)
    }
    window.addEventListener('keydown',key,{signal:events.signal})
    window.addEventListener('keyup',key,{signal:events.signal})
    window.addEventListener('blur',()=>held.clear(),{signal:events.signal})
    const frame=(now:number)=>{
      if(!area.isConnected||!h.paused()) {events.abort();return}
      if(active&&!document.hidden) {
        clock.advance(last?(now-last)/1000:0,()=>{
          if(index!==2) {
            c.x=clamp(c.x+3*(Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'))),16,284)
            c.y=clamp(c.y+3*(Number(held.has('ArrowDown'))-Number(held.has('ArrowUp'))),16,264)
          }
          playTurn(g,c);c.hit=false
        })
        last=now
        if(hit) hit.disabled=g.moving||g.flight>0||g.swing>=0
        if(turn!==g.turn||g.flight===1) {
          turn=g.turn;h.vibrate()
          note.textContent=g.feedback?text(g.feedback)+(g.value?' · '+g.value:''):''
        }
        if(g.done) {
          events.abort()
          const prize=award(w,g)
          if(prize) note.textContent=text('fairPrize')+' · +৳'+prize
          save();show();help.remove();controls.replaceChildren()
          button(controls,text('playAgain'),()=>fair(h,w,index,save),'primary')
          button(controls,t(ui.next),h.resume)
          return
        }
        show()
      } else last=0
      requestAnimationFrame(frame)
    }
    show();requestAnimationFrame(frame)
  })
}
