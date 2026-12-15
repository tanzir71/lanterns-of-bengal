import { expect, test } from 'vitest'
import { distance, idle } from '../../src/engine/core/game'
import { create, day, type Village } from '../../src/openworld/sim/state'
import { garage, leave, location, settle, sleep, start } from '../../src/openworld/sim/life'
import { PhysicsPort } from '../../src/openworld/sim/physics/port'
import { route, spot } from '../../src/openworld/sim/region'
import { step, storyAction } from '../../src/openworld/sim/village'
import { line } from '../../src/openworld/sim/story/dolil'
import { answerCall, extraStep } from '../../src/openworld/sim/extras'
import rules from '../../src/openworld/content/world/night.json'

// Exercise the route graph and the actual mission transactions. Street handling
// and boat drift belong to the movement replays, not the clock jumps here.
function travel(w:Village,id:string) {
  const end=spot(id)
  const way=route(w,end,w.kind)
  expect(distance(way.at(-1)!,end),id).toBeLessThan(w.kind==='nouka'?8:6)
  for(const waypoint of way) location(w,waypoint)
}
function ferry(w:Village,from:string,to:string) {
  expect(start(w,'ferry',from)).toBe(true)
  travel(w,to)
  expect(settle(w)).toBe(true)
  expect(settle(w)).toBe(false)
}
test('Dolil from a new save through five fares, the crossing, the guide and the clerk',()=>{
  const w=create(73),port=new PhysicsPort()
  travel(w,'ghat')
  expect(garage(w,'nouka',false)).toBe(true)
  for(let i=0;i<5;i++) ferry(w,i%2?'char':'ghat',i%2?'ghat':'char')
  expect(w.stage).toBe(1)
  travel(w,'ghat')
  storyAction(w,'ghat')
  expect(w.stage).toBe(1)
  w.seconds=1200
  storyAction(w,'ghat')
  expect(w.stage).toBe(2)
  travel(w,'char')
  expect(leave(w)).toBe(true)
  travel(w,'hut')
  storyAction(w,'hut')
  expect(w.stage).toBe(3)
  travel(w,'char')
  expect(garage(w,'nouka',false)).toBe(true)
  travel(w,'ghat')
  expect(leave(w)).toBe(true)
  travel(w,'home')
  sleep(w)
  w.seconds+=(1200-w.seconds%1440)
  for(let i=0;i<60*260;i++) {
    const cmd=idle()
    if(distance(w,w.guide)>2) {
      cmd.x=w.guide.x-w.x;cmd.y=w.guide.y-w.y
      const mag=Math.hypot(cmd.x,cmd.y)
      cmd.x/=mag;cmd.y/=mag
    }
    step(w,cmd,port)
    w.events.length=0
    if(w.guide.step===rules.guidePath.length&&distance(w,spot('banyan'))<4) break
  }
  expect(w.stage).toBe(4)
  storyAction(w,'banyan')
  expect(w.stage).toBe(5)
  travel(w,'home')
  sleep(w)
  w.seconds+=240
  travel(w,'clerk')
  storyAction(w,'clerk')
  expect(w.stage).toBe(6)
  expect(line(w.stage)).toBe('recorded')
  expect(day(w)).toBeGreaterThan(1)
},90000)

test('Nishi accepts the third call and Mamdo clears only when still',()=>{
  const w=create()
  w.seconds=1330;w.speed=1
  extraStep(w)
  expect(answerCall(w)).toBe(true)
  expect(w.energy).toBe(2)
  w.extras.warnings=[]
  extraStep(w)
  for(let i=0;i<rules.callTicks*2;i++) extraStep(w)
  expect(answerCall(w)).toBe(true)
  expect(w.energy).toBe(2)
  location(w,{x:360,y:124})
  w.speed=1
  for(let i=0;i<rules.stillTicks*2;i++) extraStep(w)
  expect(w.extras.confusion).toBeGreaterThan(0)
  w.speed=0
  for(let i=0;i<rules.stillTicks;i++) extraStep(w)
  expect(w.extras.confusion).toBe(0)
})
