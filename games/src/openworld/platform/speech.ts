import { Vector3 } from 'three'
import type { StreetCamera } from '../../engine/render/street'
import { el, t, type HUD } from '../../engine/platform/hud'
import { bark, neighbour } from '../sim/neighbours'
import { type Village } from '../sim/state'
import { message } from './map'

export function speech(h:HUD,eye:StreetCamera) {
  const box=el('div',h.main,'','speech')
  const pos=new Vector3()
  let next=0,last=-1,until=0,phrase=''
  let speaker:ReturnType<typeof neighbour>
  box.hidden=true
  return (w:Village)=>{
    if(w.tick<last) {next=0;until=0;speaker=undefined}
    last=w.tick
    if(w.tick>=next) {
      speaker=neighbour(w,5.7)
      next=w.tick+(speaker?480:36)
      if(speaker) {
        phrase=bark(w,speaker.id)
        until=w.tick+207
      }
    }
    if(!speaker||w.tick>=until||!w.extras.speech) {box.hidden=true;return}
    const camera=eye.iso?eye.ortho:eye.perspective
    pos.set(speaker.x,1,-speaker.y).project(camera)
    box.hidden=Math.abs(pos.x)>.83||pos.y<-.72||pos.y>.54
    if(box.hidden) return
    const m=message(phrase)
    const label=w.extras.bilingual?speaker.name.bn+' · '+m.bn+'\n'+m.en:t(speaker.name)+' · '+t(m)
    if(label!==box.textContent) box.textContent=label
    box.style.left=(50+pos.x*50)+'%'
    box.style.top=(50-pos.y*50)+'%'
  }
}
