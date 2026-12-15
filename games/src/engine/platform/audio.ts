type AudioRow={kind:string,gain:number,start:number,end:number,offset:number}
type Manifest=Record<string,AudioRow>
type Levels={master:number,sfx:number,music:number}
type Credit={author:string,title:string,url:string,licence:string,licenceUrl?:string}
export function audio(files: Record<string,string>, table:Manifest, levels:Levels) {
  const urls=new Map(Object.entries(files).map(([path,url])=>[path.split('/').pop()!.replace(/\.mp3$/,''),url]))
  const buffers=new Map<string,AudioBuffer>()
  const voices=new Set<AudioBufferSourceNode>()
  const beds=new Map<string,GainNode>()
  let ctx:AudioContext,main:GainNode,world:GainNode,amb:GainNode,music:GainNode,ui:GainNode
  let hushed=false
  let bed='',cue='',wanted='',stopMusic:undefined|(()=>void)
  const set=(node:GainNode,g:number)=>node.gain.setTargetAtTime(g,ctx.currentTime,.12)
  const level=()=>{
    set(main,levels.master);set(amb,levels.sfx);set(world,levels.sfx)
    set(music,levels.music*(hushed?.26:1));set(ui,levels.sfx)
  }
  function chooseMusic(id:string) {
    wanted=id
    if(!ctx||cue===id) return
    const row=table[id],url=urls.get(id)
    stopMusic?.()
    stopMusic=undefined
    cue=id
    if(!row||!url) return
    const pair=[0,1].map(()=>{
      const player=new Audio(url)
      const volume=ctx.createGain()
      ctx.createMediaElementSource(player).connect(volume).connect(music)
      return {player,volume}
    })
    let i=0
    const fade=Math.min(2,(row.end-row.start)/4)
    const start=(first=false)=>{
      const source=pair[i]!,prev=pair[1-i]!
      const now=ctx.currentTime
      source.player.currentTime=first?row.offset:row.start
      source.volume.gain.setValueAtTime(0,now)
      source.volume.gain.linearRampToValueAtTime(row.gain,now+fade)
      prev.volume.gain.cancelScheduledValues(now)
      prev.volume.gain.setValueAtTime(prev.volume.gain.value,now)
      prev.volume.gain.linearRampToValueAtTime(0,now+fade)
      void source.player.play().catch(()=>{})
    }
    start(true)
    const interval=window.setInterval(()=>{
      const source=pair[i]!
      if(document.hidden) { pair.forEach(p=>p.player.pause());return }
      if(source.player.paused && !source.player.ended) void source.player.play().catch(()=>{})
      if(source.player.currentTime>=row.end-fade||source.player.ended) {i=1-i;start()}
    },120)
    stopMusic=()=>{
      clearInterval(interval)
      for(const {player,volume} of pair) {
        player.pause();player.removeAttribute('src');player.load();volume.disconnect()
      }
    }
  }
  function unlock() {
    if(ctx) {if(ctx.state==='suspended') void ctx.resume(); return}
    if(!window.AudioContext) return
    ctx=new AudioContext()
    main=ctx.createGain();main.connect(ctx.destination)
    const bus=()=>{const node=ctx.createGain();node.connect(main);return node}
    world=bus();amb=bus();music=bus();ui=bus();level()
    void ctx.resume()
    chooseMusic(wanted)
    for(const [id,url] of urls) {
      const row=table[id]
      if(!row||row.kind==='music') continue
      void fetch(url).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
        buffers.set(id,buffer)
        if(row.kind==='ambience') {
          const src=ctx.createBufferSource(),v=ctx.createGain()
          src.buffer=buffer;src.loop=true;src.loopStart=row.start;src.loopEnd=Math.min(buffer.duration,row.end)
          v.gain.value=0;src.connect(v).connect(amb)
          src.start(0,row.offset);beds.set(id,v)
          if(id===bed) set(v,row.gain)
        }
      }).catch(()=>{})
    }
  }
  window.addEventListener('pointerdown',unlock,{capture:true})
  window.addEventListener('keydown',unlock,{capture:true})
  document.addEventListener('input',()=>{if(ctx) level()})
  document.addEventListener('visibilitychange',()=>{
    if(ctx) void (document.hidden?ctx.suspend():ctx.resume()).catch(()=>{})
  })
  const aliases:Record<string,string>={double:'bell',long:'bell',wake:'handle',water:'board',save:'handle',deliver:'paid',
    memory:'jar',can:'lamp',aleya:'drifter',spring:'bump',glint:'jar',accepted:'handle',bamboo:'board',caller:'drifter',
    nishi:'drifter',nishiTwo:'drifter',nishiThree:'drifter',call:'drifter',mamdo:'thief',besho:'board',brahmo:'lamp',
    hollow:'jar',dusk:'lamp',guideWait:'handle',clearMap:'lamp',spent:'handle',stolen:'thief'}
  const pitch:Record<string,number>={nishi:.68,nishiTwo:.8,nishiThree:.96,caller:.68,call:.76,aleya:1.51,bamboo:.65,besho:.65,dusk:.62}
  function effect(event:string,rate=1,gain=1) {
    const id='sfx-'+(aliases[event]??event)
    const sound=buffers.get(id),row=table[id]
    if(!ctx||!sound||!row||voices.size>=12) return
    const src=ctx.createBufferSource(),v=ctx.createGain()
    src.buffer=sound;v.gain.value=row.gain*gain
    src.playbackRate.value=rate*(event==='long'?.74:pitch[event]??1)
    src.connect(v).connect(['jar','paid','handle'].includes(event)?ui:world)
    voices.add(src)
    src.onended=()=>{voices.delete(src);v.disconnect();src.disconnect()}
    src.start(0,row.offset)
  }
  return {effect,chooseMusic,update(name:string,track:string,duck=false) {
    if(hushed!==duck) {hushed=duck;if(ctx) level()}
    chooseMusic(track)
    if(!ctx) return
    if(bed!==name) {
      bed=name
      for(const [id,node] of beds) set(node,id===bed?table[id]!.gain:0)
    }
  }}
}
export function attribution(p:HTMLElement,credits:Credit[]) {
  for(const c of credits) {
    const a=document.createElement('a')
    a.textContent=c.title+' · '+c.author+' · '+c.licence
    a.href=c.url;a.target='_blank';a.rel='noopener noreferrer'
    p.append(a)
  }
}
