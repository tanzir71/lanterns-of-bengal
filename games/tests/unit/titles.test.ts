import { expect, test } from 'vitest'
import { strings as scroller } from '../../src/scroller/content/strings/title'
import { strings as openworld } from '../../src/openworld/content/strings/title'
import { framing } from '../../src/engine/render/river'

test('the foreground palm leaves the lantern and bow visible on phones', () => {
  for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [844, 390]] as const) {
    const w = width * 1000 / height
    const { boatX, boatScale, palmScale } = framing(w)
    const bow = boatX + 184 * boatScale
    const leftmostFrond = w - 196 * palmScale
    expect(bow, `${width}×${height}`).toBeLessThan(leftmostFrond)
  }
})

for (const [game, strings] of Object.entries({ scroller, openworld })) {
  test(`${game} has both translations for every title screen label`, () => {
    for (const [id, value] of Object.entries(strings)) {
      for (const lang of ['en', 'bn'] as const) {
        expect(value[lang].trim(), `${id} (${lang})`).not.toBe('')
      }
    }
  })
}
