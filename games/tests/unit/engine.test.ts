import { expect, test, vi } from 'vitest'
import fc from 'fast-check'
import { accumulator, idle, hash, random } from '../../src/engine/core/game'
import { makeWorld, loadProgress } from '../../src/scroller/sim/world'
import { tick } from '../../src/scroller/sim/walk'
import { yard } from '../../src/scroller/content/routes'
import { create, migrate } from '../../src/openworld/sim/state'
import { step } from '../../src/openworld/sim/village'
import { PhysicsPort } from '../../src/openworld/sim/physics/port'

test('fixed steps at different display rates',()=>{
  for(const hz of [60,120] as const) for(const fps of [30,60,120]) {
    const clock=accumulator(hz)
    let count=0
    for(let i=0;i<fps;i++) clock.advance(1/fps,()=>count++)
    expect(count).toBe(hz)
  }
})
test('seeded streams survive JSON',()=>{
  fc.assert(fc.property(fc.integer(),seed=>{
    const a={rng:seed}
    random(a)
    const b=JSON.parse(JSON.stringify(a))
    return random(a)===random(b)
  }))
})
function replay() {
  const w=makeWorld(yard),v=create(),port=new PhysicsPort()
  for(let i=0;i<600;i++) {
    const cmd={...idle(),x:i<400?1:-1,jump:i%120<40}
    tick(w,cmd);step(v,cmd,port)
  }
  return [hash(w),hash(v)]
}
test('600-tick replay repeats three times',()=>{
  const a=replay()
  expect(replay()).toEqual(a);expect(replay()).toEqual(a)
})
test('sim purity tripwire',()=>{
  function stop(): never {throw Error('impure simulation')}
  const real=vi.spyOn(Math,'random').mockImplementation(stop)
  try {
    vi.stubGlobal('Date',stop)
    vi.stubGlobal('performance',{now:stop})
    replay()
  } finally {vi.unstubAllGlobals();real.mockRestore()}
})
test('progress and village save round trips',()=>{
  const walk=makeWorld(yard).progress,ow=create()
  expect(loadProgress(JSON.parse(JSON.stringify(walk)))).toEqual(walk)
  expect(hash(migrate(JSON.parse(JSON.stringify(ow)),2))).toBe(hash(ow))
})
