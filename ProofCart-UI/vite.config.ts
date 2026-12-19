import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'proofcart-dev-entry',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === '/' || req.url === '/index.html') {
            req.url = '/dev.html';
          }
          next();
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production'),
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsDir: 'assets',
    rollupOptions: {
      input: path.resolve(__dirname, 'src/main.tsx'),
      output: {
        format: 'iife',
        name: 'ProofCartApp',
        entryFileNames: 'assets/app.js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'assets/app.css';
          }
          return 'assets/[name][extname]';
        },
        inlineDynamicImports: true,
      },
    },
  },
  server: {
    port: 5175,
    host: '127.0.0.1',
    proxy: {
      '/api/check-product': {
        target: 'https://shravil.app.n8n.cloud',
        changeOrigin: true,
        rewrite: () => '/webhook/check-product',
        timeout: 180000,
        proxyTimeout: 180000,
      },
    },
    watch: {
      ignored: [
        '**/public/images/production/**',
        '**/background image for scrolling/**',
        '**/dist/**',
      ],
    },
  },
  preview: {
    port: 4175,
    host: '127.0.0.1',
    proxy: {
      '/api/check-product': {
        target: 'https://shravil.app.n8n.cloud',
        changeOrigin: true,
        rewrite: () => '/webhook/check-product',
        timeout: 180000,
        proxyTimeout: 180000,
      },
    },
  },
});
