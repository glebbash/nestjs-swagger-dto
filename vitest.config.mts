import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    coverage: {
      include: ['src/**/*.ts'],
      reporter: ['text', 'lcov'],
      reportsDirectory: '.coverage',
      thresholds: { 100: true },
    },
  },
});
