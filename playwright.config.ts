import { defineConfig } from "@playwright/test";

const isCI = !!process.env.CI;

// Saved signed-in browser state (see `page.context().storageState()`). Specs
// tagged `@authenticated` need a real session and a reachable Synapse API, so
// they only run when this is provided
const authStorageState = process.env.E2E_STORAGE_STATE;

// In CI, use built app with HTTP; locally use dev server with HTTPS
const baseURL = isCI
  ? "http://localhost:3000"
  : (process.env.PLAYWRIGHT_TEST_BASE_URL ?? "https://localhost:3000");

/**
 * Playwright configuration.
 * @see https://playwright.dev/docs/test-configuration
 */
const playwrightConfig = defineConfig({
  testDir: "e2e",
  // Maximum single-test timeout (3 minutes)
  timeout: 180_000,
  expect: {
    timeout: 5_000,
  },
  // Run tests within the same file in parallel
  fullyParallel: true,
  // Test output reporter
  // Print failures inline in CI; the job does not shard, so there is no blob
  // report to merge
  reporter: isCI
    ? [["github"], ["list"]]
    : [["html", { outputFolder: "src/generated/test-report" }]],
  // Fail build in CI if `test.only` is left in source code
  forbidOnly: isCI,
  // Number of retry attempts on test failure
  retries: isCI ? 2 : 0,
  // Stop a broken run early instead of retrying every failure until the job
  // times out
  maxFailures: isCI ? 10 : undefined,
  // Use single worker to mitigate flakiness from parallel tests
  workers: 1,
  // Artifact output location (screenshots, videos, traces)
  outputDir: "src/generated/test-artifacts",
  // Run dev server before starting the tests
  webServer: {
    command: isCI ? "bun start" : "bun dev",
    url: baseURL,
    timeout: 120_000,
    // Do not use an existing server in CI
    reuseExistingServer: !isCI,
    // Ignore HTTPS errors for self-signed certificates
    ignoreHTTPSErrors: true,
  },
  projects: [
    {
      name: "public",
      grepInvert: /@authenticated/,
    },
    ...(authStorageState
      ? [
          {
            name: "authenticated",
            grep: /@authenticated/,
            use: { storageState: authStorageState },
          },
        ]
      : []),
  ],
  use: {
    headless: true,
    baseURL,
    // Retry a test with tracing if it is failing
    trace: "retry-with-trace",
    // Ignore HTTPS errors for self-signed certificates
    ignoreHTTPSErrors: true,
  },
});

export default playwrightConfig;
