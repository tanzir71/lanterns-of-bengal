import {
  CanvasTexture, NearestFilter, Mesh, MeshBasicMaterial, OrthographicCamera,
  PlaneGeometry, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three'

export type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void

// The title screen is one unlit, full-view quad. Repaint only on resize.
export function drawQuad(canvas: HTMLCanvasElement, paint: Paint) {
  const context = canvas.getContext('webgl2', { alpha: false, depth: false })
  if (!context) return false
  const renderer = new WebGLRenderer({ canvas, context })
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1
  const scene = new Scene()
  const surface = document.createElement('canvas')
  const ctx = surface.getContext('2d')!
  const material = new MeshBasicMaterial()
  scene.add(new Mesh(new PlaneGeometry(2, 2), material))

  function draw() {
    const ratio = Math.min(devicePixelRatio, 1080 / canvas.clientHeight,
      renderer.capabilities.maxTextureSize / canvas.clientWidth)
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio))
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio))
    renderer.setSize(width, height, false)
    // Keep the WebGL canvas at device resolution. Only the scenery uses
    // chunky texels, so the browser still shapes small Bangla labels cleanly.
    const pixel = Math.max(1, Math.round(Math.min(width, height) / 245))
    surface.width = Math.round(width / pixel)
    surface.height = Math.round(height / pixel)
    paint(ctx, surface.width, surface.height)
    material.map?.dispose()
    const texture = new CanvasTexture(surface)
    texture.colorSpace = SRGBColorSpace
    texture.generateMipmaps = false
    texture.magFilter = texture.minFilter = NearestFilter
    material.map = texture
    renderer.render(scene, camera)
    canvas.dataset.ready = '1'
  }

  canvas.addEventListener('webglcontextrestored', draw)
  new ResizeObserver(draw).observe(canvas)
  return true
}
