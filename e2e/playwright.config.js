// Adaptability (ISO/IEC 25010:2023, Flexibility -> Adaptability)
// Tas pats funkcinių E2E testų rinkinys vykdomas trijuose naršyklių varikliuose
// be jokių programos kodo pakeitimų. Kriterijus: 100 % testų praeina visose naršyklėse.
import { defineConfig, devices } from '@playwright/test'

const RESULTS_DIR = '../quality/results/kd2/adaptability'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: `${RESULTS_DIR}/test-artifacts`,
  reporter: [
    ['list'],
    ['html', { outputFolder: `${RESULTS_DIR}/html-report`, open: 'never' }],
    ['json', { outputFile: `${RESULTS_DIR}/results.json` }],
  ],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Production build: serveris (API, :3000) + `vite build && vite preview` (:4173)
  webServer: [
    {
      command: 'npm start',
      cwd: '../server',
      port: 3000,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npm run build && npx vite preview --port 4173 --strictPort',
      cwd: '../client',
      port: 4173,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
})
