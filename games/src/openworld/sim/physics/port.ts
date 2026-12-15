import { World, Circle, Box, Vec2, type Body } from 'planck'
import { chunkId, map, ring } from '../region'
import type { Point } from '../../../engine/core/game'
import cfg from '../../content/world/traffic.json'
import type { RoadUser } from '../state'

export class PhysicsPort {
  world=new World({gravity:new Vec2(0,0),allowSleep:false})
  staticBodies=new Map<string,Body[]>()
  cars=new Map<number,Body>()
  actor:Body
  centre=''
  radius=0
  constructor() {
    this.actor=this.world.createDynamicBody({fixedRotation:true,bullet:true})
  }
  sync(p:Point,radius:number) {
    if(radius!==this.radius) {
      this.radius=radius
      const f=this.actor.getFixtureList()
      if(f) this.actor.destroyFixture(f)
      this.actor.createFixture(new Circle(radius),{density:1,friction:.05,restitution:.05})
    }
    const key=chunkId(p.x,p.y)
    if(this.centre===key) return
    this.centre=key
    const visible=ring(p.x,p.y)
    for(const [id,list] of this.staticBodies) if(!visible.has(id)) {
      list.forEach(b=>this.world.destroyBody(b)); this.staticBodies.delete(id)
    }
    for(const id of visible) if(!this.staticBodies.has(id)) {
      const list=(map.chunks.get(id)??[]).map(b=>{
        const body=this.world.createBody({position:new Vec2(b.x,b.y)})
        body.createFixture(new Box(b.w/2,b.d/2))
        return body
      })
      this.staticBodies.set(id,list)
    }
  }
  move(p:Point,v:Point,radius:number,traffic:RoadUser[]) {
    this.sync(p,radius)
    const near=new Set<number>()
    for(const car of traffic) {
      if(Math.abs(p.y-car.y)>cfg.near||Math.abs(p.x-car.x)>cfg.near) continue
      near.add(car.id)
      if(!this.cars.has(car.id)) {
        const b=this.world.createKinematicBody()
        const dimensions=cfg.motion[car.kind as keyof typeof cfg.motion]??cfg.motion.bicycle
        b.createFixture(new Box(dimensions[1]!*.46,dimensions[2]!*.46))
        this.cars.set(car.id,b)
      }
      this.cars.get(car.id)!.setTransform(new Vec2(car.x,car.y),Math.PI/2-car.dir)
    }
    for(const [id,body] of this.cars) if(!near.has(id)) { this.world.destroyBody(body);this.cars.delete(id) }
    this.actor.setPosition(p)
    this.actor.setLinearVelocity(v)
    this.world.step(1/60,6,3)
    const next=this.actor.getPosition()
    return {x:next.x,y:next.y,bump:Math.hypot(next.x-p.x-v.x/60,next.y-p.y-v.y/60)>.012}
  }
}
