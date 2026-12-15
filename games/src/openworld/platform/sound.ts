import type { audio } from '../../engine/platform/audio'
import { handlingSounds, stations } from '../content/radio'
import { boatKind, zone } from '../sim/region'
import { hour, night, type Village } from '../sim/state'

export function soundscape(mix:ReturnType<typeof audio>) {
  let last=-1,kind=''
  function movement(w:Village) {
    const row=handlingSounds[w.kind]
    const beat=Math.floor(w.walk/row.stride)
    if(kind===w.kind&&beat>last&&last>=0&&w.speed>.25) {
      mix.effect(row.sound,row.rate*(beat%2?.97:1.03),row.gain)
    }
    last=beat;kind=w.kind
  }
  function play(w:Village,event:string) {
    const row=handlingSounds[w.kind]
    if(event==='board') mix.effect(row.board,row.rate)
    else if(['bell','double','long'].includes(event)) mix.effect(event,row.bell*(1+w.extras.bell*.14))
    else mix.effect(event)
  }
  function listen(w:Village) {
    const habitat=zone(w.x,w.y)
    const water=boatKind(w.kind)||w.y<115||['river','khal','beel','pond','ghat'].includes(habitat)
    const evening=hour(w)>=18||hour(w)<6
    const bed=water?'amb-river':evening?'amb-crickets':''
    const station=stations[w.extras.station]
    const programme=station&&station!=='autoRadio'?station:evening?'mus-nw-ch1':'mus-nw-title'
    const track=w.kind==='foot'?(night(w)?'mus-ow-night':'mus-ow-title'):(w.extras.radio?programme:'')
    mix.update(bed,track,w.extras.nishi>0||w.ghosts.some(g=>!g.gone&&g.age<52))
  }
  return {movement,play,listen}
}
