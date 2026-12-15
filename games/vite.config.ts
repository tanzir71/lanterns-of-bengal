import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { APP_DIR, computeSourceHash, gamesRoot } from './tools/site-lib.mjs'

export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(computeSourceHash().slice(0, 7)) },
  build: {
    assetsDir: APP_DIR,
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: {
        scroller: resolve(gamesRoot, 'scroller/index.html'),
        openworld: resolve(gamesRoot, 'openworld/index.html'),
        typography: resolve(gamesRoot, 'src/engine/platform/typography.css'),
      },
      output: {
        codeSplitting: {
          groups: [{ name: 'three', test: /[/\\]node_modules[/\\]three[/\\]/ }],
        },
      },
    },
  },
})
