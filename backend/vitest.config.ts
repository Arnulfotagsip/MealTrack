import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["tests/**/*.test.ts"], sequence: { concurrent: true }, maxConcurrency: 6, testTimeout: 30_000, hookTimeout: 30_000 },
});
