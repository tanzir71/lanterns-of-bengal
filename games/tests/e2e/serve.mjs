import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { repoRoot } from '../../tools/site-lib.mjs'

const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.mp3':'audio/mpeg','.woff2':'font/woff2',
  '.png':'image/png','.webp':'image/webp','.json':'application/json'}
createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://127.0.0.1/')
    const name=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname
    if(!/^\/(?:scroller|openworld|_app|preview)\/[\w./-]+$|^\/version\.json$/.test(name)||name.includes('..')) throw Error()
    const data=await readFile(join(repoRoot,name))
    res.writeHead(200,{'Content-Type':mime[extname(name)]??'application/octet-stream'})
    res.end(data)
  } catch {res.writeHead(404);res.end()}
}).listen(4198,'127.0.0.1')
