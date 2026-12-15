import { OrthographicCamera } from 'three'
import { clamp, random, type GameId } from '../core/game'
import { atlas } from '../render/batch'
import { effects } from '../render/brush'
import { StreetCamera, buildings, transport } from '../render/street'
import { Stage } from '../render/stage'
import { el, button, hud, options, slider, link, t } from './hud'
import { run } from './loop'
import { ui, words } from './words'

export function lab(game: GameId, scene: string) {
  const h = hud(game)
  const stage = new Stage(h.canvas, atlas({...effects,...transport}), h.quality)
  const top = game === 'openworld', look = scene === 'look', core = scene === 'core'
  const hz = top ? 60 : 120
  const camera = new StreetCamera()
  const ortho = new OrthographicCamera(-1,1,1,-1,.1,200)
  ortho.position.z = 40
  const place = (seed = 1) => ({ x:0,y:0,tick:0,rng:seed })
  let state = place(), count = look ? 16 : top ? 2000 : 400, lights = look ? 2 : top ? 80 : 24
  let hour = look ? 0 : 1
  const town = buildings(Array.from({length: 48},(_,i) => ({
    x: (i%24-12)*5, y: (i<24?1:-1)*8, h: 2+i%5, w: 4.4, d: 6, color: [0xcbb9a5,0xb4c8cb,0x91a5ae][i%3]!,
  })))
  if (!core && top) stage.scene.add(town)
  const panel = el('div',h.main,'','debug')
  panel.hidden = core
  if (!core) {
    button(h.actions,t(ui.tune),() => { panel.hidden = !panel.hidden })
    if (look) {
      const tilt = slider(panel,t(words('Tilt','কোণ')),0,0,49,1,v=>camera.tilt=v)
      options(panel,t(words('Camera','ক্যামেরা')), [words('Overhead','উপর'),words('Leaning','কাত'),words('Isometric','সমকোণী')].map(t),0,i=>{
        camera.iso = i===2; camera.tilt = [0,21,38][i]!; tilt.value = String(camera.tilt)
        tilt.dispatchEvent(new Event('input'))
      })
      slider(panel,t(words('Field of view','দৃষ্টিক্ষেত্র')),35,22,70,1,v=>camera.fov=v)
      slider(panel,t(words('Height','উচ্চতা')),26,12,55,1,v=>camera.height=v)
      slider(panel,t(words('Buildings','বাড়ি')),1,.2,2,.1,v=>town.scale.y=v)
    } else {
      slider(panel,t(words('Sprites','স্প্রাইট')),count,0,4000,20,v=>count=v)
      slider(panel,t(words('Lights','আলো')),lights,0,160,1,v=>lights=v)
    }
    options(panel,t(ui.cap),['720','1080'],stage.cap===720?0:1,i=>{stage.cap=i?1080:720; stage.resize()})
    options(panel,t(ui.tier),[t(ui.phone),t(ui.laptop)],stage.tier==='phone'?0:1,i=>{
      stage.autoTier=false; stage.tier=i?'laptop':'phone'; stage.resize()
    })
    options(panel,t(words('Light','আলো')), [words('Day','দিন'),words('Dusk','সন্ধ্যা'),words('Night','রাত')].map(t),hour,i=>hour=i)
  } else {
    h.hint.textContent=t(words('Drag to move · Arrow keys','টেনে সরান · তীর চিহ্ন'))
    h.main.onpointermove=e=>{
      if (e.buttons) {
        state.x=(e.clientX/innerWidth-.5)*20*stage.aspect
        state.y=(.5-e.clientY/innerHeight)*20
      }
    }
  }
  link(h.actions,t(ui.home),'./')
  let clock: ReturnType<typeof run> | undefined
  clock = run({ game, hz, canvas:h.canvas, input:h.input,
    state:()=>state, stats:()=>({...stage.stats(),count,lights}), reset:seed=>{state=place(seed)},
    pause:()=>{if(!core) panel.hidden=!panel.hidden},
    teleport:(x,y)=>{state.x=x;state.y=y},
    tick:cmd=>{
      state.tick++
      state.x=clamp(state.x+cmd.x*8/hz,-9*stage.aspect,9*stage.aspect)
      state.y=clamp(state.y+cmd.y*8/hz,-9,9)
    },
    render:(_,dt)=>{
      const b = stage.sprites, pos = state.tick/hz
      ortho.left=-10*stage.aspect; ortho.right=-ortho.left; ortho.top=10; ortho.bottom=-10; ortho.updateProjectionMatrix()
      if (core) b.put('white',state.x,state.y,0,1.5,1.5,0,0,0xf6c36b)
      else {
        const seed = {rng: 131}
        if (top) {
          b.put('white',0,0,0,150,10,1,0,0x646974)
          for (let i=-20;i<20;i++) b.put('white',i*2,.01,0,.9,.06,1,0,0xfaf1b2)
        }
        for(let i=0;i<count;i++) {
          const x=((random(seed)*64+pos*(i%2?2:62))%64)-32, y=(random(seed)-.5)*(look?7:18)
          const id=top? i%3?'ped-player':'veh-rickshaw':i%3?'lamp':'spirit'
          const scale=top && i%3?.78:1.35
          b.put(id,x,top?.2:y,top?-y:0,scale,top&&! (i%3)?2.4:scale,top?1:0,top?Math.PI*(i%2?.5:-.5):0)
        }
        for(let i=0;i<lights;i++) {
          const x=(random(seed)-.5)*48,y=(random(seed)-.5)*17
          stage.pool.add(x,top?.5:y,top?-y:0,3,0xfbb65e,.8,top)
        }
      }
      stage.draw(top&&!core?camera.view(state.x,state.y,stage.aspect):ortho,core?0xffffff:[0xffffff,0xc59591,0x59659d][hour]!,0x28394b,dt)
      if(clock && !core && state.tick%6<2) {
        const s=clock.stats()
        h.info.textContent=Math.round(1000/Math.max(1,s.frameMs))+' fps · '+s.frameMs.toFixed(1)+' / '+s.worstMs.toFixed(1)+' ms\n'+
          stage.width+' × '+stage.height+' · '+stage.stats().drawCalls+' '+t(words('draws','ড্র'))
      }
    },
  })
}
