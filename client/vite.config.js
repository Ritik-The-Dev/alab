import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development, `/api` requests from the browser are proxied to the Express
// server so there are no cross-origin issues and no API URL is needed in .env.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
