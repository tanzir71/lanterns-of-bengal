import { clamp, idle, type Action, type Command } from '../core/game'

const codes: Record<string, keyof Command | '-x' | '-y'> = {
  ArrowLeft: '-x', KeyA: '-x', ArrowRight: 'x', KeyD: 'x', ArrowUp: 'y', KeyW: 'y', ArrowDown: '-y', KeyS: '-y',
  Space: 'jump', KeyX: 'act', Enter: 'act', KeyE: 'use', KeyB: 'bell', ShiftLeft: 'run', KeyQ: 'drop',
  Escape: 'pause', KeyP: 'pause',
}
const padActions: Partial<Record<number, Action>> = {
  0: 'jump', 1: 'use', 2: 'act', 3: 'bell', 4: 'drop', 5: 'run', 9: 'pause',
}

export class Input {
  held = new Set<string>()
  pointers = new Map<number, keyof Command | '-x' | '-y' | 'stick'>()
  edges = new Set<Action>()
  stick = { x: 0, y: 0, left: 0, top: 0 }
  mirror = false
  classic = false
  vertical = false
  enabled = true
  pad = -1
  abort = new AbortController()

  constructor(surface: HTMLElement, vertical: boolean) {
    this.vertical = vertical
    const signal = this.abort.signal
    const key = (e: KeyboardEvent) => {
      if (e.type === 'keyup') { this.held.delete(e.code); return }
      if (!this.enabled || !(e.code in codes) || e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as Element)?.closest('input,select,textarea,[contenteditable]')) return
      if ((e.target as Element)?.closest('button,a') && ['Space','Enter'].includes(e.code)) return
      e.preventDefault()
      const action = codes[e.code]!
      if (!e.repeat && action !== 'x' && action !== '-x' && action !== 'y' && action !== '-y') this.edges.add(action)
      this.held.add(e.code)
    }
    window.addEventListener('keydown', key, { signal })
    window.addEventListener('keyup', key, { signal })
    window.addEventListener('blur', () => this.clear(), { signal })
    surface.addEventListener('contextmenu', e => e.preventDefault(), { signal })
    surface.addEventListener('pointerdown', e => {
      if (!this.enabled) return
      const node = (e.target as Element).closest<HTMLElement>('[data-action]')
      if (!node && (e.target as Element).closest('button,a,input,dialog,select,.panel,.overlay,.debug,.tools')) return
      const rect = surface.getBoundingClientRect()
      const ratio = (e.clientX - rect.left) / rect.width
      const side = this.mirror ? 1 - ratio : ratio
      const action = node?.dataset.action as Action | '-x' | 'x' | 'y' | '-y' | undefined
      const what = action ?? (this.classic ? undefined : side < .45 ? 'stick' : vertical ? 'act' : 'jump')
      if (!what || (what === 'stick' && [...this.pointers.values()].includes('stick'))) return
      e.preventDefault()
      surface.setPointerCapture(e.pointerId)
      this.pointers.set(e.pointerId, what)
      if (what === 'stick') {
        this.stick = { x: 0, y: 0, left: e.clientX, top: e.clientY }
        surface.style.setProperty('--stick-x', e.clientX + 'px')
        surface.style.setProperty('--stick-y', e.clientY + 'px')
        surface.classList.add('sliding')
      } else if (what !== 'x' && what !== '-x' && what !== 'y' && what !== '-y') this.edges.add(what)
    }, { signal })
    surface.addEventListener('pointermove', e => {
      if (this.pointers.get(e.pointerId) !== 'stick') return
      const dx = e.clientX - this.stick.left
      const dy = vertical ? this.stick.top - e.clientY : 0
      const d = Math.hypot(dx, dy)
      const gain = clamp((d - 12) / 28, 0, 1) / Math.max(d, 1)
      this.stick.x = dx * gain
      this.stick.y = dy * gain
      surface.style.setProperty('--stick-dx', this.stick.x * 30 + 'px')
      surface.style.setProperty('--stick-dy', -this.stick.y * 30 + 'px')
    }, { signal })
    const release = (e: PointerEvent) => {
      if (this.pointers.get(e.pointerId) === 'stick') {
        this.stick.x = this.stick.y = 0
        surface.classList.remove('sliding')
        surface.style.setProperty('--stick-dx', '0px')
        surface.style.setProperty('--stick-dy', '0px')
      }
      this.pointers.delete(e.pointerId)
    }
    surface.addEventListener('pointerup', release, { signal })
    surface.addEventListener('pointercancel', release, { signal })
    surface.addEventListener('lostpointercapture', release, { signal })
  }

  sample() {
    const cmd = idle()
    const actions = new Set([...this.held].map(key => codes[key]))
    this.pointers.forEach(a => { if (a !== 'stick') actions.add(a) })
    this.edges.forEach(a => actions.add(a))
    this.edges.clear()
    const pad = navigator.getGamepads?.()?.find(p => p?.connected)
    const axis = (i: number) => {
      const v = pad?.axes[i] ?? 0
      return Math.abs(v) < .18 ? 0 : v
    }
    pad?.buttons.forEach((b, i) => {
      const a = padActions[i]
      if (b.pressed && a) actions.add(a)
    })
    cmd.x = clamp(this.stick.x + axis(0) + Number(actions.has('x') || !!pad?.buttons[15]?.pressed)
      - Number(actions.has('-x') || !!pad?.buttons[14]?.pressed), -1, 1)
    cmd.y = clamp(this.stick.y - axis(1) + Number(actions.has('y') || !!pad?.buttons[12]?.pressed)
      - Number(actions.has('-y') || !!pad?.buttons[13]?.pressed), -1, 1)
    for (const key of actions) if (key && key !== 'x' && key !== 'y' && key !== '-x' && key !== '-y') cmd[key] = true
    return cmd
  }

  clear() {
    this.edges.clear()
    this.held.clear()
    this.pointers.clear()
    this.stick.x = this.stick.y = 0
    document.querySelector('.sliding')?.classList.remove('sliding')
  }
  destroy() { this.abort.abort(); this.clear() }
}
