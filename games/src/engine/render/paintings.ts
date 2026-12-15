import type { Painter } from './batch'

export type Sheet={
  meta:{pages:{image:string,w:number,h:number}[]}
  frames:Record<string,{page:number,status:string,frame:{x:number,y:number,w:number,h:number}}>
}
export type Painting=Painter & {aspect?:number}

// Resolve only page filenames declared by the packer. A missing page leaves
// those brushes untouched, including on phones unable to decode WebP.
export async function paintings(maps:Sheet[],urls:Record<string,string>) {
  const samples:Record<string,Painting>={}
  for(const sheet of maps) {
    const entries=Object.entries(sheet.frames).filter(([,item])=>item.status==='approved')
    await Promise.all(sheet.meta.pages.map(async (page,index)=>{
      const url=urls['../assets/'+page.image]
      const targets=entries.filter(([,item])=>item.page===index)
      if(!url||!targets.length) return
      const image=new Image()
      image.src=url
      try { await image.decode() } catch { return }
      for(const [id,item] of targets) {
        const {x,y,w,h}=item.frame
        const draw:Painting=c=>c.drawImage(image,x,y,w,h,0,0,128,128)
        draw.aspect=w/h
        samples[id]=draw
      }
    }))
  }
  return samples
}
