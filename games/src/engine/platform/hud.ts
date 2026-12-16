import type { Action, GameId } from '../core/game'
import type { Stage, Tier } from '../render/stage'
import { Input } from './input'
import { build, readSetting, saves, settings } from './storage'
import { ui, type Words, type Lang } from './words'
import './hud.css'

export const language = (): Lang => readSetting('lob-shared', {
  lang: navigator.language.startsWith('bn') ? 'bn' as Lang : 'en' as Lang,
}).lang === 'bn' ? 'bn' : 'en'
export const t = (text: Words) => text[document.documentElement.lang === 'bn' ? 'bn' : 'en']
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, label = '', cls = '') {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (label) node.textContent = label
  parent.append(node)
  return node
}
export function button(parent: HTMLElement, label: string, click: () => void, cls = '') {
  const b = el('button', parent, label, cls)
  b.onclick = click
  return b
}
export function link(parent: HTMLElement, label: string, href: string) {
  const a = el('a', parent, label)
  a.href = href
  return a
}
export function slider(parent: HTMLElement, name: string, value: number, min: number, max: number, step: number,
    change: (n: number) => void) {
  const label = el('label', parent, name)
  const field = el('input', label)
  const readout = el('output', label, String(value))
  Object.assign(field, { type: 'range', min, max, step, value })
  field.oninput = () => { readout.value = field.value; change(field.valueAsNumber) }
  return field
}
export function options(parent: HTMLElement, name: string, choices: string[], value: number, change: (index: number) => void) {
  const label = el('label', parent, name)
  const field = el('select', label)
  choices.forEach(name => el('option', field, name))
  field.selectedIndex = value
  field.onchange = () => change(field.selectedIndex)
  return field
}
export function toggle(parent: HTMLElement, name: string, value: boolean, change: (yes: boolean) => void) {
  const field = el('input', el('label', parent, name))
  field.type = 'checkbox'
  field.checked = value
  field.onchange = () => change(field.checked)
}
type Controls = Partial<Record<Exclude<Action, 'pause'>, HTMLButtonElement>>
export function hud(game: GameId) {
  const main = document.querySelector('main')!
  main.classList.add('playing')
  document.documentElement.lang = language()
  document.title = t(ui[game]) + ' · ' + t(ui.info)
  const key = game === 'scroller' ? 'lob-sc' : 'lob-ow'
  const prefs = readSetting(key, { mirror: false, arrows: false, haptic: true, scale: 1, cap: 1080,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, tier: '' as Tier | '', master: .8, sfx: 1, music: .6 })
  const canvas = el('canvas', main)
  const input = new Input(main, game === 'openworld')
  const top = el('div', main, '', 'toolbar')
  const info = el('div', top, '', 'readout')
  const actions = el('div', top, '', 'tools')
  const hint = el('div', main, '', 'hint')
  hint.setAttribute('role','status')
  const notice = el('div', main, '', 'notice')
  const toast = (s: Words | string, ms = 2500) => {
    notice.textContent = typeof s === 'string' ? s : t(s)
    clearTimeout(timer)
    timer = window.setTimeout(() => { notice.textContent = '' }, ms)
  }
  let timer = 0
  const controls: Controls = {}
  const cluster = el('div', main, '', 'cluster')
  const add = (key: keyof Controls) => {
    const b = el('button', cluster, t(ui[key]))
    controls[key] = b
    b.dataset.action = key
    return b
  }
  const arrows = el('div', main, '', 'arrows')
  for (const [action, icon] of Object.entries({ '-x': '◀', x: '▶', ...(game === 'openworld' ? { y: '▲', '-y': '▼' } : {}) })) {
    el('button', arrows, icon).dataset.action = action
  }
  el('div', main, '', 'stick')
  el('div', main, t(ui.landscape), 'landscape')
  function apply() {
    input.mirror = prefs.mirror
    input.classic = prefs.arrows
    main.classList.toggle('mirror', prefs.mirror)
    arrows.hidden = game==='openworld'&&!prefs.arrows
    main.classList.toggle('classic',prefs.arrows)
    main.style.setProperty('--scale', String(prefs.scale))
    settings(key, prefs)
  }
  apply()
  const shade = el('div', main, '', 'overlay')
  shade.hidden = true
  const panel = el('section', shade, '', 'panel')
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  let pauseGame: (v: boolean) => void = () => {}
  let page: (() => void) | undefined
  let creditsBlock: ((p:HTMLElement)=>void)|undefined
  const resume = () => {
    page = undefined
    main.classList.remove('photo')
    shade.hidden = true
    pauseGame(false)
  }
  const modal = (name: string, fill: (body: HTMLElement) => void, back: () => void = resume) => {
    pauseGame(true)
    page = back
    shade.hidden = false
    panel.replaceChildren()
    const heading = el('div', panel, '', 'heading')
    el('h2', heading, name)
    const close = button(heading, '×', back)
    close.setAttribute('aria-label',t(ui.close))
    fill(panel)
    panel.scrollTop = 0
    close.focus({ preventScroll: true })
  }
  window.addEventListener('keydown', e => {
    if (page && (e.code === 'Escape' || e.code === 'KeyP')) {
      e.preventDefault()
      page()
    }
  })
  function vibrate(ms = 20) { if (prefs.haptic) navigator.vibrate?.(ms) }
  function menu<T>(stage: Stage, store: ReturnType<typeof saves<T>>, get: () => T,
      restore: (v: T) => void, extra: (p: HTMLElement) => void, custom: (p: HTMLElement) => void = () => {}) {
    const fail = () => toast(ui.failed)
    function slots() {
      modal(t(ui.saves), p => {
        for (let i = 0; i <= (game === 'openworld' ? 3 : 0); i++) {
          const row = el('div', p, '', 'row')
          el('span', row, i ? '0' + i : t(ui.auto))
          button(row, t(ui.save), () => void store.write(get(), i).then(() => toast(ui.saved), fail))
          button(row, t(ui.load), () => void store.read(i).then(v => { if (v) { restore(v); resume() } else fail() }, fail))
        }
        const row = el('div', p, '', 'row')
        button(row, t(ui.export), () => store.export(get()))
        const file = el('input', row)
        Object.assign(file, { type: 'file', accept: '.json', hidden: true })
        file.onchange = () => {
          const f = file.files?.[0]
          if (f) void store.import(f).then(v => { restore(v); resume() }, fail)
        }
        button(row, t(ui.import), () => file.click())
      }, pause)
    }
    function setup() {
      modal(t(ui.settings), p => {
        custom(p)
        toggle(p, t(ui.left), prefs.mirror, v => { prefs.mirror = v; apply() })
        toggle(p, t(ui.touch), prefs.arrows, v => { prefs.arrows = v; apply() })
        toggle(p, t(ui.motion), prefs.reduce, v => { prefs.reduce = v; apply() })
        toggle(p, t(ui.haptic), prefs.haptic, v => { prefs.haptic = v; apply(); vibrate() })
        slider(p, t(ui.size), prefs.scale, .75, 1.4, .05, v => { prefs.scale = v; apply() })
        options(p, t(ui.cap), ['720','1080'], prefs.cap === 720 ? 0 : 1,
          i => { stage.cap = prefs.cap = i ? 1080 : 720; stage.resize(); apply() })
        options(p, t(ui.tier), [t(ui.auto), t(ui.phone), t(ui.laptop)], ['', 'phone','laptop'].indexOf(prefs.tier),
          i => {
            prefs.tier = i === 0 ? '' : i === 1 ? 'phone' : 'laptop'
            stage.autoTier = !prefs.tier
            stage.frames.length = 0
            if (prefs.tier) stage.tier = prefs.tier
            stage.resize(); apply()
          })
        for (const [k, label] of [['master',ui.all],['sfx',ui.effects],['music',ui.music]] as const)
          slider(p, t(label), prefs[k], 0, 1, .05, v => { prefs[k] = v; apply() })
        const row = el('div', p, '', 'row')
        button(row, t(ui.language), () => {
          settings('lob-shared', { lang: language() === 'en' ? 'bn' : 'en' })
          void store.write(get()).then(() => location.reload(), fail)
        })
        if (document.fullscreenEnabled) button(row, t(ui.full), () => {
          void (document.fullscreenElement ? document.exitFullscreen() : main.requestFullscreen()).catch(() => {})
        })
      }, pause)
    }
    function credits() {
      modal(t(ui.credits), p => {
        for (const text of [ui.info, ui.disclosure, ui.fonts]) el('div', p, t(text))
        el('div', p, 'three.js · Planck · inkjs · idb-keyval · ' + build)
        creditsBlock?.(p)
        if(!document.querySelector('link[rel="manifest"]')&&!import.meta.env.DEV) link(p, t(ui.original), '../')
        const other = game === 'scroller' ? 'openworld' : 'scroller'
        link(p, t(ui[other]), '../' + other + '/')
      }, pause)
    }
    function pause() {
      modal(t(ui.pause), p => {
        el('small',p,build)
        button(p, t(ui.resume), resume, 'primary')
        extra(p)
        button(p, t(ui.settings), setup)
        button(p, t(ui.saves), slots)
        button(p, t(ui.photo), () => {
          shade.hidden = true
          main.classList.add('photo')
          page = resume
        })
        button(p, t(ui.credits), credits)
        link(p, t(ui.home), './')
      })
    }
    button(actions, 'Ⅱ', pause).setAttribute('aria-label', t(ui.pause))
    main.addEventListener('pointerdown', () => { if (main.classList.contains('photo')) resume() })
    return { pause, setup, credits, slots }
  }
  return { main, canvas, input, actions, info, hint, toast, controls, add, modal, resume, prefs, menu, vibrate,
    bind(fn: (v: boolean) => void) { pauseGame = fn }, paused: () => !!page,
    credits(fn:(p:HTMLElement)=>void) { creditsBlock=fn },
    quality: { tier: prefs.tier || undefined, cap: prefs.cap } }
}
export type HUD = ReturnType<typeof hud>
