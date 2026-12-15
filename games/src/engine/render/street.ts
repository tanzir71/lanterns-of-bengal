import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three'
import { block, ellipse, ink, line, shape } from './brush'
import type { Brush, Painter } from './batch'
export const transport: Record<string, Painter> = {
  'ped-player': c => {
    ellipse(c,47,87,9,19,ink); ellipse(c,81,79,9,19,ink)
    ellipse(c,64,67,43,22,'#f4ebc4',ink)
    ellipse(c,30,50,9,18,'#b9673c',ink,-.5); ellipse(c,98,50,9,18,'#b9673c',ink,.5)
    ellipse(c,64,44,24,24,'#af5f37',ink)
    ellipse(c,64,53,24,21,'#251f2a')
    shape(c, '#493b3e','M41 58 Q38 18 82 38 Q50 34 41 58')
    line(c,'#d65135',7,21,63,29,74,75,88)
  },
  'veh-bicycle': c => cycle(c, false),
  'veh-rickshaw': c => cycle(c,true),
  'veh-nouka': c => {
    shape(c,'#5a3326','M64 2 Q170 60 64 126 Q-42 60 64 2Z',ink,4)
    shape(c,'#bc7747','M64 9 Q151 60 64 119 Q-23 60 64 9Z')
    for (let i=0;i<7;i++) {
      const half = 39 - (i-3)**2 * 1.6
      block(c,i%2 ? '#663b30':'#824830',64-half,26+i*11,half*2,9)
    }
    line(c,'#e7b87b',5,29,46,99,46); line(c,'#e7b87b',5,30,81,98,81)
    line(c,'#f5c782',4,14,33,103,87)
  },
}
function cycle(c: Brush, hood: boolean) {
  line(c,ink,10,64,7,64,37)
  line(c,'#86cfc1',4,64,20,64,96)
  line(c,ink,5,29,38,35,31,93,31,99,38)
  line(c,'#f2ce7e',2,34,32,94,32)
  ellipse(c,86,32,6,4,'#ffe784',ink)
  ellipse(c,64,61,16,9,ink)
  if (!hood) { line(c,ink,10,64,86,64,119); line(c,ink,5,40,75,88,75); return }
  for (const x of [12,116]) line(c,ink,10,x,81,x,110)
  block(c,'#19685d',16,66,96,42)
  block(c,'#fdb236',20,74,88,18)
  shape(c,'#d83d30','M14 88 Q64 72 114 88 L112 115 Q64 128 16 115Z',ink,3)
  line(c,'#ffbf4d',4,20,92,64,87,108,92)
  for (let x=28;x<=100;x+=18) {
    ellipse(c,x,104,8,7,'#148975','#ffd154')
    ellipse(c,x,104,4,4,'#f8efbb')
  }
}
export function buildings(blocks: { x:number,y:number,w:number,d:number,h:number,color:number }[]) {
  const mesh = new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial({ vertexColors: true }),blocks.length)
  const position = mesh.geometry.attributes.position!
  const normal = mesh.geometry.attributes.normal!
  const colors = position.clone()
  for (let i=0;i<position.count;i++) {
    const k = normal.getY(i) > .5 ? 1 : normal.getX(i) > .5 ? .6 : .39
    colors.setXYZ(i,k,k,k)
  }
  mesh.geometry.setAttribute('color',colors)
  blocks.forEach((b,i) => {
    mesh.setMatrixAt(i,new Matrix4().makeScale(b.w,b.h,b.d).setPosition(b.x,b.h/2,-b.y))
    mesh.setColorAt(i,new Color(b.color))
  })
  return mesh
}
export class StreetCamera {
  perspective = new PerspectiveCamera(35,1,.1,250)
  ortho = new OrthographicCamera(-12,12,12,-12,.1,250)
  target = new Vector3()
  tilt = 0
  height = 26
  fov = 35
  iso = false
  view(x: number,y: number,aspect: number) {
    const slope = Math.tan(this.tilt * Math.PI/180)
    const camera = this.iso ? this.ortho : this.perspective
    const half = Math.tan(this.fov*Math.PI/360)*this.height
    Object.assign(this.ortho,{left:-half*aspect,right:half*aspect,top:half,bottom:-half})
    Object.assign(this.perspective,{aspect, fov:this.fov})
    camera.up.set(0,0,-1)
    camera.position.set(x+(this.iso ? this.height*slope : 0),this.height,-y+this.height*slope)
    camera.lookAt(this.target.set(x,0,-y))
    camera.updateProjectionMatrix()
    return camera
  }
}
