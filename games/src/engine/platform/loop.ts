import { accumulator, hash, idle, type Action, type Command, type GameId } from '../core/game'
import type { Input } from './input'

interface Session {
  game: GameId
  hz: 60 | 120
  input: Input
  canvas: HTMLCanvasElement
  tick: (input: Command) => void
  render: (alpha: number, dt: number) => void
  state: () => object
  stats: () => object
  world?: () => unknown
  reset: (seed: number) => void
  teleport: (x: number, y: number) => void
  pause: () => void
  hidden?: () => void
  extensions?: Record<string, unknown>
}

export const params = new URLSearchParams(location.search)
export const testing = params.get('test') === '1'
export function run(session: Session) {
  const clock = accumulator(session.hz)
  let last = 0, paused = false, stopped = false, pauseHeld = false, frame = 0
  let lastStepMs = 0
  const frames: [number, number][] = []
  const advance = (command: Command) => {
    const start = performance.now()
    session.tick(command)
    lastStepMs += (performance.now() - start - lastStepMs) * .05
  }
  let resolve!: () => void
  const ready = new Promise<void>(done => { resolve = done })
  const draw = (alpha: number, dt: number) => {
    session.render(alpha, dt)
    if (session.canvas.dataset.ready !== '1') { session.canvas.dataset.ready = '1'; resolve() }
  }
  const visibility = () => {
    clock.clear()
    last = 0
    session.input.clear()
    if (document.hidden) session.hidden?.()
  }
  document.addEventListener('visibilitychange', visibility)
  const frameStats = () => ({
    ...session.stats(), stepMs: lastStepMs,
    frameMs: frames.reduce((sum, p) => sum + p[1], 0) / Math.max(1, frames.length),
    worstMs: frames.reduce((max, p) => Math.max(max, p[1]), 0),
  })
  function animate(now: number) {
    if (stopped) return
    frame = requestAnimationFrame(animate)
    if (document.hidden || testing || paused) { last = 0; return }
    const dt = last === 0 ? 0 : (now - last) / 1000
    last = now
    frames.push([now, dt * 1000])
    while (frames[0] && now - frames[0][0] > 5000) frames.shift()
    const alpha = clock.advance(dt, () => {
      if (paused) return
      const cmd = session.input.sample()
      if (cmd.pause && !pauseHeld) session.pause()
      pauseHeld = cmd.pause
      if (!paused) advance(cmd)
    })
    draw(alpha, dt)
  }
  if (testing || import.meta.env.DEV) {
    let seed = 1, command = idle()
    const step = (ticks: number) => {
      for (let n = 0; n < ticks; n++) advance(command)
      draw(1, 0)
    }
    const reset = () => { command = idle(); session.reset(seed); clock.clear(); draw(1, 0) }
    const hook = {
      game: session.game, ready, seed(n: number) { seed = n >>> 0; reset() }, reset, step,
      setInput(partial: Partial<Command>) { Object.assign(command, partial) },
      press(key: Action, ticks = 1) { command[key] = true; step(ticks); command[key] = false },
      teleport(x: number, y: number) { session.teleport(x, y); draw(1, 0) },
      state: () => structuredClone(session.state()), stats: frameStats,
      hash: () => hash((session.world ?? session.state)()), ...session.extensions,
    }
    Object.assign(window, { __lob: hook })
  }
  draw(1, 0)
  if (!testing) frame = requestAnimationFrame(animate)
  return {
    stats: frameStats,
    pause(value: boolean) {
      paused = value
      last = 0
      session.input.clear()
      session.input.enabled = !paused
      clock.clear()
    },
    destroy() {
      stopped = true
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
      session.input.destroy()
      Reflect.deleteProperty(window, '__lob')
    },
  }
}
