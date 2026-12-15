import { createStore, get, set } from 'idb-keyval'

declare const __BUILD_ID__: string
export const build = __BUILD_ID__
type Prefix = 'lob-sc' | 'lob-ow' | 'lob-shared'
export function readSetting<T extends object>(prefix: Prefix, defaults: T): T {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(prefix + '-settings') ?? '{}') } }
  catch { return { ...defaults } }
}
export function settings(prefix: Prefix, data: object) {
  try { localStorage.setItem(prefix + '-settings', JSON.stringify({ ...readSetting(prefix, {}), ...data })) }
  catch { /* private browsing may disable storage */ }
}
export function download(value: unknown, filename: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

type Save<T> = { schema: number, game: Prefix, savedAt: number, build: string, world: T }
export function saves<T>(game: 'lob-sc' | 'lob-ow', schema: number, migrate: (data: unknown, version: number) => T) {
  const store = createStore(game + '-saves', 'slots')
  const snapshot = (world: T): Save<T> => ({ schema, game, savedAt: Date.now(), build, world: structuredClone(world) })
  function load(data: Save<unknown>) {
    if (!data || data.game !== game || !Number.isInteger(data.schema) || data.schema > schema || data.schema < 1) throw Error('save')
    return migrate(data.world, data.schema)
  }
  return {
    async write(world: T, slot = 0) {
      const data = snapshot(world)
      try { await set(slot, data, store) }
      catch { localStorage.setItem(game + '-slot-' + slot, JSON.stringify(data)) }
    },
    async read(slot = 0) {
      const current = await get<Save<T>>(slot, store).catch(() => undefined)
      let fallback: Save<T> | undefined
      try { fallback = JSON.parse(localStorage.getItem(game + '-slot-' + slot) ?? 'null') } catch { /* use IDB */ }
      const data = (fallback?.savedAt ?? 0) > (current?.savedAt ?? 0) ? fallback : current
      return data && load(data)
    },
    export(world: T) { download(snapshot(world), game + '-save.json') },
    async import(file: File) { return load(JSON.parse(await file.text())) },
  }
}
