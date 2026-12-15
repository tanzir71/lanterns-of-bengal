import { expect, test } from 'vitest'
import { sceneSchema } from '../../src/scroller/content/schema/scene'
import { regionSchema } from '../../src/openworld/content/schema/region'
import { routes } from '../../src/scroller/content/routes'
import { region,bake } from '../../src/openworld/sim/region'
import { fresh, makeWorld, wake } from '../../src/scroller/sim/world'
import { struck } from '../../src/scroller/sim/walk'
import { create } from '../../src/openworld/sim/state'
import { offer, settle, start, location } from '../../src/openworld/sim/life'
import { hash } from '../../src/engine/core/game'

for(const r of routes) test('scene lint '+r.id,()=>sceneSchema.parse(r))
test('bake has deterministic features',()=>{
  regionSchema.parse(region)
  expect(hash(bake().blocks)).toBe(hash(bake().blocks))
})
test('oil loss, checkpoint and calm floor',()=>{
  const w=makeWorld(routes[0]!,fresh())
  w.x=286
  struck(w,1)
  expect(w.oil).toBe(75)
  struck(w,-1)
  expect(w.oil).toBe(75)
  wake(w,true)
  expect(w.oil).toBe(75)
  wake(w,false)
  expect(w.oil).toBe(50)
  w.progress.mode='calm';w.x=286;w.oil=25;w.invuln=0
  struck(w,1)
  expect(w.oil).toBe(25)
})
for(const [type,from,vehicle] of [['load','ghat','foot'],['ferry','ghat','nouka'],['fare','garage','rickshaw'],['delivery','pots','bicycle']] as const) {
  test(type+' pays on arrival only',()=>{
    const w=create()
    w.kind=vehicle
    const initial=w.cash
    const quote=offer(w,type,from)
    location(w,region.spots.find(s=>s.id===from)!)
    expect(start(w,type,from)).toBe(true)
    expect(w.cash).toBe(initial)
    location(w,region.spots.find(s=>s.id===quote.to)!)
    expect(settle(w)).toBe(true)
    expect(w.cash).toBeGreaterThanOrEqual(initial+quote.pay)
    expect(settle(w)).toBe(false)
  })
}
