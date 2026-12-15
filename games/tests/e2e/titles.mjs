// Run after build:site against a served project root, or after deploy:wait
// with no argument to check the public site. F1 has no simulation hook.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { readVersion } from '../../tools/site-lib.mjs'

const { pagesUrl } = JSON.parse(readFileSync('site.config.json', 'utf8'))
const base = new URL(process.argv[2] ?? pagesUrl)
const { short } = readVersion()
const preview = new URL(`preview/?v=${short}`, base).href
const dir = '.verify/screens'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ locale: 'en', hasTouch: true, isMobile: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`) })

  async function capture(name) {
    await page.evaluate(() => document.fonts.ready)
    if (await page.locator('html[lang="en"]').count()) {
      const fonts = await page.evaluate(() => [...document.fonts]
        .filter(face => face.status === 'loaded').map(face => face.family.replace(/["']/g, '')))
      assert(fonts.includes('Doto') && fonts.includes('Intel One Mono'), `${name} loaded ${fonts}`)
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
    assert(await page.locator('h1').evaluate(h => h.clientHeight <= parseFloat(getComputedStyle(h).lineHeight) + 1),
      `${name} title wrapped`)
    await page.screenshot({ path: `${dir}/${name}.png` })
  }

  await page.goto(preview)
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.locator('.meta').first().textContent(), 'Build ' + short)
  assert.equal(await page.locator('a[href="../"]').count(), 1)
  await capture('preview')
  for (const [game, title] of [['scroller', 'The Night Walk'], ['openworld', 'Open World']]) {
    await page.locator(`a[href="../${game}/?v=${short}"]`).tap()
    await page.waitForSelector('canvas[data-ready="1"]')
    assert.equal(await page.locator('code').textContent(), short)
    assert.equal(await page.locator('h1').textContent(), title)
    assert(await page.locator('canvas').evaluate(c => !!c.getContext('webgl2')))
    await capture(game)
    await page.locator('button').tap()
    assert.match(await page.locator('h1').textContent(), /[\u0980-\u09ff]/u)
    await capture(game + '-bn')
    await page.locator('button').tap()
    assert.equal(await page.locator('h1').textContent(), title)
    for (const [width, height] of [[844, 390], [1366, 768]]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(() => document.querySelector('canvas').width === innerWidth)
      await capture(game + '-' + width)
    }
    await page.locator('nav a').click()
    await page.waitForURL(preview)
    await page.setViewportSize({ width: 390, height: 844 })
    console.log(`${game} OK  WebGL 2, English and Bangla, build ${short}, return to preview`)
  }
  assert.deepEqual(errors, [])
  console.log('Title links OK ', preview)
} finally {
  await browser.close()
}
