import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Texture } from 'three'
import type { Painter } from './batch'

type File={image:string,w:number,h:number}
export type Sheet={
  meta:{pages:(File&{mips?:File[]})[]}
  frames:Record<string,{page:number,status:string,frame:{x:number,y:number,w:number,h:number}}>
}
export type Painting=Painter & {aspect?:number}

// Keep the artist's texel density and per-frame bleed. The browser does the
// premultiply and vertical flip once, before the WebGL upload.
async function readPage(files:File[],urls:Record<string,string>) {
  const levels:ImageBitmap[]=[]
  for(const file of files) {
    const url=urls['../assets/'+file.image]
    if(!url) break
    try {
      const result=await fetch(url)
      if(!result.ok) break
      const bitmap=await createImageBitmap(await result.blob(),{
        premultiplyAlpha:'premultiply',imageOrientation:'flipY',colorSpaceConversion:'none',
      })
      if(bitmap.width!==file.w||bitmap.height!==file.h) {bitmap.close();break}
      levels.push(bitmap)
    } catch {break}
  }
  const image=levels[0]
  if(!image) return
  const map=new Texture(image)
  map.colorSpace=NoColorSpace
  map.flipY=false
  map.generateMipmaps=false
  map.magFilter=LinearFilter
  map.minFilter=levels.length>1?LinearMipmapLinearFilter:LinearFilter
  // r187 forwards regular texture levels to WebGL as TexImageSource. Its
  // declaration lists canvas levels but omits the ImageBitmap overload.
  if(levels.length>1) map.mipmaps=levels as unknown as Texture['mipmaps']
  map.addEventListener('dispose',()=>{ for(const bitmap of levels) bitmap.close() })
  map.needsUpdate=true
  return {image,map}
}

export async function paintings(maps:Sheet[],urls:Record<string,string>) {
  const samples:Record<string,Painting>={}
  for(const sheet of maps) {
    const entries=Object.entries(sheet.frames).filter(([,item])=>item.status==='approved')
    await Promise.all(sheet.meta.pages.map(async (page,index)=>{
      const url=urls['../assets/'+page.image]
      const targets=entries.filter(([,item])=>item.page===index)
      if(!url||!targets.length) return
      const native=await readPage([page,...page.mips??[]],urls)
      const image=native?.image??new Image()
      if(image instanceof HTMLImageElement) {
        image.src=url
        try {await image.decode()} catch {return}
      }
      for(const [id,item] of targets) {
        const {x,y,w,h}=item.frame
        const bottom=page.h-y-h
        // Notebook illustrations and the carrier's joint masks use Canvas2D.
        const draw:Painting=c=>{
          c.save()
          if(native) {c.translate(0,128);c.scale(1,-1)}
          c.drawImage(image,x,native?bottom:y,w,h,0,0,128,128)
          c.restore()
        }
        if(native) draw.sheet={map:native.map,rect:[x/page.w,bottom/page.h,w/page.w,h/page.h]}
        draw.aspect=w/h
        samples[id]=draw
      }
    }))
  }
  return samples
}
