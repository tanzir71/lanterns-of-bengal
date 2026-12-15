import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const dir='.verify/screens'
mkdirSync(dir,{recursive:true})
for(const game of ['scroller','openworld']) for(const scene of ['play','bench','yard']) {
  test(game+' '+scene,async({page})=>{
    const failures=[],scripts=[]
    page.on('pageerror',e=>failures.push(e.message))
    page.on('console',m=>{if(m.type()==='error')failures.push(m.text())})
    page.on('response',r=>{
      if(r.status()>=400) failures.push(r.url())
      if(r.url().endsWith('.js')) scripts.push(r.body())
    })
    await page.goto('/'+game+'/?test=1&scene='+scene)
    await page.locator('canvas[data-ready="1"]').waitFor()
    const result=await page.evaluate(async()=>{
      const hook=window.__lob
      await hook.ready
      const before=hook.hash(),first=hook.state()
      hook.setInput({x:1});hook.step(300)
      return {before,after:hook.hash(),first,last:hook.state(),stats:hook.stats()}
    })
    expect(result.stats.renderer).toMatch(/WebGL 2/)
    expect(result.after).not.toBe(result.before)
    expect(result.last.x).not.toBe(result.first.x)
    expect(result.stats.drawCalls).toBeLessThanOrEqual(game==='scroller'?60:100)
    expect(result.stats.triangles).toBeLessThanOrEqual(game==='scroller'?150000:400000)
    const js=await Promise.all(scripts)
    expect(js.reduce((bytes,b)=>bytes+gzipSync(b).length,0)).toBeLessThanOrEqual(600000)
    for(const b of js) expect(b.toString()).not.toMatch(/ZodError|ZodObject/)
    await page.screenshot({path:dir+'/'+game+'-'+scene+'.png'})
    expect(failures).toEqual([])
    console.log(result.stats)
  })
}
for(const dpr of [1,2,2.75]) test('square at '+dpr+'x',async({browser})=>{
  const page=await browser.newPage({deviceScaleFactor:dpr,viewport:{width:640,height:320}})
  try {
    await page.goto('/scroller/?scene=core&test=1')
    await page.waitForSelector('canvas[data-ready="1"]')
    const data=await page.evaluate(()=>{
      const c=document.querySelector('canvas'),gl=c.getContext('webgl2')
      window.__lob.teleport(2,1)
      const pixel=(x,y)=>{
        const v=new Uint8Array(4)
        gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,v)
        return [...v]
      }
      return {middle:pixel(c.width*.55,c.height*.55),outside:pixel(c.width*.55+c.height*.05,c.height*.55)}
    })
    expect(data.middle[0]).toBeGreaterThan(200)
    expect(data.outside[0]).toBeLessThan(100)
  } finally {await page.close()}
})
