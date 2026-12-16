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
  private rocker = new Map<number,number>()
  private buttons: HTMLElement[]
  pointers = new Map<number, keyof Command | '-x' | '-y' | 'stick'>()
  edges = new Set<Action>()
  stick = { x: 0, y: 0, left: 0, top: 0 }
  mirror = false
  classic = false
  vertical = false
  enabled = true
  pad = -1
  abort = new AbortController()

  private surface: HTMLElement
  constructor(surface: HTMLElement, vertical: boolean) {
    this.surface=surface
    this.buttons=[]
    this.vertical = vertical
    const signal = this.abort.signal
    const key = (e: KeyboardEvent) => {
      if (e.type === 'keyup') { this.held.delete(e.code); return }
      if (!this.enabled || !(e.code in codes) || e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as Element)?.closest('input,select,textarea,[contenteditable]')) return
      if ((e.target as Element)?.closest('button,a') && ['Space','Enter'].includes(e.code)) return
      e.preventDefault()
      const action = !vertical && (e.code==='ArrowUp'||e.code==='KeyW')?'jump':codes[e.code]!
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
      if(!vertical&&(what==='x'||what==='-x')) {
        const arrows=node!.parentElement!.getBoundingClientRect()
        this.rocker.set(e.pointerId,arrows.left+arrows.width/2)
      }
      this.highlight()
      if (what === 'stick') {
        this.stick = { x: 0, y: 0, left: e.clientX, top: e.clientY }
        surface.style.setProperty('--stick-x', e.clientX + 'px')
        surface.style.setProperty('--stick-y', e.clientY + 'px')
        surface.classList.add('sliding')
      } else if (what !== 'x' && what !== '-x' && what !== 'y' && what !== '-y') this.edges.add(what)
    }, { signal })
    surface.addEventListener('pointermove', e => {
      const centre=this.rocker.get(e.pointerId)
      if(centre!==undefined) {
        const delta=e.clientX-centre
        if(Math.abs(delta)>3) this.pointers.set(e.pointerId,delta<0?'-x':'x')
        this.highlight()
        return
      }
      if (this.pointers.get(e.pointerId) !== 'stick') return
      // Let a long drag pull its origin along. Reversing never needs a
      // sweep all the way back to the first point of contact.
      if(vertical) {
        const x=e.clientX-this.stick.left,y=e.clientY-this.stick.top
        const slack=1-36/Math.max(36,Math.hypot(x,y))
        this.stick.left+=x*slack;this.stick.top+=y*slack
        surface.style.setProperty('--stick-x',this.stick.left+'px')
        surface.style.setProperty('--stick-y',this.stick.top+'px')
      } else {
        this.stick.left=clamp(this.stick.left,e.clientX-26,e.clientX+26)
        surface.style.setProperty('--stick-x',this.stick.left+'px')
      }
      const dx = e.clientX - this.stick.left
      const dy = vertical ? this.stick.top - e.clientY : 0
      const d = Math.hypot(dx, dy)
      const gain = clamp(vertical?(d-7)/25:(d-6)/16,0,1)/Math.max(d,1)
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
      this.rocker.delete(e.pointerId)
      this.highlight()
    }
    surface.addEventListener('pointerup', release, { signal })
    surface.addEventListener('pointercancel', release, { signal })
    surface.addEventListener('lostpointercapture', release, { signal })
  }

  private highlight() {
    if(!this.buttons.length) this.buttons=Array.from(this.surface.querySelectorAll<HTMLElement>('[data-action]'))
    const down=new Set<string>(this.pointers.values())
    for(const b of this.buttons) b.classList.toggle('held',down.has(b.dataset.action!))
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
    if(!this.vertical) cmd.jump ||= !!(this.held.has('ArrowUp')||this.held.has('KeyW')||pad?.buttons[12]?.pressed)
    return cmd
  }

  clear() {
    this.edges.clear()
    this.held.clear()
    this.pointers.clear()
    this.rocker.clear()
    this.highlight()
    this.surface.style.removeProperty('--stick-dx')
    this.surface.style.removeProperty('--stick-dy')
    this.stick.x = this.stick.y = 0
    document.querySelector('.sliding')?.classList.remove('sliding')
  }
  destroy() { this.abort.abort(); this.clear() }
}
