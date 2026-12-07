import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/setup/global-setup.ts'],
    setupFiles: ['./test/setup/worker-setup.ts'],
    // Todos los e2e comparten la base de tests: se corren de a un archivo por vez.
    fileParallelism: false,
  },
});
