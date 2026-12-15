import type { Painter } from '../../engine/render/batch'
import page from '../assets/atlas-ch1-2x-0.webp'
import frames from '../assets/atlas-ch1-2x.json'

// Only the painted rows approved by the owner are eligible for the story.
// Frame bounds are always read from the packer's map.
export async function approvedArt() {
  const image=new Image()
  image.src=page
  await image.decode()
  const samples:Record<string,Painter>={}
  for(const [id,data] of Object.entries(frames.frames)) {
    if(data.page!==0||data.status!=='approved') continue
    const {x,y,w,h}=data.frame
    samples[id]=c=>c.drawImage(image,x,y,w,h,0,0,128,128)
  }
  return samples
}
export function portrait(host:HTMLElement) {
  const {frame}=frames.frames['anchor-sv-boy']
  const {w,h}=frames.meta.pages[0]!
  const art=document.createElement('div')
  art.setAttribute('aria-hidden','true')
  Object.assign(art.style,{position:'absolute',left:'6%',bottom:'12%',height:'min(25vh,35vw)',zIndex:'-1',
    aspectRatio:frame.w+'/'+frame.h,pointerEvents:'none',backgroundImage:'url("'+page+'")',
    backgroundRepeat:'no-repeat',backgroundSize:100*w/frame.w+'% '+100*h/frame.h+'%',
    backgroundPosition:100*frame.x/(w-frame.w)+'% '+100*frame.y/(h-frame.h)+'%',
    filter:'drop-shadow(0 0 20px #fca64956)'})
  host.append(art)
}
