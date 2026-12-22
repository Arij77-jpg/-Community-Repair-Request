import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Vite configuration for the Community Repair Requests frontend.
 * Proxies /community-repair/api to the local WildFly Jakarta EE server
 * when running alongside the backend (http://localhost:8080).
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/community-repair/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
