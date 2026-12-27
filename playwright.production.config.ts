import { defineConfig } from '@playwright/test'
import local from './playwright.config'

export default defineConfig({
  ...local,
  webServer: undefined,
  testMatch: '**/*.smoke.ts',
  retries: 1,
  use: {
    ...local.use,
    baseURL: 'https://rachaphol.vercel.app',
    serviceWorkers: 'block',
  },
})
