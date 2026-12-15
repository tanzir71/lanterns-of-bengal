import type { Brush, Painter } from './batch'

export const ink = '#332732'
export function shape(c: Brush, fill: string, d: string, edge = '', thickness = 1.5) {
  const path = new Path2D(d)
  c.fillStyle = fill
  c.fill(path)
  if (edge) {
    c.lineWidth = thickness
    c.lineJoin = 'round'
    c.strokeStyle = edge
    c.stroke(path)
  }
}
export function ellipse(c: Brush, x: number, y: number, w: number, h: number, fill: string, edge = '', tilt = 0) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x,y,w,h,tilt,0,Math.PI*2)
  c.fill()
  if (edge) { c.lineWidth = 1.5; c.strokeStyle = edge; c.stroke() }
}
export function line(c: Brush, fill: string, width: number, ...points: number[]) {
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = fill
  c.lineWidth = width
  c.beginPath()
  c.moveTo(points[0]!, points[1]!)
  for (let i=2; i<points.length; i+=2) c.lineTo(points[i]!,points[i+1]!)
  c.stroke()
}
export function block(c: Brush, fill: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = fill
  c.fillRect(x,y,w,h)
}
export function gradient(c: Brush, ...stops: string[]) {
  const g = c.createLinearGradient(0,0,0,128)
  stops.forEach((s,i) => g.addColorStop(i/(stops.length-1),s))
  c.fillStyle = g
  c.fillRect(0,0,128,128)
}
export const effects: Record<string, Painter> = {
  disc: c => ellipse(c,64,64,63,63,'white'),
  ring: c => {
    c.strokeStyle = 'white'; c.lineWidth = 5; c.beginPath(); c.arc(64,64,60,0,7); c.stroke()
  },
  glow: c => {
    const g = c.createRadialGradient(64,64,1,64,64,64)
    for (const [p,a] of [[0,1],[.18,.7],[.5,.21],[1,0]] as const) g.addColorStop(p,'rgba(255,255,255,'+a+')')
    c.fillStyle = g; c.fillRect(0,0,128,128)
  },
  flare: c => shape(c,'white','M64 0 Q68 59 116 64 Q68 69 64 128 Q60 69 12 64 Q60 59 64 0'),
  arrow: c => shape(c, '#ffe195', 'M64 6 116 111 64 86 12 111Z', ink,5),
  lamp: c => {
    shape(c, '#562d1a','M15 48 Q64 12 113 48 L100 102 107 114 99 123H29L21 114 28 102Z',ink,4)
    shape(c,'#ffde83','M28 49 Q14 102 41 103 H88 Q111 101 100 49Z','#b04c19',4)
    shape(c,'#fffcbe','M43 98 Q30 79 54 67 L53 50 Q94 84 79 98Z')
    shape(c,'#4b3c31','M13 47 Q22 31 45 26 L43 15 H84 L83 26 Q107 31 115 47Z',ink,3)
    line(c,ink,4,44,24,51,5,76,5,84,24)
    line(c,'#97562c',5,25,50,90,103)
    line(c,'#97562c',5,100,50,36,103)
    line(c,'#ffbd55',4,26,43,101,43)
  },
  spirit: c => {
    shape(c,'#8ad6df','M8 118 Q30 98 25 61 Q20 6 68 5 Q111 8 105 70 Q102 99 125 107 L91 103 103 121 61 111 37 125 46 104Z')
    shape(c,'#e0f7e7','M18 105 Q39 79 32 47 Q38 7 68 7 Q104 10 99 52 L112 95 80 87 87 104 56 93Z')
    ellipse(c,68,47,24,27,'#233044')
    ellipse(c,55,48,5,3,'#a8fbf6'); ellipse(c,80,48,5,3,'#a8fbf6')
  },
}
