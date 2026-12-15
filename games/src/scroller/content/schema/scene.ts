import { z } from 'zod'
import { terrain, width } from '../routes'

const words=z.object({en:z.string().min(1),bn:z.string().min(1)})
const cost:Record<string,number>={drifter:1,aleya:2,thief:2,bamboo:2,caller:3,guide:0}
export const sceneSchema=z.object({
  id:z.string(),chapter:z.number().int().min(1).max(6),bonus:z.boolean(),name:words,request:words,memory:words,
  item:z.enum(['mango','pots','letter','child','oil','fish']),
  chunks:z.array(z.string().refine(k=>Object.hasOwn(terrain,k))).min(3),
  jars:z.array(z.number().int().nonnegative()),keepsake:z.number().int().nonnegative(),
  threats:z.array(z.object({at:z.number().int(),kind:z.string().refine(k=>Object.hasOwn(cost,k)),safe:z.boolean()})),
}).superRefine((route,ctx)=>{
  const fail=(message:string)=>ctx.addIssue({code:'custom',message})
  if(width>600) fail('Lamp spacing')
  if(route.threats.reduce((n,v)=>n+(v.safe?0:cost[v.kind]??0),0)>6) fail('Dread budget')
  if([route.keepsake,...route.jars,...route.threats.map(s=>s.at)].some(n=>n<0||n>=route.chunks.length)) fail('Outside route')
  for(const tile of route.chunks) {
    const cells=terrain[tile]
    if(!cells||!cells.length) { fail('No ground'); continue }
    let end=0, high=0
    for(const p of cells) {
      const [x=0,w=0,y=0]=p
      if(x<end) continue
      if(x-end>90&&!['moving','ferry'].includes(tile)) fail('Gap')
      if(Math.abs(y-high)>60) fail('Step')
      end=x+w; high=y
    }
    if(end!==width || high!==0 || cells[0]?.[2]!==0) fail('Join')
  }
})
