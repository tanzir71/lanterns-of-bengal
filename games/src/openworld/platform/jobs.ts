import { distance } from '../../engine/core/game'
import { button, el, t, type HUD } from '../../engine/platform/hud'
import { ui } from '../../engine/platform/words'
import { night, economy, gigs, para, type Village, type Vehicle, type Work } from '../sim/state'
import { enter, garage, has, leave, location, nearest, offer, open, parked, settle, sleep, special, spend, standing, start } from '../sim/life'
import { boatKind, spot } from '../sim/region'
import { bark, errand, neighbour } from '../sim/neighbours'
import { localPrice, resolve } from '../sim/community'
import { storyAction } from '../sim/village'
import { line } from '../sim/story/dolil'
import { text } from './map'
import { activities } from './activities'
import { completeStop } from '../sim/extras'
import { illustration } from './story-card'

export const price=(n:number)=>'৳'+n
export function workMenu(h:HUD,get:()=>Village,save:()=>void,chart:()=>void) {
  const more=activities(h,get,save)
  const done=(action:()=>void)=>()=>{ action();save();h.resume() }
  function story() {
    const w=get()
    h.modal(text('dolil')+' · '+Math.min(5,w.stage+1)+'/5',p=>{
      illustration(p,w.stage)
      el('div',p,text(line(w.stage)),'story-card')
      if(!w.stage) el('div',p,text('ferry')+' · '+w.ferries+'/5')
      el('div',p,'+ '+Math.round(w.tip*100)+'%')
      button(p,text('go'),done(()=>{w.waypoint=['ghat','ghat','hut','home','banyan','clerk','home'][w.stage]!}),'primary')
    })
  }
  function payFare(id:string) {
    const w=get(),o=offer(w,'fare',id)
    const settle=o.pay+Math.floor(w.standing[para(w.x,w.y)]/25)*2+2
    h.modal(text('fare'),p=>{
      el('div',p,text(id)+' → '+text(o.to)+' · '+price(o.pay))
      const accept=(n:number)=>done(()=>start(w,'fare',id,n))
      button(p,text('fair')+'  '+price(o.pay),accept(o.pay),'primary')
      const counter=button(p,text('counter')+'  '+price(o.pay+8),()=>{
        counter.remove()
        el('div',p,text('passenger')+' · '+price(settle))
        button(p,text('deal')+'  '+price(settle),accept(settle))
      })
    })
  }
  function status(p:HTMLElement) {
    const w=get()
    if(w.job) {
      const j=w.job
      el('div',p,text(j.payload)+' × '+j.count+' → '+text(j.to)+' · '+price(j.pay)+'\n'+
        text('mood')+' '+Math.round(j.mood)+'%'+(j.spoiled?' · '+text('lost'):''))
      if(j.payload==='paper'&&!j.spoiled) {
        if(j.wrapped) el('div',p,text('sheltered'))
        else button(p,text('protect')+' · '+price(economy.wrap),done(()=>{if(spend(w,economy.wrap)) j.wrapped=true}))
      }
      button(p,text('abandon'),done(()=>{w.job=null;standing(w,-2)}))
    }
    if(w.trouble===1) button(p,text('sorry'),done(()=>resolve(w)))
    if(w.trouble>2) el('div',p,text(w.trouble===3?'arbitration':'impound'))
    if(w.trouble===2) button(p,text(w.cash<w.fine?'partial':'fine')+' · '+price(w.fine),
      done(()=>resolve(w))).disabled=!w.cash
  }
  function notebook() {
    const w=get()
    h.modal(text('standing'),p=>{
      for(const [key,n] of Object.entries(w.standing)) {
        const title=['stranger','known','close','respect'][economy.tiers.filter(v=>n>=v).length-1]!
        el('div',p,text(key)+' · '+text(title)+'  '+n+'/100')
      }
      el('div',p,w.owned.map(text).join(' · '))
      status(p)
      button(p,text('dolil'),story,'primary')
    })
  }
  function interact() {
    const w=get(),at=nearest(w),id=at?.id??'',vehicle=parked(w)
    if(completeStop(w)) {save();return}
    if(w.job&&distance(w,spot(w.job.to))<=(w.job.type==='ferry'?8:4.5)&&settle(w)) {
      save();return
    }
    const npc=neighbour(w)
    h.modal(at?t(at.name):npc?t(npc.name):text(w.kind),p=>{
      if(npc) {
        el('div',p,t(npc.name)+' · '+text(bark(w,npc.id)),'story-card')
        const job=errand(w,npc.id)
        if(job&&!boatKind(w.kind)) button(p,text('personal')+' · '+text(job.payload)+' → '+text(job.to)+' · '+
          price(Math.round(job.pay*(night(w)?economy.premium:1))),done(()=>special(w,npc.place,job.to,job.payload,job.pay)))
      }
      if(night(w)&&!w.job&&!w.extras.trip&&w.kind==='foot'&&['shop','ghat','bus','bazaar'].includes(id))
        button(p,text('nightWalk')+' · '+price(Math.round(economy.escort*economy.premium)),
          done(()=>special(w,id,'home','passenger',economy.escort,true)))
      if(w.kind!=='foot'&&w.extras.trip?.kind!=='conductor') button(p,text('leave')+' · '+text(w.kind),done(()=>leave(w)))
      else if(vehicle) button(p,text('enter')+' · '+text(vehicle.kind),done(()=>enter(w,vehicle.kind,vehicle)))
      if(id==='char'&&w.kind==='foot'&&!w.job&&!w.extras.trip)
        button(p,text('passage'),done(()=>{
          location(w,spot('ghat'))
          if(w.stage===3) w.waypoint='home'
        }))
      if(id==='home') {
        button(p,text('sleep'),done(()=>sleep(w)))
        if(!night(w)) button(p,text('wait'),done(()=>{ w.seconds+=1200-w.seconds%1440 }))
      }
      if(['home','ghat','hut','banyan','clerk'].includes(id)) {
        button(p,text('dolil'),()=>{
          if(id!=='clerk'||open(w,id)) storyAction(w,id)
          else h.toast(text('closed'))
          save();story()
        },'primary')
      }
      if(!open(w,id)) el('div',p,text('closed'))
      if(!w.job&&!w.extras.trip) for(const type of Object.keys(gigs) as Work[]) {
        if(!gigs[type].from.includes(id)||(!open(w,id)&&type!=='load')) continue
        const o=offer(w,type,id)
        const required=type==='fare'?'rickshaw':type==='ferry'?'nouka':type==='load'?'foot':''
        const b=button(p,text(o.dusk?'lastFerry':type)+' → '+text(o.to)+'  '+price(o.pay),type==='fare'?()=>payFare(id):done(()=>start(w,type,id)),'primary')
        if(required&&w.kind!==required&&!(type==='fare'&&['easybike','cng'].includes(w.kind))) {
          b.textContent+=' · '+text(required)
          b.disabled=true
        }
      }
      const transport=(k:Vehicle)=>{
        const owned=has(w,k)
        if(owned||economy.rent[k]) button(p,text(owned?'enter':'rent')+' · '+text(k)+(owned?'':'  '+price(economy.rent[k])),
          done(()=>garage(w,k,false)))
        if(!w.owned.includes(k)) button(p,text('buy')+' · '+text(k)+'  '+price(economy.buy[k]),done(()=>garage(w,k,true)))
      }
      if((id==='ghat'||id==='char')&&w.kind==='foot') transport('nouka')
      if(id==='garage'&&open(w,id)) {
        if(w.kind==='foot') {transport('bicycle');transport('rickshaw')}
        if(w.wear>0) button(p,text('repair')+'  '+price(economy.repair),done(()=>{if(spend(w,economy.repair)) w.wear=0}))
      }
      if(['shop','ghat','bazaar','home'].includes(id)&&open(w,id)) {
        const tea=localPrice(w,economy.tea),oil=localPrice(w,economy.oil)
        if(id==='shop') {
          button(p,text('tea')+'  '+price(tea),done(()=>{if(spend(w,tea))standing(w,6)}))
          if(w.extras.teaDebt) button(p,text('repay')+' · '+price(w.extras.teaDebt),done(()=>{
            if(spend(w,w.extras.teaDebt)) w.extras.teaDebt=0
          }))
          else if(w.standing[para(w.x,w.y)]>=50) button(p,text('debt')+' · '+price(tea),done(()=>{
            w.extras.teaDebt=tea;standing(w,6)
          }))
        }
        if(w.oil<100) button(p,text('oil')+'  '+price(oil),done(()=>{if(spend(w,oil))w.oil=100}))
      }
      more.services(p,id)
      if(!at&&w.kind==='foot') el('div',p,text('intro'))
      status(p)
      button(p,t(ui.map),chart)
    })
  }
  return {story,interact,notebook,status,...more}
}
