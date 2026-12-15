import { z } from 'zod'
const n=z.number().finite()
export const regionSchema=z.object({
  size:z.tuple([n,n]),chunk:n.positive(),roads:z.array(z.array(z.tuple([n,n])).min(2)),
  water:z.array(z.array(n).length(4)),island:z.array(n).length(4),homesteads:z.array(z.tuple([n,n])),
  landmarks:z.array(z.array(n).length(5)),zones:z.array(z.tuple([z.string(),n,n,n,n])),
  spots:z.array(z.object({id:z.string(),name:z.object({en:z.string().min(1),bn:z.string().min(1)}),x:n,y:n})),
  people:z.array(z.array(z.string()).length(8)),traffic:z.array(n.nonnegative()).length(6),
}).superRefine((r,ctx)=>{
  const ids=new Set(r.spots.map(s=>s.id))
  if(ids.size!==r.spots.length)ctx.addIssue({code:'custom',message:'Duplicate spot'})
  for(const p of r.people) if(p.slice(2).some(id=>!ids.has(id))) ctx.addIssue({code:'custom',message:'Unknown scheduled place'})
})
