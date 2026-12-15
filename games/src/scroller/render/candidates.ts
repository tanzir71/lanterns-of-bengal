import { paintings } from '../../engine/render/paintings'
import frames from '../assets/atlas-ch1-2x.json'
import compact from '../assets/atlas-ch1-1x.json'

const pages=import.meta.glob<string>('../assets/atlas-ch1-*.webp',{eager:true,import:'default',query:'?url'})
export function approvedArt(cap=1080) {
  const small=Math.min(cap,innerHeight*devicePixelRatio)<=720
  return paintings([small?compact:frames],pages)
}
export function portrait(host:HTMLElement) {
  const set=innerHeight*devicePixelRatio<=720?compact:frames
  const {frame,page:index,status}=set.frames['anchor-sv-boy']
  const {w,h,image}=set.meta.pages[index]!
  const page=pages['../assets/'+image]
  if(status!=='approved'||!page) return
  const art=document.createElement('div')
  art.setAttribute('aria-hidden','true')
  Object.assign(art.style,{position:'absolute',left:'6%',bottom:'12%',height:'min(25vh,35vw)',zIndex:'-1',
    aspectRatio:frame.w+'/'+frame.h,pointerEvents:'none',backgroundImage:'url("'+page+'")',
    backgroundRepeat:'no-repeat',backgroundSize:100*w/frame.w+'% '+100*h/frame.h+'%',
    backgroundPosition:100*frame.x/(w-frame.w)+'% '+100*frame.y/(h-frame.h)+'%',
    filter:'drop-shadow(0 0 20px #fca64956)'})
  host.append(art)
}
