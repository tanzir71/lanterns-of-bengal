import { readSetting, saves } from '../../engine/platform/storage'
import { loadProgress } from '../sim/world'

export async function fireflies(host:HTMLElement) {
  const progress=await saves('lob-sc',1,loadProgress).read().catch(()=>undefined)
  if(!progress) return
  const motion=!readSetting('lob-sc',{reduce:matchMedia('(prefers-reduced-motion: reduce)').matches}).reduce
  const swarm=document.createElement('div')
  swarm.setAttribute('aria-hidden','true')
  Object.assign(swarm.style,{position:'absolute',inset:'0',pointerEvents:'none',overflow:'hidden',zIndex:'-1'})
  host.append(swarm)
  for(let i=0;i<progress.collected.length;i++) {
    const light=document.createElement('span'),s=2+i%3
    const x=8+(i*53)%84,y=12+(i*29)%38
    Object.assign(light.style,{position:'absolute',width:s+'px',height:s+'px',left:x+'%',bottom:y+'%',
      background:'#fffcb7',borderRadius:'50%',boxShadow:'0 0 5px 1px #ffcb45,0 0 14px 4px #ffbe395e'})
    swarm.append(light)
    if(motion) light.animate([
      {opacity:.25,transform:'translate(0,0)'},{opacity:1,transform:'translate('+Math.sin(i)*24+'px,-10px)'},
      {opacity:.5,transform:'translate('+Math.cos(i)*28+'px,8px)'},
    ],{iterations:Infinity,direction:'alternate',duration:3400+i%5*530,delay:-i*1253,easing:'ease-in-out'})
  }
}
