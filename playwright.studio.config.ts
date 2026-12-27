import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

const port = 3311
const baseURL = 'http://127.0.0.1:' + port
if (!process.env.STUDIO_TEST_DIR) {
  process.env.STUDIO_TEST_DIR = mkdtempSync(join(tmpdir(), 'studio-playwright-'))
  process.env.STUDIO_TEST_OWNED = process.env.STUDIO_TEST_DIR
}
const directory = process.env.STUDIO_TEST_DIR

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.cms.ts',
  forbidOnly: true,
  workers: 1,
  reporter: 'list',
  timeout: 90_000,
  outputDir: 'test-results/studio',
  // Don't record credentials in traces or screenshots.
  use: { baseURL, reducedMotion: 'reduce', trace: 'off', screenshot: 'off', serviceWorkers: 'block' },
  webServer: {
    command: 'pnpm start --hostname 127.0.0.1 --port ' + port,
    url: baseURL + '/studio',
    reuseExistingServer: false,
    env: {
      VERCEL: '', VERCEL_ENV: '', BLOB_READ_WRITE_TOKEN: '', JOURNAL_STORE_DIR: directory,
      NEXT_TELEMETRY_DISABLED: '1',
    },
  },
})
