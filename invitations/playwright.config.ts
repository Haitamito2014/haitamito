import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const url = process.env.E2E_DATABASE_URL ?? "postgresql://invitations:dev@localhost:5432/invitations_e2e_test";
if (!new URL(url).pathname.endsWith("_test")) throw new Error("La base de test doit finir par « _test »");

/** Nécessite « npm run build » avant. */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  retries: 0,
  workers: 3,
  fullyParallel: true,
  reporter: "list",
  use: {
    ...devices["Pixel 7"], baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: `npx prisma migrate deploy && npx tsx scripts/seed.ts && npm start`,
    url: `http://localhost:${PORT}/api/health`, reuseExistingServer: false, timeout: 60_000,
    env: {
      PORT: String(PORT), DATABASE_URL: url, APP_URL: `http://localhost:${PORT}`, APP_SECRET: "test-secret-test-secret-test-secret-test",
      ADMIN_EMAIL: "admin@example.test", ADMIN_PASSWORD: "motdepasse-test-123", STORAGE_DIR: path.resolve("test-results/storage"),
    },
  },
});
