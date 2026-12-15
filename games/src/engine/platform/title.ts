import './typography.css'
import '@fontsource/baloo-da-2/bengali-700.css'
import '@fontsource/hind-siliguri/bengali-400.css'
import './title.css'
import './hud.css'
import { readSetting, settings } from './storage'
import { ui } from './words'
import { audio } from './audio'
import type { GameId } from '../core/game'
import { drawQuad, type Paint } from '../render/quad'

declare const __BUILD_ID__: string

type TitleStrings = Record<'series' | 'title' | 'back' | 'language' | 'build' | 'unsupported',
  { en: string, bn: string }>

export function showTitle(strings: TitleStrings, paint: Paint, game: GameId,
  files: Record<string,string>, table: Parameters<typeof audio>[1]) {
  const main = document.querySelector('main')!
  main.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <nav>
      <a href="../preview/?v=${__BUILD_ID__}">
        <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M8 2H6v2H4v2H2v2H0v2h2v2h2v2h2v2h2v-3H6v-2H4v-1h14V8H4V7h2V5h2Z"/></svg>
        <span></span>
      </a>
      <button type="button">
        <span></span>
      </button>
    </nav>
    <header><p></p><h1></h1></header>
    <div class="play-menu"></div>
    <aside role="alert" hidden></aside>
    <footer><div class="other-games"></div><div><span></span> <code>${__BUILD_ID__}</code></div></footer>`
  const button = main.querySelector('button')!
  const message = main.querySelector('aside')!
  const back = main.querySelector('a')!
  const theme = game === 'scroller' ? 'mus-nw-title' : 'mus-ow-title'
  const music = document.createElement('button')
  if (table[theme]) {
    const key = game === 'scroller' ? 'lob-sc' : 'lob-ow'
    const mix = audio(files,table,readSetting(key,{master:.8,sfx:1,music:.6}))
    music.setAttribute('aria-pressed','false')
    music.onclick = () => {
      const on = music.getAttribute('aria-pressed') !== 'true'
      music.setAttribute('aria-pressed', String(on))
      mix.chooseMusic(on ? theme : '')
    }
    button.before(music)
  }
  // The generated preview page lives outside Vite's development root.
  if (import.meta.env.DEV) back.hidden = true

  function localize(lang: 'en' | 'bn') {
    document.documentElement.lang = lang
    document.title = strings.title[lang] + ' · ' + strings.series[lang]
    main.querySelector('p')!.textContent = strings.series[lang]
    main.querySelector('h1')!.textContent = strings.title[lang]
    main.querySelector('footer span')!.textContent = strings.build[lang]
    back.querySelector('span')!.textContent = strings.back[lang]
    message.textContent = strings.unsupported[lang]
    button.lang = lang === 'en' ? 'bn' : 'en'
    button.querySelector('span')!.textContent = strings.language[lang]
    music.textContent = '♫ ' + ui.music[lang]
    const menu = main.querySelector<HTMLElement>('.play-menu')!
    menu.replaceChildren()
    const items = game === 'scroller' ? [['play', ui.play], ['book', ui.book]] as const
      : [['play', ui.explore], ['map', ui.map]] as const
    for (const [scene, label] of [...items, ['settings', ui.settings] as const]) {
      const a = document.createElement('a')
      a.href = '?scene=' + scene
      a.textContent = label[lang]
      menu.append(a)
    }
    const other=game==='scroller'?'openworld':'scroller'
    const links=main.querySelector<HTMLElement>('.other-games')!
    links.replaceChildren()
    const otherGame=document.createElement('a')
    otherGame.href='../'+other+'/'
    otherGame.textContent=ui[other][lang]
    links.append(otherGame)
    if(!document.querySelector('link[rel="manifest"]')&&!import.meta.env.DEV) {
      const original=document.createElement('a')
      original.href='../'
      original.textContent=ui.original[lang]
      links.append(original)
    }
    settings('lob-shared', { lang })
  }
  localize(readSetting('lob-shared', { lang: navigator.language.startsWith('bn') ? 'bn' : 'en' }).lang === 'bn' ? 'bn' : 'en')
  button.onclick = () => localize(document.documentElement.lang === 'bn' ? 'en' : 'bn')

  if (!drawQuad(main.querySelector('canvas')!, paint)) {
    message.hidden = false
    main.querySelector<HTMLElement>('.play-menu')!.hidden = true
  }
}
