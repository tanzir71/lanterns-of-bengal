import {
  CanvasTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, LinearFilter, NoColorSpace, PlaneGeometry, type ShaderMaterial, type Texture,
} from 'three'
import { sprites } from './materials/sprite'
import { poolMaterial } from './materials/light'

type Frame = [number, number, number, number]
export type Brush = CanvasRenderingContext2D
export type Painter = ((ctx: Brush) => void) & {sheet?:{map:Texture,rect:Frame},aspect?:number}
export type Atlas = { map:Texture,pages:Texture[],frames:Map<string,Frame>,pageOf:Map<string,number>,aspects:Map<string,number> }

// All temporary art is painted once. A two-pixel gutter keeps adjacent cells independent.
export function atlas(painters: Record<string, Painter>, size = 256): Atlas {
  const entries:[string,Painter][]=[]
  const frames=new Map<string,Frame>(),pageOf=new Map<string,number>(),aspects=new Map<string,number>()
  const pages:Texture[]=[]
  for(const [id,paint] of Object.entries(painters)) {
    if(paint.aspect) aspects.set(id,paint.aspect)
    if(!paint.sheet) {entries.push([id,paint]);continue}
    const {map,rect}=paint.sheet
    let i=pages.indexOf(map)
    if(i<0) {i=pages.length;pages.push(map)}
    frames.set(id,rect)
    pageOf.set(id,i+1)
  }
  const n = Math.ceil(Math.sqrt(entries.length + 1))
  size=Math.min(size,Math.floor(2048/n))
  const page = document.createElement('canvas')
  page.width = page.height = n * size
  const ctx = page.getContext('2d')!
  entries.unshift(['white', c => { c.fillStyle = 'white'; c.fillRect(0, 0, 128, 128) }])
  entries.forEach(([id, paint], index) => {
    const x = (index % n) * size + 2
    const y = Math.floor(index / n) * size + 2
    ctx.save()
    ctx.translate(x, y)
    ctx.scale((size - 4) / 128, (size - 4) / 128)
    ctx.beginPath()
    ctx.rect(0, 0, 128, 128)
    ctx.clip()
    paint(ctx)
    ctx.restore()
    frames.set(id, [x / page.width, 1 - (y + size - 4) / page.height, (size - 4) / page.width, (size - 4) / page.height])
  })
  const map = new CanvasTexture(page)
  map.premultiplyAlpha = true
  map.colorSpace = NoColorSpace
  map.generateMipmaps = false
  map.minFilter = map.magFilter = LinearFilter
  return {map,frames,pages,pageOf,aspects}
}

export class Instances {
  geometry = new InstancedBufferGeometry()
  mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>
  capacity: number
  count = 0
  attributes: InstancedBufferAttribute[] = []
  pose: InstancedBufferAttribute
  colour: InstancedBufferAttribute
  constructor(material: ShaderMaterial, capacity: number) {
    this.capacity = capacity
    const plane = new PlaneGeometry(1, 1)
    this.geometry.setIndex(plane.index)
    this.geometry.setAttribute('position', plane.attributes.position!)
    this.geometry.setAttribute('uv', plane.attributes.uv!)
    this.pose = this.attribute('pose', 4)
    this.colour = this.attribute('colour', 4)
    this.mesh = new Mesh(this.geometry, material)
    this.mesh.frustumCulled = false
  }
  attribute(name: string, size: number) {
    const a = new InstancedBufferAttribute(new Float32Array(this.capacity * size), size).setUsage(DynamicDrawUsage)
    this.geometry.setAttribute(name, a)
    this.attributes.push(a)
    return a
  }
  tint(i: number, hex: number, alpha: number) {
    this.colour.setXYZW(i, (hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255, alpha)
  }
  flush() {
    this.geometry.instanceCount = this.count
    this.mesh.visible = this.count > 0
    for (const a of this.attributes) {
      a.clearUpdateRanges()
      if (!this.count) continue
      a.addUpdateRange(0, this.count * a.itemSize)
      a.needsUpdate = true
    }
    this.count = 0
  }
  dispose() { this.geometry.dispose(); this.mesh.material.dispose() }
}

// 0 = upright side view, 1 = ground, 2 = elevated flat, 3 = camera aligned, 4 = vertical YZ facade.
export type Mode = 0 | 1 | 2 | 3 | 4
export class Batch extends Instances {
  atlas: Atlas
  extent = this.attribute('extent', 4)
  rect = this.attribute('rect', 4)
  kind = this.attribute('kind', 1)
  period = this.attribute('period', 1)
  sheet = this.attribute('sheet', 1)
  flow = this.attribute('flow', 2)
  constructor(page: Atlas, capacity = 4096, cutout = false) {
    super(sprites(page.map, cutout, page.pages), capacity)
    this.atlas = page
  }
  put(id: string, x: number, y: number, z: number, width: number, height: number, mode: Mode = 0,
      angle = 0, tint = 0xffffff, alpha = 1, anchorX = .5, anchorY = .5, period = 0) {
    const f = this.atlas.frames.get(id)
    if (!f) throw Error('Unknown sprite ' + id)
    if (this.count >= this.capacity) throw Error('Sprite capacity exceeded')
    const i = this.count++
    this.pose.setXYZW(i, x, y, z, angle)
    this.extent.setXYZW(i, width, height, anchorX, anchorY)
    this.rect.setXYZW(i, f[0], f[1], f[2], f[3])
    this.kind.setX(i, mode)
    this.period.setX(i, period)
    this.sheet.setX(i,this.atlas.pageOf.get(id)??0)
    this.flow.setXY(i,0,0)
    this.tint(i, tint, alpha)
  }

  // Adjacent strips share the same displaced edge. Their UVs always stay
  // inside the original frame, including at the furthest tip of a loose hem.
  drape(id:string,x:number,y:number,z:number,w:number,h:number,tint:number,opacity:number,
      bend:(v:number)=>number,fade=0) {
    const slices=24
    const frame=this.atlas.frames.get(id)!
    let bottom=bend(0)
    for(let i=0;i<slices;i++) {
      const v=i/slices,top=bend((i+1)/slices), index=this.count
      this.put(id,x+bottom,y+(v-.5)*h,z,w,h/slices,0,0,tint,opacity,.5,0)
      this.rect.setXYZW(index,frame[0],frame[1]+frame[3]*v,frame[2],frame[3]/slices)
      this.flow.setXY(index,top-bottom,fade)
      bottom=top
    }
  }
}

export class Pools extends Instances {
  shape = this.attribute('shape', 4)
  constructor() { super(poolMaterial(), 512) }
  add(x: number, y: number, z: number, radius: number, hue = 0xffca74, power = 1, flat = false, angle = 0, cone = 0) {
    if (this.count >= this.capacity) throw Error('Light capacity exceeded')
    const i = this.count++
    this.pose.setXYZW(i, x, y, z, radius)
    this.tint(i, hue, power)
    this.shape.setXYZW(i, angle, cone, Number(flat), 0)
  }
}
