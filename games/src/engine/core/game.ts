export type GameId = 'scroller' | 'openworld'
export type Action = 'jump' | 'act' | 'use' | 'bell' | 'run' | 'pause' | 'drop'
export type Command = Record<Action, boolean> & { x: number, y: number }
export type Signal = { kind: string, x?: number, y?: number, value?: number }
export type Point = { x: number, y: number }
export const idle = (): Command => ({
  x: 0, y: 0, jump: false, act: false, use: false, bell: false, run: false, pause: false, drop: false,
})
export const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(x, high))
export const approach = (a: number, b: number, amount: number) => a + clamp(b - a, -amount, amount)
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function random(state: { rng: number }) {
  let n = state.rng || 0x9e3779b9
  n ^= n << 13
  n ^= n >>> 17
  n ^= n << 5
  state.rng = n >>> 0
  return state.rng / 4294967296
}

export function hash(value: unknown) {
  const data = JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]])) : v)
  let h = 2166136261
  for (let i = 0; i < data.length; i++) h = Math.imul(h ^ data.charCodeAt(i), 16777619)
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function accumulator(hz: 60 | 120) {
  let credit = 0
  return {
    advance(seconds: number, step: () => void) {
      credit += clamp(seconds, 0, .25) * hz
      const whole = Math.floor(credit + 1e-9)
      credit = Math.max(0, credit - whole)
      for (let n = 0; n < Math.min(whole, hz / 12); n++) step()
      return credit
    },
    clear() { credit = 0 },
  }
}
