import { defineConfig } from "@playwright/test";

const existingServer = process.env.TALE_TEST_BASE_URL;
const baseURL = existingServer ?? "http://127.0.0.1:3174";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: {
    baseURL,
    channel: process.env.TALE_TEST_BROWSER_CHANNEL,
    reducedMotion: "reduce",
  },
  webServer: existingServer
    ? undefined
    : {
        command: "pnpm dev --hostname 127.0.0.1 --port 3174",
        url: baseURL,
        timeout: 120_000,
      },
});
