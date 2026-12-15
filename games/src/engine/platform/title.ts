import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/baloo-da-2/bengali-700.css'
import '@fontsource/hind-siliguri/bengali-400.css'
import './title.css'
import { drawQuad, type Paint } from '../render/quad'

declare const __BUILD_ID__: string

type TitleStrings = Record<'series' | 'title' | 'back' | 'language' | 'build' | 'unsupported',
  { en: string, bn: string }>

export function showTitle(strings: TitleStrings, paint: Paint) {
  const main = document.querySelector('main')!
  main.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <nav>
      <a href="../preview/?v=${__BUILD_ID__}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg>
        <span></span>
      </a>
      <button type="button">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12H21"/>
        </svg>
        <span></span>
      </button>
    </nav>
    <header><p></p><h1></h1></header>
    <aside role="alert" hidden></aside>
    <footer><span></span> <code>${__BUILD_ID__}</code></footer>`
  const button = main.querySelector('button')!
  const message = main.querySelector('aside')!
  const back = main.querySelector('a')!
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
  }
  localize(navigator.language.startsWith('bn') ? 'bn' : 'en')
  button.onclick = () => localize(document.documentElement.lang === 'bn' ? 'en' : 'bn')

  if (!drawQuad(main.querySelector('canvas')!, paint)) message.hidden = false
}
