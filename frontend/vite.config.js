import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/auth': 'http://localhost:4000',
      '/admin': 'http://localhost:4000',
      '/registrar': 'http://localhost:4000',
      '/citizen': 'http://localhost:4000',
      '/public': 'http://localhost:4000',
      '/health': 'http://localhost:4000',
    },
  },
});
