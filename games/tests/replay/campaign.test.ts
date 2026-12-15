import { expect, test } from 'vitest'
import { routes, terrain, width } from '../../src/scroller/content/routes'
import { choose, fresh, makeWorld, type Progress } from '../../src/scroller/sim/world'
import { traverse } from './walker'

function play(index:number,progress:Progress) {
  const route=routes[index]!
  choose(progress,index)
  const w=makeWorld(route,progress)
  const result=traverse(w)
  expect(result.finished,route.id).toBe(true)
  expect(result.lamps,route.id).toBe(w.lamps.length)
  expect(result.items,route.id).toBe(w.pickups.length)
}
test('new save through the five chapters and the dawn notebook',()=>{
  const p=fresh()
  for(let i=0;i<15;i++) {
    expect(p.unlocked).toBeGreaterThanOrEqual(i)
    play(i,p)
  }
  expect(p.finished).toBe(true)
  expect(new Set(p.memories).size).toBe(15)
},120000)
for(let i=15;i<routes.length;i++) test('optional route '+routes[i]!.id,()=>play(i,fresh()),30000)

test('collidable chunks keep a full-width entry and exit at lamp height',()=>{
  for(const [id,cells] of Object.entries(terrain)) {
    expect(cells.some(c=>c[0]===0&&c[2]===0),id).toBe(true)
    expect(cells.some(c=>c[0]! + c[1]! === width&&c[2]===0),id).toBe(true)
  }
})
