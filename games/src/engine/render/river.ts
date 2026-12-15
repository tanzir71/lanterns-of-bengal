// A static title illustration, painted into the quad's texture at its display size.
// All coordinates below are relative to a 1,000-unit tall view.
type Brush = CanvasRenderingContext2D

function shape(c: Brush, color: string, path: string) {
  c.fillStyle = color
  c.fill(new Path2D(path))
}

function oval(c: Brush, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fill()
}

function glow(c: Brush, x: number, y: number, r: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color + 'c0')
  light.addColorStop(0.4, color + '40')
  light.addColorStop(1, color + '00')
  c.fillStyle = light
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

export function palm(c: Brush, x: number, y: number, size: number, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(size, Math.abs(size))
  shape(c, ink, 'M-16 10 Q32 -110 38 -240 Q47 -125 9 10Z')
  c.translate(38, -235)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    for (let frond = 0; frond < 5; frond++) {
      c.save()
      c.rotate(frond * .51 - 1.22 + side * .13)
      c.scale(1 - Math.abs(frond - 2) * .11, 1)
      shape(c, ink, 'M-4 0 Q70 -75 152 9 Q82 -44 -4 6')
      for (let i = 0; i < 15; i++) {
        const t = i / 15
        c.save()
        c.translate(144 * t, -128 * t * (1 - t) + 6 * t)
        c.rotate(.7 * t - .4)
        c.scale(1 - .43 * t, 1 - .6 * t)
        shape(c, ink, 'M0 -2 Q26 0 30 54 Q14 18 -8 2')
        c.restore()
      }
      c.restore()
    }
    c.restore()
  }
  c.restore()
}

export function boat(c: Brush, night: boolean) {
  const ink = '#0a1825'
  if (night) {
    // Woven canopy, bamboo hoops and a lamp at the bow.
    shape(c, '#804732', 'M-102 -12 Q-100 -89 -59 -90 L2 -90 Q42 -89 44 -11Z')
    shape(c, '#331f26', 'M-102 -12 Q-93 -78 -63 -79 L5 -79 Q36 -73 44 -11Z')
    for (let x = -94; x < -12; x += 15) {
      c.save()
      c.translate(x, 0)
      shape(c, '#bc6b3b', 'M0 -14 Q5 -82 32 -89 Q7 -74 5 -14Z')
      c.restore()
    }
    shape(c, ink, 'M-26 -12 Q-23 -89 4 -89 Q43 -87 44 -12Z')
    shape(c, '#ec9745', 'M-26 -12 Q-23 -89 4 -89 Q-19 -85 -22 -12Z')
    shape(c, ink, 'M91 -14 L85 -119 L89 -123 L96 -14Z M85 -113 L121 -121 L122 -116 L87 -109Z')
    shape(c, ink, 'M113 -118 h2 v24 h-2Z M105 -93 l9 -9 9 9 -2 23 h-14Z')
    glow(c, 114, -82, 89, '#ff8020')
    glow(c, 114, -82, 32, '#ffb51c')
    shape(c, '#fff4ac', 'M108 -91 h12 l-1 17 h-10Z')
  } else {
    shape(c, ink, 'M-8 -12 L-12 -236 L-6 -239 L-2 -12Z M-8 -233 Q20 -246 43 -231 L-8 -220')
    shape(c, '#ad3931', 'M-16 -213 Q-154 -112 -132 -50 L-18 -35Z')
    shape(c, '#ee6333', 'M-3 -215 Q124 -166 109 -64 L-1 -36Z')
    shape(c, '#ffab51', 'M-3 -215 Q56 -148 43 -48 L-1 -36Z')
    shape(c, '#ffc36a', 'M-17 -209 Q-95 -114 -102 -47 L-17 -36Z')
    shape(c, '#c0402d', 'M-3 -79 Q47 -93 110 -103 L111 -96 Q48 -85 -3 -72Z')
    shape(c, ink, 'M110 -64 L170 -36 L111 -60Z M-133 -51 L-163 -30 L-132 -48Z')
  }
  shape(c, ink, 'M-182 -54 Q-59 4 184 -49 Q153 -7 89 0 H-98 Q-152 -9 -182 -54Z')
  shape(c, '#dd813a', 'M-180 -55 Q-52 -3 185 -51 Q-44 3 -180 -55Z')
  shape(c, '#82462e', 'M-151 -28 Q-62 -1 158 -32 Q-58 6 -151 -28Z')
}

export function framing(w: number) {
  // Keep the bow clear of the right bank on narrow screens.
  const boatScale = Math.min(1.12, w / 680)
  const palmScale = Math.min(1.56, w / 1170)
  const boatX = Math.min(w * .66, w * .97 - 184 * boatScale - 196 * palmScale)
  return { boatX, boatScale, palmScale }
}

function hills(c: Brush, w: number, base: number, tint: string, phase: number) {
  c.beginPath()
  c.moveTo(0, 625)
  for (let x = 0; x <= w + 56; x += 56) {
    const y = base + 23 * Math.sin(x * .012 + phase) + 17 * Math.sin(x * .004 + phase * .7)
    c.lineTo(x, y)
  }
  c.lineTo(w, 625)
  c.fillStyle = tint
  c.fill()
}

export function river(c: Brush, width: number, height: number, time: 'night' | 'dawn') {
  const night = time === 'night'
  const w = width * 1000 / height
  const scale = Math.min(1.15, w / 870)
  const disc = w * .445
  const ink = night ? '#060b15' : '#0a1a23'
  const bank = night ? '#0c1c25' : '#24444a'
  c.scale(height / 1000, height / 1000)
  const sky = c.createLinearGradient(0, 0, 0, 1000)
  const colors = night
    ? ['#080c1b', '#0d1a2a', '#163146', '#345563', '#28546a', '#123040', '#07131d']
    : ['#080c1b', '#162739', '#916665', '#e4a462', '#ac6f50', '#264455', '#07131d']
  const stops = [0, .31, .49, .61, .612, .77, 1]
  colors.forEach((color, i) => sky.addColorStop(stops[i]!, color))
  c.fillStyle = sky
  c.fillRect(0, 0, w, 1000)
  if (night) {
    for (let i = 1; i < w * .15; i++) {
      const x = ((i * .618034) % 1) * w
      const y = (i * i * 2.17) % 507
      if (y > 185 && y < 390 && Math.abs(x - w / 2) < Math.min(460, .44 * w)) continue
      c.fillStyle = i % 13 ? '#b1d1d477' : '#ffedbbcc'
      c.fillRect(x, y, 2, 2)
    }
  }
  const sun = night ? '#dcdcb4' : '#ffdc94'
  const radius = Math.min(night ? 46 : 68, w * .074)
  glow(c, disc, 484, radius * 3.5, night ? '#789597' : '#ffac48')
  oval(c, disc, 484, radius, radius, sun)
  if (night) {
    for (let i = 1; i <= 16; i++) {
      const d = radius * Math.sqrt(i / 22)
      const r = radius * (i % 4 === 0 ? .16 : .075)
      oval(c, disc + d * Math.sin(i * 2.4), 484 + d * Math.cos(i * 2.4), r, r, '#7d866d55')
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = ((i * 167.23) % w)
    const y = 473 + 67 * Math.sin(i * 4.7)
    oval(c, x, y, 18 + i * 4, 1 + i % 4, night ? '#668e961a' : '#ffc99833')
  }
  for (let i = 0; i < 6; i++) {
    c.save()
    c.translate(disc + (114 + i * 37) * scale, 484 + 20 * Math.sin(1.33 * i) - i * 7)
    c.scale(.35 + i * .082, .35 + i * .082)
    shape(c, bank, 'M-19 -9 Q-8 -10 0 -3 Q5 -13 19 -12 Q6 -8 1 3 Q-6 -6 -19 -9')
    c.restore()
  }

  // Distant treelines and banks frame a gap on the river.
  hills(c, w, 554, night ? '#101c30' : '#794e50', 17)
  hills(c, w, 576, night ? '#0b1422' : '#433746', 81)
  for (const [y, tint, size] of [[604, night ? '#142b35' : '#754f4a', .55],
    [613, night ? '#11252e' : '#494751', .8], [621, bank, 1]] as const) {
    for (let i = 0; i < w / 11 + 3; i++) {
      const x = i * 11
      const rise = Math.min(1, Math.abs(x - disc) / (w * .3))
      const h = 7 + size * (11 + 7 * Math.sin(i + y) + 44 * rise ** 2) * (1.1 + .3 * Math.sin(x * .037))
      oval(c, x, y, 22, h, tint)
      if (i % 13 === 1) palm(c, x, y, (.05 + .26 * rise) * size, tint)
    }
    c.fillStyle = tint
    c.fillRect(0, y, w, 625 - y)
  }
  // Tiny clusters of windows on the far shore.
  for (let i = 1; i < w / 130; i++) {
    const x = w * (i * .618034 % 1)
    const y = 608 + 5 * Math.sin(i * 4.7)
    if (Math.abs(x - disc) < w * .12 || x < 270 * scale) continue
    c.save()
    c.translate(x, y)
    shape(c, night ? '#0a1c30' : '#194550', 'M-15 6 v-11 l6 -7 h18 l7 7 v11 Z')
    shape(c, night ? '#42748b' : '#ca7555', 'M-18 -4 l8 -9 h20 l9 9 h-22 l-7 -7 l-6 7Z')
    if (night) glow(c, 0, 1, 20, '#ff9d41')
    shape(c, night ? '#ffda87' : '#ffb867', 'M-11 -2 h3 v5 h-3Z M-1 -2 h3 v5 h-3Z M7 -2 h3 v5 h-3Z')
    c.restore()
  }
  for (const x of [.13, .75]) {
    for (let i = 0; i < 5; i++) {
      oval(c, w * x + 47 * i, 570 + 9 * Math.cos(i), 72, 14, '#668e961c')
    }
  }
  // Broken reflections widen as the water approaches the viewer.
  for (let i = 1; i <= w * .75; i++) {
    const t = (i * .618034) % 1
    const x = (i * 113.71) % w
    const y = 626 + 374 * t * t
    c.fillStyle = i % 2 ? '#65b2c542' : '#061e3966'
    c.fillRect(x, y, 7 + 64 * t, 1 + 2 * t)
  }
  const reflection = (x: number, y: number, spread: number, tint: string) => {
    for (let i = 0; i < 90; i++) {
      const t = i / 90
      c.globalAlpha = .85 * (1 - t)
      oval(c, x + Math.sin(i * 7.9) * spread * (.35 + t), y + 250 * t * t,
        spread * (.52 + .4 * Math.cos(i * 4)), .75 + t * 2, tint)
    }
    c.globalAlpha = 1
  }
  reflection(disc, 626, radius * .9, sun)

  c.save()
  c.translate(0, 687)
  c.scale(scale, scale)
  shape(c, ink, 'M0 -103 Q124 -98 265 -46 L360 -27 L241 -20 L280 -13 L0 19Z')
  palm(c, 52, -45, .95, ink)
  palm(c, 146, -48, -.67, ink)
  shape(c, ink, 'M144 -57 L144 -105 L133 -103 L171 -142 L234 -142 L273 -106 L258 -106 L258 -41Z')
  shape(c, night ? '#28506a' : '#c96241', 'M133 -103 L171 -142 L234 -142 L273 -106 L201 -105 L171 -135Z')
  for (const x of [162, 203, 232]) {
    if (night) glow(c, x, -80, 29, '#f67727')
    shape(c, '#ffca61', `M${x} -90 h6 v15 h-6Z m8 0 h6 v15 h-6Z`)
  }
  c.restore()
  if (night) reflection(211 * scale, 687, 22 * scale, '#f5a63e')
  const { boatX: bx, boatScale: bs, palmScale } = framing(w)
  const by = 759
  if (!night) {
    for (let i = 0; i < 31; i++) {
      const spread = (32 - i) * 3 * bs
      oval(c, bx + spread * Math.sin(4.3 * i), by + 11 + i * 3.7 * bs, spread * .58, 1.7,
        i % 3 ? '#f27e3d6b' : '#ffd89169')
    }
  }
  oval(c, bx, by, 160 * bs, 8 * bs, '#04102788')
  c.save()
  c.translate(bx, by)
  c.scale(bs, bs)
  boat(c, night)
  c.restore()
  if (night) reflection(bx + 114 * bs, by, 26 * bs, '#ffb439')

  // River reeds and points of light on the near bank.
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side === 1 ? 0 : w, 1000)
    c.scale(side * scale, scale)
    if (side === -1) palm(c, 4, -204, palmScale / scale, ink)
    shape(c, ink, 'M0 -254 Q64 -129 282 -88 L477 8 H0Z')
    for (let i = 0; i < 136; i++) {
      const x = i * 3
      c.save()
      c.translate(x, -135 * (1 - x / 410))
      c.rotate(.72 * Math.sin(i * 1.93 + side))
      c.scale(1, (.8 + .48 * Math.cos(i * 5)) * (1.12 - x / 435))
      shape(c, i % 6 ? ink : bank, 'M-6 45 Q-3 -110 28 -147 Q6 -90 5 39Z')
      c.restore()
    }
    if (night) {
      for (let i = 0; i < 14; i++) {
        const x = 35 + i * 24
        const y = -244 + 94 * Math.cos(i * 2.38 + side) + .28 * x
        glow(c, x, y, 9 + i % 5, '#ffc34c')
        oval(c, x, y, 1 + i % 3, 1 + i % 3, '#fff9a8')
      }
    }
    c.restore()
  }
}
