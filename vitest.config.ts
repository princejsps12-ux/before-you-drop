import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.test.ts', 'apps/*/test/**/*.test.ts'],
    coverage: {
      include: ['packages/engine/src/**/*.ts', 'packages/panel/src/view.ts', 'apps/web/src/server/**/*.ts', 'apps/web/src/lib/steps.ts'],
      thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
    },
  },
});
