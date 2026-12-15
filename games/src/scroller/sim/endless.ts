import { random } from '../../engine/core/game'
import { endlessPlan as plan, journeys } from '../content/endless'
import { routes, type Route } from '../content/routes'
import prices from '../content/threats.json'
import { names } from '../content/strings/play'

export function endless(seed:number,leg=0):Route {
  const rng={rng:seed}
  const pick=(n:number)=>Math.floor(random(rng)*n)
  const design=journeys[leg%journeys.length]!
  const template=routes[design.route]!,chunks=['lane','bank']
  let left=plan.budget
  const threats:Route['threats']=[]
  const jars:number[]=[]
  const bag:string[]=[]
  for(let i=0;i<plan.sections;i++) {
    const stop=plan.first+i*plan.spacing
    while(chunks.length<stop+plan.spacing-1) {
      if(!bag.length) bag.push(...design.tiles)
      chunks.push(bag.splice(pick(bag.length),1)[0]!)
    }
    const at=stop+pick(2)
    // Keep lighthouse cues reachable even on a boat-heavy leg.
    chunks[at-plan.rest]='lane'
    if(i%2===0) {jars.push(at+2);chunks[at+2]=i===2?'steps':'bank'}
    const kind=i%2===0&&left>=prices[design.spirit]?design.spirit:'drifter'
    if(prices[kind]>left) continue
    chunks[at]=kind==='drifter'?'lane':design.where
    threats.push({at,kind,safe:false})
    left-=prices[kind]
  }
  const keepsake=chunks.length
  chunks.push('lane','lane')
  return {...template,id:'endless',name:names.endless!,chunks,jars,keepsake,threats}
}
