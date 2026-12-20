import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');

  return {
    plugins: [react()],
    // amazon-cognito-identity-js pulls in the browser `buffer` shim, which expects `global`.
    define: {
      global: 'globalThis',
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      strictPort: false,
      proxy: apiBaseUrl
        ? {
            '/aws-api': {
              target: apiBaseUrl,
              changeOrigin: true,
              rewrite: (p) => p.replace(/^\/aws-api/, ''),
            },
          }
        : undefined,
    },
    preview: {
      port: 4173,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
