import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { basename, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const path=(...v)=>join(root,'audio-src',...v)
const data=path('manifest.json')
const source=id=>path('masters',id)
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const write=(f,v)=>writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const db=read(data)
const cfg=read(join(root,'tools/audio/config.json'))
const [cmd,...fields]=process.argv.slice(2)
const a=Object.fromEntries(fields.map(v=>[v.slice(0,v.indexOf('=')),v.slice(v.indexOf('=')+1)]))
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const games=['scroller','openworld']
const licensed={'CC0-1.0':'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC-BY-4.0':'https://creativecommons.org/licenses/by/4.0/','CC-BY-3.0':'https://creativecommons.org/licenses/by/3.0/'}
const output=(g,...v)=>join(root,'src',g,'assets/audio',...v)
const requireValue=(ok,message)=>{ if(!ok) throw Error(message) }
function valid(row) {
  requireValue(/^(amb|sfx|mus)-[a-z0-9-]+$/.test(row.id)&&row.title&&row.author&&row.url&&row.sha256,'Missing metadata')
  const site=new URL(row.url)
  const domains={kenney:'kenney.nl',opengameart:'opengameart.org',freesound:'freesound.org',suno:'suno.com'}
  requireValue(site.protocol==='https:'&&site.hostname.replace(/^www\./,'')===domains[row.source],'Unexpected origin')
  requireValue(games.includes(row.game)||row.game==='both','Unknown game')
  if(row.kind==='music') {
    requireValue(row.source==='suno'&&['Pro','Premier'].includes(row.plan)&&row.downloaded&&row.kept==='yes'&&row.licence==='Suno','Kept paid download required')
    requireValue(readFileSync(join(root,'../docs/STATUS.md'),'utf8').includes(row.url),'Owner decision required')
  } else requireValue(row.source!=='suno'&&Object.hasOwn(licensed,row.licence)&&row.licenceUrl===licensed[row.licence],'Licence refused')
}
function processFile(tool,args) {
  const r=spawnSync(tool,args,{encoding:'utf8',maxBuffer:16e6,windowsHide:true})
  if(r.status!==0) throw Error(r.error?.message??r.stderr)
  return r
}
const duration=f=>Number(processFile('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).stdout)
function measure(file) {
  const log=processFile('ffmpeg',['-hide_banner','-i',file,'-af','silencedetect=n=-48dB:d=0.04,ebur128=peak=true','-f','null','-']).stderr
  const tail=log.slice(log.lastIndexOf('Summary:'))
  const lufs=Number(tail.match(/I:\s+(-?[\d.]+)/)?.[1])
  const peak=Number(tail.match(/Peak:\s+(-?[\d.]+)/)?.[1])
  const seconds=duration(file)
  const windows=[...log.matchAll(/silence_(?:start|end): (\d+\.?\d*)/g)].map(m=>Number(m[1]))
  const lead=windows[0]===0?windows[1]??0:0
  const trail=windows.length&&Math.abs(windows.at(-1)-seconds)<.1?seconds-windows.at(-2):0
  requireValue(Number.isFinite(peak)&&seconds>0,'No audible signal')
  return {lufs,peak,seconds,lead,trail,clipping:peak>=0}
}
function ingest() {
  const from=resolve(a.from),sha256=hash(from)
  const id=a.id
  requireValue(!db.sounds.some(r=>r.sha256===sha256||r.id===id),'Duplicate')
  const kind=id.startsWith('mus-')?'music':id.startsWith('amb-')?'ambience':'sfx'
  const file=id+extname(from).toLowerCase()
  const row={id,kind,game:a.game??'both',title:a.title??basename(from),author:a.author,source:a.source,
    url:a.url,licence:a.licence,licenceUrl:licensed[a.licence],plan:a.plan,downloaded:a.downloaded,kept:a.kept,
    original:basename(from),file,sha256,status:'candidate',mix:Number(a.mix??.4),
    edits:{trim:Number(a.trim??0),length:Number(a.length??0),pitch:Number(a.pitch??1),fade:.009},
    loopStart:Number(a.start??0),loopEnd:Number(a.end??0),bpm:Number(a.bpm??0)}
  valid(row)
  requireValue(!existsSync(source(file)),'Master exists')
  mkdirSync(source(''),{recursive:true})
  copyFileSync(from,source(file))
  db.sounds.push(row);write(data,db)
}
function build() {
  for(const game of games) {
    mkdirSync(output(game),{recursive:true})
    const entries={}
    for(const row of db.sounds.filter(s=>s.status==='approved'&&[game,'both'].includes(s.game))) {
      valid(row)
      const src=source(row.file),out=output(game,row.id+'.mp3')
      requireValue(hash(src)===row.sha256,'Master mismatch')
      if(row.kind==='music') copyFileSync(src,out)
      else {
        const e=row.edits,seconds=e.length||duration(src)-e.trim
        const fade=Math.min(e.fade,seconds/6)
        const filters=['aresample=44100','asetrate='+Math.round(44100*e.pitch),'aresample=44100',
          'afade=t=in:d='+fade,'afade=t=out:st='+Math.max(0,seconds/e.pitch-fade)+':d='+fade]
        processFile('ffmpeg',['-hide_banner','-loglevel','error','-y','-ss',String(e.trim),'-t',String(seconds),'-i',src,
          '-af',filters.join(','),'-ar','44100','-ac',row.kind==='sfx'?'1':'2','-b:a',row.kind==='sfx'?'96k':'128k','-map_metadata','-1',out])
      }
      const m=measure(out);row.measured=m
      const dbGain=cfg[row.kind].target-(row.kind==='sfx'?m.peak:m.lufs)
      row.gain=Number((row.mix*10**(Math.min(12,dbGain)/20)).toFixed(4))
      row.encoded=hash(out)
      row.offset=Math.max(0,m.lead-.015)
      entries[row.id]={kind:row.kind,gain:row.gain,offset:row.offset,start:row.loopStart,end:row.loopEnd||m.seconds-m.trail}
    }
    write(output(game,'audio.json'),entries)
  }
  write(data,db);credits()
}
function credits() {
  for(const game of games) {
    mkdirSync(output(game),{recursive:true})
    const lines=db.sounds.filter(s=>s.status==='approved'&&[game,'both'].includes(s.game))
      .map(({author,title,url,licence,licenceUrl})=>({author,title,url,licence,licenceUrl}))
    write(output(game,'credits.json'),[...new Map(lines.map(l=>[l.url+l.title,l])).values()])
  }
}
function validate() {
  db.sounds.forEach(valid)
  for(const game of games) {
    let bytes=0
    const table=read(output(game,'audio.json'))
    const files=readdirSync(output(game)).filter(f=>/\.(mp3|wav|ogg)$/i.test(f))
    const approved=db.sounds.filter(s=>s.status==='approved'&&[game,'both'].includes(s.game))
    requireValue(files.length===approved.length && Object.keys(table).length===approved.length,'Missing or extra asset')
    for(const file of files) {
      const row=approved.find(r=>file===r.id+'.mp3')
      requireValue(row&&row.encoded===hash(output(game,file))&&table[row.id]&&row.measured&&Number.isFinite(row.gain),'Untracked file '+file)
      if(row.kind!=='music') bytes+=statSync(output(game,file)).size
    }
    requireValue(bytes<=cfg.budget,'Audio budget exceeded')
  }
}
if(cmd==='ingest') ingest()
else if(cmd==='check') {
  const row=db.sounds.find(r=>r.id===a.id)
  const m=measure(source(row.file))
  console.log(m)
  if(row.bpm) console.log('Loop suggestion',240/row.bpm,Math.floor((m.seconds-1)/(240/row.bpm))*240/row.bpm)
} else if(cmd==='build') build()
else if(cmd==='validate') validate()
else if(cmd==='credits') credits()
else if(cmd==='selftest') {
  for(const licence of ['CC-BY-NC','CC-BY-SA','CC-BY-ND','Sampling Plus','']) {
    let rejected=false
    try { valid({...db.sounds[0],licence}) } catch { rejected=true }
    requireValue(rejected,'Unsafe licence accepted')
  }
  validate()
} else throw Error('Expected ingest, check, build, validate, selftest or credits')
