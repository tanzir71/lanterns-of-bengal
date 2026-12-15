import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir:'./tests/e2e',
  testMatch:'**/*.smoke.mjs',
  workers:1,
  use: {
    baseURL:'http://127.0.0.1:4198',
    viewport:{width:844,height:390},
    launchOptions:{args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']},
  },
  webServer:{command:'node tests/e2e/serve.mjs',url:'http://127.0.0.1:4198/preview/',reuseExistingServer:false},
})
