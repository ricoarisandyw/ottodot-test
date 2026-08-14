import { defineConfig } from 'vitest/config';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    include: ['src/__tests__/**/*.test.ts'],
    fileParallelism: false,
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'json', 'html'],
      include: ['src/server/routers/**/*.ts', 'src/server/openapi/**/*.ts'],
      exclude: ['src/__tests__/**', '**/*.d.ts', 'node_modules/**'],
    },
    server: {
      deps: {
        inline: ['next-auth', 'next'],
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'next/server': 'next/server.js',
    },
  },
});
