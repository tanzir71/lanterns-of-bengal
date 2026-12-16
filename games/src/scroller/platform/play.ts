import { endless } from '../sim/endless'
import { hud, t, button, el, options } from '../../engine/platform/hud'
import { params, run, testing } from '../../engine/platform/loop'
import { saves } from '../../engine/platform/storage'
import { ui } from '../../engine/platform/words'
import { base, chapters, path, routes, width, yard, type Route } from '../content/routes'
import { names } from '../content/strings/play'
import { riverScene } from '../render/scene'
import { blocked, choose, feet, fresh, loadProgress, makeWorld, puzzleStart, type Difficulty, type Progress } from '../sim/world'
import { action, goals, teleport, tick, withinReach } from '../sim/walk'
import { morning, panel } from './panel'
import { workshop } from './tools'
import { audio, attribution } from '../../engine/platform/audio'
import table from '../assets/audio/audio.json'
import credits from '../assets/audio/credits.json'
import './controls.css'

const label=(key:string)=>names[key]?t(names[key]):key
const bits=(mask:number)=>[1,2,4].filter(i=>mask&i).length
export async function play(scene:string) {
  const h=hud('scroller')
  h.main.classList.add('walk-controls')
  const mix=audio(import.meta.glob<string>('../assets/audio/*.mp3',{query:'?url',import:'default',eager:true}),table,h.prefs)
  h.credits(p=>attribution(p,credits))
  const requested=routes.findIndex(s=>s.id===scene)
  let sandbox=['yard','art','path','endless','editor','select'].includes(scene)||testing||requested>=0
  const disk=saves('lob-sc',1,loadProgress)
  const store={...disk,write:(p:Progress,slot=0)=>sandbox?Promise.resolve():disk.write(p,slot)}
  let progress=sandbox?fresh():await store.read().catch(()=>{h.toast(ui.failed);return undefined})??fresh()
  if(requested>=0) { sandbox=true;progress=fresh();choose(progress,requested);progress.unlocked=Math.min(14,requested) }
  const labs:Record<string,Route>={yard,path,art:{...path,id:'art'},endless:endless(21)}
  let leg=0
  if(labs[scene]) progress=fresh()
  if(scene==='endless') progress.unlocked=14
  let world=makeWorld(labs[scene]??routes[progress.current]!,progress)
  if(scene==='art') teleport(world,186,406)
  const art=await import('../render/candidates').then(m=>m.approvedArt(h.quality.cap)).catch(()=>undefined)
  const view=riverScene(h.canvas,h.quality,art)
  const act=h.add('act'),jump=h.add('jump'),drop=h.add('drop')
  const save=()=>{ if(!sandbox) void store.write(progress).catch(()=>h.toast(ui.failed)) }
  function load(i:number,restart=true) {
    if(!routes[i]) return
    if(restart) choose(progress,i)
    world=makeWorld(routes[i]!,progress)
    h.resume()
    h.toast(t(world.route.name)+'\n'+t(world.route.request),5500)
    save()
  }
  function book(all=false) {
    mix.chooseMusic('mus-nw-title')
    h.modal(t(ui.book),p=>{
      panel(p,world.route.chapter)
      if(art) {
        const row=el('div',p,'','row')
        row.style.justifyContent='center'
        for(const [id,width,height] of [['anchor-sv-boy',29,116],['anchor-sv-rickshaw',192,128]] as const) {
          const paint=art[id]
          if(!paint) continue
          const canvas=el('canvas',row)
          canvas.width=width*2; canvas.height=height*2
          Object.assign(canvas.style,{position:'static',width:width+'px',height:'auto',zIndex:'auto',maxWidth:'70%',flex:'0 1 auto'})
          const ctx=canvas.getContext('2d')!
          ctx.scale(canvas.width/128,canvas.height/128)
          paint(ctx)
        }
      }
      el('div',p,label('memory')+' · '+progress.memories.filter(i=>i<15).length+'/15   ✧ '+label('jar')+' · '+progress.collected.length)
      for(let chapter=0;chapter<5;chapter++) {
        const ids=[chapter*3,chapter*3+1,chapter*3+2]
        const sum=ids.reduce((n,i)=>n+bits(progress.wicks[i]??0),0)
        el('strong',p,(chapter+1)+' · '+t(chapters[chapter]!)+'    '+sum+'/9')
        for(const i of [...ids,15+chapter]) {
          const route=routes[i]!,bonus=i>=15
          const enabled=all||(bonus?sum>=6:i<=progress.unlocked)
          const b=button(p,(bonus?label('bonus')+' · ':'')+t(route.name)+'  '+[1,2,4].map(v=>(progress.wicks[i]??0)&v?'◆':'◇').join(''),()=>{
            if(all) { sandbox=true;progress=fresh();progress.unlocked=Math.min(i,14) }
            load(i,i!==progress.current||world.finish)
          })
          b.disabled=!enabled
          if(progress.memories.includes(i)) el('div',p,t(route.memory))
        }
      }
      if(progress.finished || all) {
        el('strong',p,'6 · '+t(chapters[5]!))
        for(const i of [20,21,22]) {
          const route=routes[i]!
          button(p,t(route.name),()=>load(i)).disabled=!all&&i>20&&progress.wicks[i-1]===undefined
          if(progress.memories.includes(i)) el('div',p,t(route.memory))
        }
      }
      if(progress.finished) button(p,label('endless'),()=>location.assign('?scene=endless'))
      if(progress.finished && routes.slice(0,15).every((_,i)=>progress.memories.includes(i)))
        button(p,t(chapters[4]!),ending)
    })
  }
  function ending() {
    mix.chooseMusic('mus-nw-dawn')
    h.modal(t(chapters[4]!),p=>{
      morning(p,art)
      el('div',p,label('end'))
      button(p,t(ui.book),()=>book(),'primary')
    },()=>book())
  }
  function score(p:HTMLElement) {
    const marks=goals(world)
    el('div',p,['jar','flame','lamps'].map((k,i)=>((marks&(1<<i))?'◆ ':'◇ ')+label(k)).join('  ·  '))
  }
  function complete() {
    save()
    const current=progress.current
    if(current===14) mix.chooseMusic('mus-nw-dawn')
    h.modal(t(world.route.name),p=>{
      if(world.route.id==='endless') el('strong',p,t(chapters[world.route.chapter-1]!)+' · '+(leg+1))
      if(current===14) morning(p,art)
      else panel(p,world.route.chapter)
      el('div',p,progress.lost?label('spent'):t(world.route.memory))
      score(p)
      if(world.route.id==='endless') button(p,t(ui.next),()=>{
        progress={...fresh(),unlocked:14,mode:progress.mode}
        const next=endless(world.tick,++leg)
        world=makeWorld(next,progress,world.tick)
        h.resume()
        h.toast(t(chapters[next.chapter-1]!)+' · '+(leg+1)+'\n'+t(next.request),5200)
      },'primary')
      else if(labs[scene]) button(p,label('replay'),()=>{world=makeWorld(labs[scene]!);h.resume()})
      else {
        if(current<14||current===20||current===21) button(p,t(ui.next),()=>load(current+1),'primary')
        if(current===14 && routes.slice(0,15).every((_,i)=>progress.memories.includes(i))) button(p,t(chapters[4]!),ending,'primary')
        button(p,label('replay'),()=>load(current))
      }
      button(p,t(ui.book),()=>book())
    },()=>book())
  }
  const tools=workshop(h,()=>world,view.project,(route,at)=>{
    sandbox=true
    progress={...fresh(),current:progress.current,unlocked:14,mode:progress.mode}
    const next=makeWorld(route,progress)
    next.gate=true
    if(at>1) next.wicksLit=next.order.length
    teleport(next,at*width+48,base)
    world=next
  })
  const menu=h.menu(view.stage,store,()=>progress,(p:Progress)=>{
    progress=p;load(p.current,false)
  },p=>{
    el('div',p,t(world.route.name)+' · '+t(world.route.request))
    score(p)
    button(p,t(ui.book),()=>book())
    button(p,t(ui.help),()=>h.modal(t(ui.help),body=>{el('div',body,label('help'))},menu.pause))
    button(p,label('replay'),()=>labs[scene]?location.reload():load(progress.current))
    if(params.has('debug')||scene==='editor'||scene==='yard') {
      button(p,label('scene'),()=>book(true))
      button(p,t(ui.editor),()=>{h.resume();tools.edit()})
    }
  },p=>{
    const modes:Difficulty[]=['calm','story','dark']
    options(p,label('mode'),modes.map(label),modes.indexOf(progress.mode),i=>{progress.mode=modes[i]!;save()})
  })
  if(scene==='yard') button(h.actions,t(ui.tune),tools.tune)
  const loop=run({
    game:'scroller',hz:120,input:h.input,canvas:h.canvas,
    pause:menu.pause,hidden:save,
    reset:seed=>{progress=fresh();world=makeWorld(labs[scene]??routes[Math.max(requested,0)]!,progress,seed)},
    teleport:(x,y)=>teleport(world,x,y),
    state:()=>({x:world.x,y:world.y,tick:world.tick,oil:world.oil,scene:world.route.id,
      grounded:!!feet(world),rider:feet(world)?.tile,progress:world.progress,finish:world.finish,action:action(world)}),
    world:()=>world,stats:()=>view.stage.stats(),
    extensions:{loadScene:(id:string)=>{const route=routes.find(r=>r.id===id)??labs[id];if(route)world=makeWorld(route)},
      spawn:(kind:string,x:number)=>world.spirits.push({kind,x,home:x,y:350,safe:false,at:0,warning:0,grab:0,dir:0,chase:false,gone:false,fade:0,retreat:0})},
    tick:cmd=>{
      if(tools.editing()) return
      world.reduce=h.prefs.reduce
      tick(world,cmd)
      for(const event of world.events) {
        mix.effect(event.kind)
        if(!h.prefs.reduce&&(event.kind==='water'||event.kind==='wake')) {
          const duration=event.kind==='water'?310:690
          h.canvas.animate([{opacity:0},{opacity:0,offset:.12},{opacity:1}],{duration,easing:'ease-out'})
        }
        if(['lamp','save','jar','memory','lost','spent','wake'].includes(event.kind)) save()
        if(!world.reduce&&event.kind==='jar') h.info.animate(
          [{color:'#ffeb84',backgroundColor:'#714218',transform:'scale(1.06)'},{transform:'scale(1)'}],
          {duration:430,easing:'ease-out'})
        if(['lamp','banish','hurt','jump','deliver','jar'].includes(event.kind)) h.vibrate(event.kind==='hurt'?50:15)
        if(['call','glint','lost','hands','missing','water','wake','memory','wrong','opened','spent','waitChild','needLamp','callsOver'].includes(event.kind)) h.toast(label(event.kind))
      }
      if(world.finish&&!testing) complete()
    },
    render:(alpha,dt)=>{
      view.render(world,alpha,dt)
      const calling=world.spirits.find(s=>s.kind==='caller'&&s.warning>0&&s.warning<=191&&!s.chase&&!s.gone&&(s.dir||s.safe))
      if(!h.paused()) mix.update(feet(world)?.tile==='boat'||world.wet?'amb-river':'amb-crickets',
        'mus-nw-ch'+(world.route.chapter===6?2:world.route.chapter),!!calling)
      const a=action(world),item=world.route.item
      if(act.textContent!==label(a)) act.textContent=label(a)
      if(act.dataset.intent!==a) act.dataset.intent=a
      act.classList.toggle('in-reach',a==='swing'&&withinReach(world)&&(!world.cargo||item!=='pots'))
      jump.hidden=feet(world)?.tile==='boat'
      const atLamp=world.lamps.some(l=>l.lit&&Math.abs(l.x-world.x)<120)&&
        !['cart','boat','platform'].includes(feet(world)?.tile??'')
      drop.hidden=!world.cargo||item==='child'||(item!=='oil'&&(!atLamp||!feet(world)||world.y>base))
      drop.textContent=item==='oil'?label('use'):t(ui.drop)
      act.style.setProperty('--oil',world.oil+'%')
      const tally=(world.cargo?label(item)+'  ·  ':'')+'✧ '+world.progress.jars.length+'/'+world.route.jars.length
      if(h.info.textContent!==tally) h.info.textContent=tally
      h.hint.textContent=calling?label('call')+' '+(Math.floor((calling.warning-1)/95)+1)+'/3':
        world.dropAt>=0&&Math.abs(world.x-world.dropAt)>60?(world.dropAt<world.x?'← ':'→ ')+label('pick')+' · '+label(item):
        blocked(world)&&world.x>puzzleStart-270?label('sequence')+' '+world.wicksLit+'/3':
        feet(world)?.tile==='boat'?label('board'):world.x<460?label('movement'):
        a!=='swing'&&matchMedia('(pointer:fine)').matches?label(a)+'  ·  X':''
    },
  })
  h.bind(loop.pause)
  window.addEventListener('pagehide',save)
  if(scene==='book') book()
  else if(scene==='settings') menu.setup()
  else if(scene==='editor') tools.edit()
  else if(scene==='select') book(true)
  else if(!testing) h.toast(t(world.route.name)+'\n'+t(world.route.request),5400)
}
