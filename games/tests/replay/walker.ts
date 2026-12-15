import { idle, type Command } from '../../src/engine/core/game'
import { base, width } from '../../src/scroller/content/routes'
import { areaAt, blocked, feet, wickX, type Walk } from '../../src/scroller/sim/world'
import { action, tick } from '../../src/scroller/sim/walk'
import { bank } from '../../src/scroller/sim/move'

// The replay driver only sees world state. It advances the same command port as
// the browser and never sets positions, checkpoint flags or collision results.
export function decide(w:Walk):Command {
  const c=idle(),area=areaAt(w),tile=w.route.chunks[area],ground=feet(w)
  const at=w.x-area*width,act=action(w)
  c.x=1
  if(ground?.tile==='boat') {
    c.act=bank(w)===1&&!w.prev.act
    return c
  }
  if(blocked(w)&&w.x>width) {
    const dx=wickX(w.order[w.wicksLit]!)-w.x
    c.x=Math.abs(dx)<14?0:Math.sign(dx)
    c.act=Math.abs(dx)<20&&!w.prev.act
    return c
  }
  if(act==='light'||act==='open'||act==='deliver'||act==='pick') c.act=!w.prev.act
  if(act==='swing'&&!w.swing&&w.route.item!=='pots') {
    const target=w.spirits.some(s=>!s.safe&&!s.gone&&['drifter','thief'].includes(s.kind)&&s.x>=w.x&&s.x-w.x<98)
    c.act=target&&!w.prev.act
  }
  if(!ground) {
    c.jump=w.prev.jump&&w.dy<0
    return c
  }
  // Take each required rise separately. Start a marsh crossing early enough
  // to land on the first elevated board while the letter is still dry.
  if(tile==='steps') c.jump=w.y===base&&at>=52&&at<115||w.y===base-30&&at>=153&&at<210
  if(tile==='stile') c.jump=at>=142&&at<201&&w.y===base
  if(tile==='gap') c.jump=at>=193&&at<226
  if(tile==='rope') c.jump=at>=149&&at<185
  if(tile==='marsh') c.jump=at>=32&&at<94||at>=192&&at<240||at>=384&&at<436
  if(tile==='high') c.jump=at>=12&&at<80||at>=122&&at<180&&w.y===base-50
  if(tile==='moving') {
    const deck=w.ground.find(g=>g.area===area&&g.tile==='platform')!
    if(at>=121&&at<164&&ground!==deck) {
      c.x=0
      if(deck.x-area*width<200) {c.x=1;c.jump=true}
    }
    if(ground===deck) {
      c.x=w.x-deck.x>85?0:1
      if(at>=282) {c.x=1;c.jump=true}
    }
  }
  if(w.prev.jump) c.jump=false
  return c
}
export function traverse(w:Walk) {
  const lamps=new Set<number>()
  let peak=w.x,last=0
  const limit=120*12*w.route.chunks.length
  for(let i=0;i<limit&&!w.finish;i++) {
    tick(w,decide(w))
    const lamp=w.lamps[areaAt(w)]!
    if(lamp.lit&&Math.abs(w.x-lamp.x)<=60) lamps.add(lamp.area)
    if(w.x>peak+12) {peak=w.x;last=i}
    if(i-last>120*20) throw Error(w.route.id+' stopped in '+areaAt(w)+' at '+Math.round(w.x)+' with '+action(w))
  }
  return {lamps:lamps.size,items:w.pickups.filter(p=>p.got).length,finished:w.finish}
}
