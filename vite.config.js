import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: { hub: resolve('index.html'), servicesExplorer: resolve('services-explorer.html') }
    }
  }
});
