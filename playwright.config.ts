import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:4173/impostor/',
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
    locale: 'pt-BR',
  },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173/impostor/', reuseExistingServer: !process.env.CI },
})
