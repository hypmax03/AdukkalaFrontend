import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const devProxyTarget = process.env.VITE_DEV_PROXY_TARGET || 'http://127.0.0.1:5000';

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: {
    proxy: {
      '/api': {
        target: devProxyTarget,
        changeOrigin: true
      },
      '/socket.io': {
        target: devProxyTarget,
        ws: true,
        changeOrigin: true
      }
    }
  },
  preview: {
    proxy: {
      '/api': {
        target: devProxyTarget,
        changeOrigin: true
      },
      '/socket.io': {
        target: devProxyTarget,
        ws: true,
        changeOrigin: true
      }
    }
  }
});
