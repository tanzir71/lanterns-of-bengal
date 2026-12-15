import { button, el, options, t, toggle, type HUD } from '../../engine/platform/hud'
import { ui } from '../../engine/platform/words'
import cfg from '../content/islands.json'
import transit from '../content/world/transit.json'
import { busRoute, chargeTime, departure, recharge } from '../sim/transit'
import { stations } from '../content/radio'
import { ban, cast, contract, festival, marketDay, monsoon, quote, rush, season, trade, transfer, weather, type Goods } from '../sim/extras'
import { enter, garage, has, location, special, spend, tide } from '../sim/life'
import { boatKind, spot } from '../sim/region'
import { day, economy, night, type Vehicle, type Village } from '../sim/state'
import { text } from './map'
import { fair } from './fair'
import { limits, resolve } from '../sim/community'

const money=(n:number)=>'৳'+n
export function activities(h:HUD,get:()=>Village,save:()=>void) {
  const finish=(act:()=>void)=>()=>{act();save();h.resume()}
  function market(place:string) {
    const w=get(),e=w.extras
    h.modal(text('trade'),p=>{
      el('div',p,money(w.cash)+' · '+text(marketDay(w)?'news':'regular'))
      for(const good of Object.keys(e.goods) as Goods[]) {
        const row=el('div',p,'','row')
        el('span',row,text(good)+' × '+e.goods[good])
        for(const selling of [false,true]) {
          const n=quote(w,good,place,selling)
          if(!selling&&good==='catch') continue
          const b=button(row,text(selling?'sell':'buy')+' '+money(n),()=>{trade(w,good,place,selling);save();market(place)})
          b.disabled=selling?!e.goods[good]:w.cash<n||Object.values(e.goods).reduce((a,b)=>a+b,0)>=12
        }
      }
    })
  }
  function charging(p:HTMLElement) {
    const w=get()
    if(w.kind!=='easybike') return
    const minutes=chargeTime(w),local=minutes===transit.chargeMinutes
    button(p,text(local?'charge':'roadCharge')+' · '+Math.ceil(w.extras.charge)+'% · '+
      minutes+' '+text('minutes'),finish(()=>recharge(w))).disabled=w.speed>.5||w.extras.charge>=100
  }
  function phone() {
    const w=get(),e=w.extras
    h.modal(text('phone'),p=>{
      el('div',p,text(cfg.seasons[season(w)]!)+' · '+text(cfg.weather[weather(w)]!)+' · '+money(w.cash))
      if(e.radio) el('div',p,text('broadcast')+' · '+text(marketDay(w)?'news':'regular'),'story-card')
      button(p,text('wallet')+' · '+money(e.wallet),wallet,'primary')
      button(p,text('civic'),civic)
      charging(p)
      if(e.trip) {
        el('div',p,text(e.trip.kind)+' · '+e.trip.route.map(text).join(' → '))
        button(p,text('abandon'),finish(()=>{e.trip=null}))
      }
      if(!w.job&&!e.trip) {
        if(rush(w)) button(p,text('rush')+' · '+money(83),finish(()=>{
          contract(w,'rush',[w.x>345?'shop':'garage'],83)
        }))
        if(w.kind==='motorbike'||w.kind==='cng'||w.kind==='bicycle') {
          const to=w.x<1030?'factory':w.x<1600?'office':'station'
          button(p,text('courier')+' → '+text(to)+' · '+money(115),finish(()=>contract(w,'courier',[to],115)))
        }
      }
      el('div',p,text('goods')+' · '+Object.entries(e.goods).map(([k,n])=>text(k)+' × '+n).join('  '))
      el('div',p,'✧ '+e.tokens.length+' / '+cfg.tokens.length)
      toggle(p,text('radio'),e.radio,v=>{e.radio=v;save();phone()})
      if(e.radio) options(p,text('radioStation'),stations.map(text),e.station,i=>{e.station=i;save()})
    })
  }
  function wallet() {
    const w=get(),e=w.extras
    h.modal(text('wallet'),p=>{
      el('div',p,money(w.cash)+'  ·  '+text('wallet')+' '+money(e.wallet)+'\n'+text('sent')+' '+money(e.sent))
      el('div',p,text('cashFee')+' · '+economy.cashOutFee*100+'%')
      for(const k of ['deposit','withdraw','send'] as const) {
        const row=el('div',p,'','row')
        el('span',row,text(k))
        for(const n of [10,50,100]) button(row,money(n),()=>{transfer(w,k,n);save();wallet()}).disabled=(k==='deposit'?w.cash:e.wallet)<n
      }
    },phone)
  }
  function civic() {
    const w=get(),e=w.extras
    h.modal(text('civic'),p=>{
      if(w.job||e.trip) el('div',p,text('away'))
      cfg.groups.forEach((group,index)=>{
        const to=['ghat','pots','school'][index]!
        button(p,text(group)+'  '+e.favour[index]+' / 100  →  '+text(to),finish(()=>{
          contract(w,'civic',[to,'union'],65+e.favour[index]!,index)
        })).disabled=!!(w.job||e.trip)
      })
    },phone)
  }
  function services(p:HTMLElement,id:string) {
    const w=get(),e=w.extras,free=!w.job&&!e.trip
    charging(p)
    if(free&&!boatKind(w.kind)) {
      const cargo=transit.cargo.find(a=>a[0]===id)
      if(cargo) {
        const [,to,payload,n]=cargo as [string,string,string,number]
        button(p,text(payload)+' → '+text(to)+' · '+money(Math.round(n*(night(w)?economy.premium:1))),
          finish(()=>special(w,id,to,payload,n)))
      }
    }
    if(id==='home') {
      if(e.home<3) {
        const cost=(e.home+1)*100
        button(p,text('homeUp')+' '+money(cost),finish(()=>{if(spend(w,cost))e.home++}))
      }
      if(e.home>0) button(p,text('wallet'),wallet)
    }
    if(['market','bazaar','fish','port'].includes(id)||id==='haat'&&marketDay(w)) button(p,text('trade'),()=>market(id),'primary')
    if(['haat','school','field'].includes(id)) {
      el('strong',p,text(festival(w)?'festival':'game'))
      const row=el('div',p,'','row')
      ;['kite','carrom','cricket'].forEach((k,i)=>button(row,text(k),()=>fair(h,w,i,save)))
    }
    if(id==='banyan'&&!night(w)) button(p,text('offering'),finish(()=>{e.goods.mango--;e.offering=true})).disabled=!e.goods.mango
    if(cfg.tokens.includes(id)&&!e.tokens.includes(id)) button(p,text('token'),finish(()=>{e.tokens.push(id);h.toast('✧ '+e.tokens.length)}))
    if(['station','pond','bus','launchcity'].includes(id)&&!e.returns.includes(id)&&free)
      button(p,text('return')+' → '+text('home'),finish(()=>{e.returns.push(id);contract(w,'return',['home'],25)}))
    if(boatKind(w.kind)&&w.kind!=='launch') {
      if(ban(w)) {
        el('div',p,text('ban'))
        button(p,text('release'),finish(()=>cast(w)))
        button(p,text('ignore'),finish(()=>cast(w,true)))
      } else button(p,text('cast'),finish(()=>cast(w))).disabled=e.catchAt>0
    }
    if(w.kind==='foot'&&['station','terminus'].includes(id)&&free) {
      const to=id==='station'?'terminus':'station'
      button(p,text('train')+' → '+text(to)+'  '+money(40),finish(()=>{
        if(spend(w,40)) {location(w,spot(to));w.seconds+=120;w.waypoint=to}
      }))
    }
    if(w.kind==='foot'&&['garage','repair','market','coach','capital','oldtown','port','launch','flood'].includes(id)) {
      const list:Vehicle[]=id==='port'||id==='launch'?['engineboat']:id==='flood'?monsoon(w)?['nouka']:[]
        :['garage','market','coach','oldtown'].includes(id)?['easybike']:['cng','motorbike']
      for(const k of list) {
        button(p,text(k)+' · '+(has(w,k)?text('enter'):text('rent')+' '+money(economy.rent[k])),finish(()=>garage(w,k,false)))
        if(!w.owned.includes(k)) button(p,text('buy')+' · '+text(k)+' '+money(economy.buy[k]),finish(()=>garage(w,k,true)))
      }
    }
    if(id==='repair'||id==='garage') {
      const row=el('div',p,'','row')
      for(const [title,key,total] of [['paint','coat',cfg.paint.length],['hood','hood',3],['tuneBell','bell',3]] as const)
        button(row,text(title)+' ৳10',finish(()=>{if(spend(w,10))e[key]=(e[key]+1)%total}))
    }
    if(free&&w.kind==='foot'&&['bus','coach','terminus'].includes(id)) {
      const at=departure(w)
      el('strong',p,text('nextBus')+' · '+String(Math.floor(at/60)%24).padStart(2,'0')+':'+String(at%60).padStart(2,'0'))
      for(const west of [false,true]) {
        const path=busRoute(cfg.stops,id,west)
        if(!path.length) continue
        el('div',p,[id,...path].map(text).join(' → '),'story-card')
        const row=el('div',p,'','row')
        for(const k of ['driver','conductor'] as const) {
          const pay=Math.round((k==='driver'?145:87)*path.length/(cfg.stops.length-1))
          button(row,text(k==='driver'?'busRide':k)+' · '+money(pay),finish(()=>{
            if(e.impounded) return
            w.seconds+=at-w.seconds%1440
            w.expiry.bus=day(w)
            if(enter(w,'bus',spot(id))) contract(w,k,path,pay)
          })).disabled=e.impounded
        }
      }
      el('small',p,text('conductorHint'))
    }
    if(free&&w.kind==='foot'&&cfg.boatStops.includes(id)) button(p,text('launchRide'),finish(()=>{
      const stops=(id==='launchcity'?[...cfg.boatStops].reverse():[...cfg.boatStops]).filter(k=>k!==id)
      w.expiry.launch=day(w)
      if(enter(w,'launch',{x:spot(id).x,y:98})) contract(w,'launch',stops,160)
    }))
    if(w.trouble>=2&&limits.serviceLocations.includes(id)) {
      button(p,text(w.cash<w.fine?'partial':w.trouble===4?'impound':'fine')+' · '+money(w.fine),
        finish(()=>resolve(w))).disabled=!w.cash
      button(p,text('workOff')+' · '+money(Math.min(w.fine,limits.communityCredit)),finish(()=>resolve(w,true)))
    }
    if(!free&&e.trip) button(p,text('abandon'),finish(()=>{e.trip=null}))
  }
  function climate(p:HTMLElement) {
    const e=get().extras
    for(const k of ['season','weather'] as const) {
      const labels=k==='season'?cfg.seasons:cfg.weather
      options(p,text(k),[t(ui.auto),...labels.map(text)],e[k]+1,i=>{e[k]=i-1;tide(get());save()})
    }
  }
  return {phone,services,climate}
}
