import { clamp, distance } from '../../engine/core/game'
import { button, el, hud, slider, t, toggle } from '../../engine/platform/hud'
import { params, run, testing } from '../../engine/platform/loop'
import { readSetting, saves, settings } from '../../engine/platform/storage'
import { cameraTuning as cam } from '../content/camera'
import { ui, words } from '../../engine/platform/words'
import { villageArt } from '../render/paintings'
import { scenery } from '../render/scene'
import { create, day, hour, migrate, night, part, type Village, type Work, type Vehicle } from '../sim/state'
import { enter, location, nearest, parked, start } from '../sim/life'
import { boatKind, spot, zone } from '../sim/region'
import { stop, weather } from '../sim/extras'
import { conductorAction, onBeat } from '../sim/transit'
import { PhysicsPort } from '../sim/physics/port'
import { step, teleport } from '../sim/village'
import { workMenu, price } from './jobs'
import { navigatorMap, text, tuning } from './map'
import { audio, attribution } from '../../engine/platform/audio'
import table from '../assets/audio/audio.json'
import credits from '../assets/audio/credits.json'
import { illustration } from './story-card'
import { speech } from './speech'
import { soundscape } from './sound'

export async function play(scene:string) {
  const h=hud('openworld'),yard=scene==='yard'||scene==='stress',stress=scene==='stress'||params.has('stress')
  h.main.classList.add('village-controls')
  const mix=audio(import.meta.glob<string>('../assets/audio/*.mp3',{query:'?url',import:'default',eager:true}),table,h.prefs)
  const sound=soundscape(mix)
  h.credits(p=>attribution(p,credits))
  const visits=new Map([['town','market'],['coach','coach'],['battery','market'],['weavers','weavers'],['gardens','gardens'],['haat','haat'],['port','port'],['capital','capital'],
    ['bus','bus'],['flood','flood'],['courier','repair'],['festival','field'],['tong','shop'],['guide','home'],['landing','ghat'],['ferry','ghat'],['radio','bazaar'],['crossing','ghat'],['crossroads','bridge']])
  visits.set('vendor','fish')
  const visit=visits.get(scene)
  const sandbox=testing||yard||scene==='editor'||scene==='map'||!!visit
  const disk=saves('lob-ow',3,migrate)
  const store={...disk,write:(v:Village,slot=0)=>sandbox?Promise.resolve():disk.write(v,slot)}
  const previous=sandbox?undefined:await store.read().catch(()=>{h.toast(ui.failed);return undefined})
  let w=previous??create(17,yard,stress),physics=new PhysicsPort()
  if(visit) {
    location(w,spot(visit))
    w.waypoint=visit
    if(visit==='flood') w.extras.season=1
    if(scene==='vendor') {
      const market=spot('fish')
      location(w,{x:market.x-1.8,y:market.y-.7})
      w.seconds=595
    }
    if(scene==='landing') {
      location(w,{x:110,y:105})
      w.seconds=595;w.owned.push('rickshaw','nouka')
      const cycle=w.parked.find(p=>p.kind==='rickshaw')!
      cycle.x=112;cycle.y=105
    }
    if(scene==='battery') {
      w.owned.push('easybike');enter(w,'easybike',spot('market'))
      w.extras.charge=24;w.waypoint='station'
    }
    if(scene==='radio') {
      w.owned.push('rickshaw')
      enter(w,'rickshaw',{x:478,y:125.3})
      w.heading=Math.PI/2
      w.seconds=1160
    }
    if(scene==='guide') { w.stage=3;w.letterDay=0;w.seconds=1200 }
    if(scene==='ferry') {
      w.seconds=1092;w.owned.push('nouka');w.waypoint='char'
      enter(w,'nouka',{x:110,y:98});w.heading=2.2
    }
    if(scene==='crossing') {
      w.stage=1;w.ferries=5;w.seconds=1200;w.owned.push('nouka')
      enter(w,'nouka',{x:110,y:98})
    }
    if(scene==='crossroads') {location(w,{x:356,y:124});w.seconds=1320}
    w.cash=500
  }
  if(scene==='map') w.waypoint='pots'
  await document.fonts.load('700 17px "Baloo Da 2"','মাঝির ঘাট').catch(()=>{})
  const view=scenery(h.canvas,h.quality,await villageArt())
  const cameraKey='lob-ow'
  const camera=readSetting(cameraKey,{zoom:cam.defaultZoom,tilt:0})
  view.framing.zoom=Number.isFinite(camera.zoom)?clamp(camera.zoom,cam.minZoom,cam.maxZoom):cam.defaultZoom
  view.eye.tilt=Number.isFinite(camera.tilt)?clamp(camera.tilt,0,cam.maxTilt):0
  const map=navigatorMap(h,()=>w)
  const frame=()=>{
    settings(cameraKey,Object.assign(h.prefs,{zoom:view.framing.zoom,tilt:view.eye.tilt}))
    view.render(w,1,0,h.prefs.reduce,map.turn())
  }
  const talk=speech(h,view.eye)
  const act=h.add('act'),use=h.add('use'),bell=h.add('bell'),runButton=h.add('run'),drop=h.add('drop')
  const save=()=>{ if(!sandbox) void store.write(w).catch(()=>h.toast(ui.failed)) }
  const jobs=workMenu(h,()=>w,save,()=>map.show())
  const restore=(next:Village)=>{w=next;physics=new PhysicsPort();map.refresh(true)}
  button(h.actions,text('phone'),jobs.phone)
  const menu=h.menu(view.stage,store,()=>w,restore,p=>{
    jobs.status(p)
    button(p,text('dolil'),jobs.story)
    button(p,text('standing'),jobs.notebook)
    button(p,t(ui.map),()=>map.show())
    button(p,t(ui.help),()=>h.modal(t(ui.help),body=>{ el('div',body,text('controls'));el('div',body,text('intro')) },menu.pause))
    if(params.has('debug')||yard) button(p,t(ui.editor),()=>map.show(true))
  },p=>{
    const zoom=slider(p,t(words('Camera zoom (%)','ক্যামেরার জুম (%)')),view.framing.zoom,
      cam.minZoom,cam.maxZoom,cam.step,v=>{view.framing.zoom=v;frame()})
    const tilt=slider(p,t(words('Camera tilt','ক্যামেরার কোণ')),view.eye.tilt,0,cam.maxTilt,1,v=>{view.eye.tilt=v;frame()})
    for(const field of [zoom,tilt]) {
      const row=field.closest('label')!
      const show=()=>{p.classList.add('framing');row.classList.add('adjusting')}
      const hide=()=>{p.classList.remove('framing');row.classList.remove('adjusting')}
      field.addEventListener('pointerdown',show)
      for(const name of ['pointerup','pointercancel','lostpointercapture','blur']) field.addEventListener(name,hide)
    }
    jobs.climate(p)
    toggle(p,text('streetSpeech'),w.extras.speech,v=>{w.extras.speech=v;save()})
    toggle(p,text('twoLanguages'),w.extras.bilingual,v=>{w.extras.bilingual=v;save()})
    el('strong',p,text('assist'))
    for(const key of Object.keys(w.assists) as (keyof typeof w.assists)[])
      toggle(p,text(key),w.assists[key],v=>{w.assists[key]=v;save()})
  })
  if(yard) tuning(h,()=>w)
  function react() {
    for(const event of w.events.splice(0)) {
      const k=event.kind
      sound.play(w,k)
      if(k==='save') save()
      if(k==='interact'&&!testing) jobs.interact()
      if(k==='story'&&!testing) jobs.story()
      if(k==='paid') h.toast(text(k)+' · '+price(event.value!))
      if(k==='faresTaken') h.toast(text(k)+' × '+event.value)
      if(k==='stopCalled') h.toast(text(k)+' · '+text(stop(w)))
      if(k==='lost'||k==='late'||k==='release') h.toast(text(k))
      if(['accepted','poor','bank','closed','vehicle','bump','trouble','dusk','hurt','faint','morning','drifter','aleya','thief','stolen','nextStop','cast','caught','escaped','full','arbitration','impound','besho','mamdo','nishi','brahmo',
        'nishiTwo','nishiThree','quiet','clearMap','lostGuide','guideWait','hollow','charged','reserve','lowBattery','bankChange'].includes(k))
        h.toast(text(k))
      if(['bell','bump','paid','swing','hurt'].includes(k)) h.vibrate()
    }
  }
  const clock=run({
    game:'openworld',hz:60,canvas:h.canvas,input:h.input,
    tick:cmd=>{step(w,cmd,physics);sound.movement(w);react()},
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
      const dest=map.refresh()
      view.render(w,alpha,dt,h.prefs.reduce,map.turn())
      talk(w)
      const at=nearest(w), boat=parked(w), dark=night(w)
      sound.listen(w)
      const hh=String(Math.floor(hour(w))).padStart(2,'0'),mm=String(Math.floor(w.seconds%60)).padStart(2,'0')
      const mood=w.job?' · '+Math.round(w.job.mood)+'%':''
      const info=text('day')+' '+day(w)+'   '+hh+':'+mm+'   '+price(w.cash)+
        (w.kind==='easybike'?'   ⚡ '+Math.ceil(w.extras.charge)+'%':'')+
        (dark?'   '+('◆'.repeat(w.energy))+' '+Math.round(w.oil)+'%':'')+(w.trouble?'   ! '+w.trouble:'')
      h.info.textContent=info+'\n'+(at?t(at.name):text(zone(w.x,w.y)))+' · '+text(['bhor','shokal','dupur','bikel','shondha','raat'][part(w)]!)+
        (yard?' · '+(w.speed*3.6).toFixed(1)+' km/h · '+(physics.world.getBodyCount())+' ◇':'')
      const cue=conductorAction(w)
      const busHint=cue==='signalDriver'?(onBeat(w)?'  ★  ':'  ☆  ')+text(cue):cue==='callStop'?' · '+text('callTip'):''
      h.hint.textContent=dest+mood+busHint+(stress&&w.tick>0?' · '+clock.stats().stepMs.toFixed(2)+' ms':'')
      const ready=(w.job||w.extras.trip)&&distance(w,spot(stop(w)))<(boatKind(w.kind)?8:4.5)
      act.textContent=cue?text(cue):w.extras.nishi?text('answer'):ready?text(w.extras.trip?.kind==='conductor'?'tickets':'finish'):at?text('talk'):dark?t(ui.act):text('interact')
      use.hidden=w.extras.trip?.kind==='conductor'||w.kind==='foot'&&!boat
      use.textContent=text(w.kind==='foot'?'enter':'leave')
      runButton.hidden=w.kind!=='foot';bell.hidden=w.kind==='foot'||w.kind==='nouka'
      drop.hidden=w.job?.payload!=='fish';drop.textContent=text('drop')
      if(weather(w)===3&&w.tick%900===1) h.toast(text('stormHint'))
      act.style.setProperty('--oil',(dark?w.oil:0)+'%')
    },
  })
  h.bind(clock.pause)
  window.addEventListener('pagehide',save)
  if(scene==='map'||scene==='editor') map.show(scene==='editor')
  else if(scene==='settings') menu.setup()
  else if(yard) h.toast(text('yard'),5000)
  else if(visit) h.toast(t(spot(visit).name)+' · '+text('talk'),4800)
  else if(!previous&&!testing) h.modal(t(ui.openworld),p=>{
    illustration(p,0)
    el('div',p,text('intro'))
    el('div',p,text('grandmother'),'story-card')
    button(p,t(ui.next),h.resume,'primary')
    button(p,t(ui.map),()=>map.show())
  })
}
