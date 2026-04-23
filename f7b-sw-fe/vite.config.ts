import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig({
  plugins: [svelte(), basicSsl()],
  server: {
    https: true,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true,
      },
      '/subscribe': { target: 'http://localhost:3001', changeOrigin: true },
      '/unsubscribe': { target: 'http://localhost:3001', changeOrigin: true },
      '/vapid-public': { target: 'http://localhost:3001', changeOrigin: true },
      '/snooze': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
})
