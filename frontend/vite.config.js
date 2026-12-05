import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Port 5173 matches FRONTEND_ORIGIN in the backend .env.
// The proxy keeps the session cookie same-origin, so no CORS/cookie headaches in dev.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true }
    }
  }
});
