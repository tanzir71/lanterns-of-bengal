import {
  Color, Mesh, OrthographicCamera, PlaneGeometry, Scene, WebGLRenderer, WebGLRenderTarget, type Camera,
} from 'three'
import { Batch, Pools, type Atlas } from './batch'
import { compositeMaterial } from './materials/light'

export type Tier = 'phone' | 'laptop'
export class Stage {
  canvas: HTMLCanvasElement
  renderer: WebGLRenderer
  scene = new Scene()
  lamps = new Scene()
  glow = new Scene()
  final = new Scene()
  base = new WebGLRenderTarget(1, 1)
  light = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  composite = new Mesh(new PlaneGeometry(2, 2), compositeMaterial(this.base.texture, this.light.texture))
  ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  ambient = new Color()
  sky = new Color()
  pool = new Pools()
  sprites: Batch
  mask: Batch
  cutouts: Batch
  tier: Tier
  cap: number
  width = 1
  height = 1
  ratio = 1
  observer: ResizeObserver
  autoTier: boolean
  frames: number[] = []
  private box?: ResizeObserverSize
  constructor(canvas: HTMLCanvasElement, page: Atlas, options: { tier?: Tier, cap?: number } = {}) {
    this.canvas = canvas
    this.tier = options.tier ?? (matchMedia('(pointer:coarse)').matches ? 'phone' : 'laptop')
    this.autoTier = !options.tier
    this.cap = options.cap ?? 1080
    this.renderer = new WebGLRenderer({ canvas, alpha: false, antialias: false })
    this.renderer.autoClear = false
    this.renderer.info.autoReset = false
    this.sprites = new Batch(page, 8192)
    this.cutouts = new Batch(page, 2048, true)
    this.mask = new Batch(page, 1024)
    this.scene.add(this.cutouts.mesh, this.sprites.mesh)
    this.lamps.add(this.pool.mesh)
    this.glow.add(this.mask.mesh)
    this.final.add(this.composite)
    this.observer = new ResizeObserver(entries => {
      this.box = entries[0]?.devicePixelContentBoxSize?.[0]
      this.resize()
    })
    try { this.observer.observe(canvas, { box: 'device-pixel-content-box' }) }
    catch { this.observer.observe(canvas) }
    this.resize()
  }
  get aspect() { return this.width / this.height }
  resize() {
    const w = this.box?.inlineSize || this.canvas.clientWidth * devicePixelRatio
    const h = this.box?.blockSize || this.canvas.clientHeight * devicePixelRatio
    const factor = Math.min(1, this.cap / Math.max(1, h), this.renderer.capabilities.maxTextureSize / Math.max(1, w))
    this.width = Math.max(1, Math.round(w * factor))
    this.height = Math.max(1, Math.round(h * factor))
    this.ratio = this.height / Math.max(1, this.canvas.clientHeight)
    this.renderer.setSize(this.width, this.height, false)
    this.base.setSize(this.width, this.height)
    const div = this.tier === 'phone' ? 4 : 2
    this.light.setSize(Math.ceil(this.width / div), Math.ceil(this.height / div))
  }
  pointer(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect()
    return { x: (x - r.left) * this.width / r.width, y: (y - r.top) * this.height / r.height }
  }
  draw(camera: Camera, ambient: number, sky: number, dt: number) {
    if (this.autoTier && dt > 0) {
      this.frames.push(dt)
      if (this.frames.length === 35) {
        this.tier = this.frames.slice(5).reduce((a, b) => a + b, 0) / 30 > .023 ? 'phone' : 'laptop'
        this.autoTier = false
        this.resize()
      }
    }
    const r = this.renderer
    r.info.reset()
    this.sprites.flush()
    this.cutouts.flush()
    this.mask.flush()
    this.pool.flush()
    r.setRenderTarget(this.base)
    r.setClearColor(this.sky.setHex(sky), 1)
    r.clear()
    r.render(this.scene, camera)
    r.setRenderTarget(this.light)
    r.setClearColor(this.ambient.setHex(ambient), 1)
    r.clear()
    r.render(this.lamps, camera)
    r.setRenderTarget(null)
    r.clear()
    r.render(this.final, this.ortho)
    if (this.mask.mesh.visible) r.render(this.glow, camera)
  }
  stats() {
    const { render, memory } = this.renderer.info
    return {
      drawCalls: render.calls, triangles: render.triangles, textures: memory.textures,
      renderer: 'WebGL 2 · ' + this.renderer.getContext().getParameter(this.renderer.getContext().RENDERER),
      width: this.width, height: this.height, dpr: devicePixelRatio, tier: this.tier, cap: this.cap,
    }
  }
  dispose() {
    this.observer.disconnect()
    this.sprites.atlas.map.dispose()
    for(const map of this.sprites.atlas.pages) map.dispose()
    for (const b of [this.sprites, this.cutouts, this.pool, this.mask]) b.dispose()
    this.composite.geometry.dispose()
    this.composite.material.dispose()
    this.base.dispose()
    this.light.dispose()
    this.renderer.dispose()
  }
}
