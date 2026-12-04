import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    // In development, forward /api requests to the Express server so we avoid CORS issues.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
