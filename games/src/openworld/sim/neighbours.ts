import { distance } from '../../engine/core/game'
import { weather } from './extras'
import { named, para, part, type Village } from './state'
import offers from '../content/neighbours.json'

export function neighbour(w:Village,radius=4) {
  return named(w).filter(n=>distance(n,w)<radius).sort((a,b)=>distance(a,w)-distance(b,w))[0]
}
export function bark(w:Village,id:number) {
  const standing=w.standing[para(w.x,w.y)]
  if(w.ring>0&&w.beeps>1) return 'ringWarning'
  if(w.trouble>0) return 'roadWarning'
  const at=Math.floor(w.tick/480)+id
  const climate=weather(w)
  if(climate&&at%2) return ['','mistLine','rainLine','stormLine'][climate]!
  if(standing>=25&&at%3===1) return standing>=80?'honoured':standing>=50?'deeds':'recognised'
  return at%3===2?'bark'+part(w):offers.lines[id]!
}
export function errand(w:Village,id:number) {
  const task=offers.tasks[id]
  const local=w.standing[para(w.x,w.y)]
  if(!task||local<task.requires||w.job||w.extras.trip) return
  return {...task,to:named(w)[id]?.place===task.to?task.back:task.to}
}
