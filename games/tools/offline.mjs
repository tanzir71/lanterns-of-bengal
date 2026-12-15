import { cpSync, existsSync, mkdirSync, readFileSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { gamesRoot, repoRoot, readVersion, listFiles, GAMES } from './site-lib.mjs'

// The active Pages tree and the Vite development server never register a worker.
// This command prepares a separate, self-contained distribution on its own origin.
const version=readVersion()
const base=join(gamesRoot,'tmp','offline-'+version.short)
mkdirSync(base,{recursive:true})
const write=(file,source)=>writeFileSync(join(base,file),source)
const icon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#081224"/>
  <circle cx="256" cy="260" r="196" fill="#172c3e"/>
  <path d="M199 165Q202 52 256 52Q310 52 313 165M169 195Q125 312 185 367M343 195Q387 312 327 367" stroke="#f4bd67" stroke-width="17" fill="none"/>
  <path d="M187 218Q157 336 216 356H296Q355 336 325 218Z" fill="#e37e2c"/>
  <path d="M249 218Q283 283 300 313Q296 349 252 349Q190 349 249 218" fill="#ffe9a8"/>
  <path d="M139 208L192 155H320L373 208ZM158 389L179 351H333L354 389Z" fill="#f4bd67"/>
</svg>`
for(const n of [192,512]) await sharp(Buffer.from(icon)).resize(n,n).png().toFile(join(base,'icon-'+n+'.png'))
for(const folder of ['_app',...GAMES.map(g=>g.dir)]) cpSync(join(repoRoot,folder),join(base,folder),{recursive:true})
const registration='<link rel="manifest" href="../manifest.webmanifest"><script defer src="../install.js"></script>'
for(const {dir} of GAMES) {
  const path=dir+'/index.html'
  write(path,readFileSync(join(base,path),'utf8').replace('</head>',registration+'</head>'))
}
write('install.js',`if('serviceWorker' in navigator) {
  const script=document.currentScript.src
  navigator.serviceWorker.register(new URL('offline-worker.js',script))
    .then(()=>navigator.serviceWorker.ready).then(()=>{const status=document.querySelector('[role=status]');if(status)status.textContent='Ready offline · অফলাইনে প্রস্তুত'})
    .catch(()=>{const status=document.querySelector('[role=status]');if(status)status.textContent='Keep this server running · সার্ভার চালু রাখুন'})
}`)
write('manifest.webmanifest',JSON.stringify({
  name:'Lanterns of Bengal',short_name:'Lanterns',id:'./',start_url:'./',scope:'./',display:'standalone',
  theme_color:'#050815',background_color:'#050815',icons:[192,512].map(n=>({src:'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'})),
}))
write('index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Lanterns of Bengal</title>
<link rel="manifest" href="./manifest.webmanifest"><script defer src="./install.js"></script>
<link rel="stylesheet" href="./_app/${listFiles(join(base,'_app')).find(f=>/^typography-.*css$/.test(f))}">
<style>body{margin:0;background:#050815;color:#ffeace;text-align:center;font:16px 'Intel One Mono',monospace}
main{margin:7vh auto;max-width:26em;padding:20px}img{width:122px}h1{font:700 42px Doto,monospace}
a{display:block;padding:16px;border:1px solid #78654c;margin:16px;color:#f6c36b;text-decoration:none}</style></head>
<body><main><img src="icon-192.png" alt=""><h1>Lanterns of Bengal</h1>
<a href="scroller/">The Night Walk · রাতের পথ</a><a href="openworld/">Open World · মুক্ত দুনিয়া</a>
<div role="status">Installing · ${version.short}</div></main></body></html>`)
mkdirSync(join(base,'preview'),{recursive:true})
write('preview/index.html','<!doctype html><meta http-equiv="refresh" content="0;url=../">')
const files=listFiles(base).filter(f=>!['offline-worker.js','start.mjs','README.txt'].includes(f))
write('offline-worker.js',`const key='lob-shared-${version.short}'
const files=${JSON.stringify(files.map(n=>'./'+n))}
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(url.origin!==location.origin||event.request.method!=='GET')return
  if(url.pathname.endsWith('/'))url.pathname+='index.html'
  url.search=''
  event.respondWith(caches.open(key).then(c=>c.match(url.href)).then(hit=>hit||fetch(event.request)))
})`)
const allowed=JSON.stringify(['offline-worker.js',...files])
write('start.mjs',`import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const mime={js:'text/javascript',html:'text/html',css:'text/css',webmanifest:'application/manifest+json',woff2:'font/woff2',mp3:'audio/mpeg',png:'image/png'}
const allowed=new Set(${allowed})
createServer(async(req,res)=>{
  try {
    let path=new URL(req.url,'http://127.0.0.1/').pathname.slice(1)
    if(!path||path.endsWith('/')) path+='index.html'
    if(!allowed.has(path))throw Error()
    const bytes=await readFile(new URL(path,import.meta.url))
    res.writeHead(200,{'Content-Type':mime[path.split('.').pop()]||'application/octet-stream'})
    res.end(bytes)
  } catch {res.writeHead(404);res.end()}
}).listen(4387,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4387/ in your browser'))`)
write('README.txt','Lanterns of Bengal '+version.short+'\n\nRun node start.mjs from this directory. Open http://127.0.0.1:4387/ in a browser. Wait for Ready offline and use the browser install command. The two games share a launcher. The original online prototype is separate. To move saves, use the in-game Export and Import buttons.\n')
if(existsSync(join(base,'offline-worker.js'))) console.log(base)
