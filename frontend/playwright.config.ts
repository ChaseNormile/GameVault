import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:15173';
const backend = 'http://127.0.0.1:18080';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 45000,
  use: { baseURL, actionTimeout: 7000, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chromium' } },
  ],
  webServer: [
    {
      command: './mvnw spring-boot:test-run -Dspring-boot.run.main-class=com.gamevault.vault.BrowserTestApplication -Dspring-boot.run.arguments=--server.port=18080',
      cwd: '../backend',
      url: `${backend}/api/ready`,
      timeout: 150000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 15173 --mode e2e',
      url: baseURL,
      env: { VITE_API_BASE_URL: '', GAMEVAULT_PROXY_TARGET: backend },
      timeout: 30000,
    },
  ],
});
