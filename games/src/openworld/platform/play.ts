import { distance } from '../../engine/core/game'
import { button, el, hud, slider, t, toggle } from '../../engine/platform/hud'
import { params, run, testing } from '../../engine/platform/loop'
import { saves } from '../../engine/platform/storage'
import { ui, words } from '../../engine/platform/words'
import { scenery } from '../render/scene'
import { create, day, hour, migrate, night, part, type Village, type Work, type Vehicle } from '../sim/state'
import { enter, nearest, parked, start } from '../sim/life'
import { spot, zone } from '../sim/region'
import { PhysicsPort } from '../sim/physics/port'
import { step, teleport } from '../sim/village'
import { workMenu, price } from './jobs'
import { navigatorMap, text, tuning } from './map'
import { audio, attribution } from '../../engine/platform/audio'
import table from '../assets/audio/audio.json'
import credits from '../assets/audio/credits.json'

export async function play(scene:string) {
  const h=hud('openworld'),yard=scene==='yard'||scene==='stress',stress=scene==='stress'||params.has('stress')
  const mix=audio(import.meta.glob<string>('../assets/audio/*.mp3',{query:'?url',import:'default',eager:true}),table,h.prefs)
  h.credits(p=>attribution(p,credits))
  const sandbox=testing||yard||scene==='editor'
  const disk=saves('lob-ow',2,migrate)
  const store={...disk,write:(v:Village,slot=0)=>sandbox?Promise.resolve():disk.write(v,slot)}
  const previous=sandbox?undefined:await store.read().catch(()=>{h.toast(ui.failed);return undefined})
  let w=previous??create(17,yard,stress),physics=new PhysicsPort()
  const view=scenery(h.canvas,h.quality)
  const map=navigatorMap(h,()=>w)
  const act=h.add('act'),use=h.add('use'),bell=h.add('bell'),runButton=h.add('run'),drop=h.add('drop')
  const save=()=>{ if(!sandbox) void store.write(w).catch(()=>h.toast(ui.failed)) }
  const jobs=workMenu(h,()=>w,save,()=>map.show())
  const restore=(next:Village)=>{w=next;physics=new PhysicsPort();map.refresh(true)}
  const menu=h.menu(view.stage,store,()=>w,restore,p=>{
    jobs.status(p)
    button(p,text('dolil'),jobs.story)
    button(p,text('standing'),jobs.notebook)
    button(p,t(ui.map),()=>map.show())
    button(p,t(ui.help),()=>h.modal(t(ui.help),body=>{ el('div',body,text('controls'));el('div',body,text('intro')) },menu.pause))
    if(params.has('debug')||yard) button(p,t(ui.editor),()=>map.show(true))
  },p=>{
    el('strong',p,text('assist'))
    for(const key of Object.keys(w.assists) as (keyof typeof w.assists)[])
      toggle(p,text(key),w.assists[key],v=>{w.assists[key]=v;save()})
    slider(p,t(words('Camera tilt','ক্যামেরার কোণ')),view.eye.tilt,0,24,1,v=>view.eye.tilt=v)
  })
  if(yard) tuning(h,()=>w)
  function react() {
    for(const event of w.events.splice(0)) {
      const k=event.kind
      mix.effect(k)
      if(k==='save') save()
      if(k==='interact'&&!testing) jobs.interact()
      if(k==='story'&&!testing) jobs.story()
      if(k==='paid') h.toast(text(k)+' · '+price(event.value!))
      if(['accepted','poor','bank','closed','vehicle','bump','trouble','dusk','hurt','faint','morning','drifter','aleya','thief','stolen'].includes(k))
        h.toast(text(k))
      if(['bell','bump','paid','swing','hurt'].includes(k)) h.vibrate()
    }
  }
  const clock=run({
    game:'openworld',hz:60,canvas:h.canvas,input:h.input,
    tick:cmd=>{step(w,cmd,physics);react()},
    pause:menu.pause,hidden:save,
    state:()=>({tick:w.tick,x:w.x,y:w.y,heading:w.heading,speed:w.speed,vehicle:w.kind,cash:w.cash,time:hour(w),
      job:w.job,story:w.stage,zone:zone(w.x,w.y),energy:w.energy,oil:w.oil,standing:w.standing,trouble:w.trouble}),
    world:()=>w,reset:seed=>restore(create(seed,yard,stress)),teleport:(x,y)=>teleport(w,x,y),
    stats:()=>({...view.stage.stats(),bodies:physics.world.getBodyCount(),cars:w.cars.length,crowd:w.crowd.length}),
    extensions:{
      setClock:(hour:number)=>w.seconds=hour*60,
      setCamera:(tilt:number)=>view.eye.tilt=tilt,
      spawn:(k:Vehicle,x:number,y:number)=>{w.owned.push(k);enter(w,k,{x,y})},
      startGig:(type:Work,from:string)=>start(w,type,from),
    },
    render:(alpha,dt)=>{
      view.render(w,alpha,dt,h.prefs.reduce)
      const dest=map.refresh()
      const at=nearest(w), boat=parked(w), dark=night(w)
      mix.update(w.y<115||w.kind==='nouka'?'amb-river':dark?'amb-crickets':'',dark?'mus-ow-night':'mus-ow-title')
      const hh=String(Math.floor(hour(w))).padStart(2,'0'),mm=String(Math.floor(w.seconds%60)).padStart(2,'0')
      const mood=w.job?' · '+Math.round(w.job.mood)+'%':''
      const info=text('day')+' '+day(w)+'   '+hh+':'+mm+'   '+price(w.cash)+
        (dark?'   '+('◆'.repeat(w.energy))+' '+Math.round(w.oil)+'%':'')+(w.trouble?'   ! '+w.trouble:'')
      h.info.textContent=info+'\n'+(at?t(at.name):text(zone(w.x,w.y)))+' · '+text(['bhor','shokal','dupur','bikel','shondha','raat'][part(w)]!)+
        (yard?' · '+(w.speed*3.6).toFixed(1)+' km/h · '+(physics.world.getBodyCount())+' ◇':'')
      h.hint.textContent=dest+mood+(stress&&w.tick>0?' · '+clock.stats().stepMs.toFixed(2)+' ms':'')
      const ready=w.job&&distance(w,spot(w.job.to))<(w.job.type==='ferry'?8:4.5)
      act.textContent=ready?text('finish'):at?text('talk'):dark?t(ui.act):text('interact')
      use.hidden=w.kind==='foot'&&!boat
      use.textContent=text(w.kind==='foot'?'enter':'leave')
      runButton.hidden=w.kind!=='foot';bell.hidden=w.kind==='foot'||w.kind==='nouka'
      drop.hidden=w.job?.payload!=='fish';drop.textContent=text('drop')
      act.style.setProperty('--oil',(dark?w.oil:0)+'%')
    },
  })
  h.bind(clock.pause)
  window.addEventListener('pagehide',save)
  if(scene==='map'||scene==='editor') map.show(scene==='editor')
  else if(scene==='settings') menu.setup()
  else if(yard) h.toast(text('yard'),5000)
  else if(!previous&&!testing) h.modal(t(ui.openworld),p=>{
    el('div',p,text('intro'))
    el('div',p,text('grandmother'),'story-card')
    button(p,t(ui.next),h.resume,'primary')
    button(p,t(ui.map),()=>map.show())
  })
}
