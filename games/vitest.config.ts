import { configDefaults, defineConfig } from 'vitest/config'

// Scratch checkouts used to verify a clean build can contain their own tests.
export default defineConfig({
  test: { exclude: [...configDefaults.exclude, 'tmp/**'] },
})
