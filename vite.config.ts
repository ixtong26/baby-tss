import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

declare const process: { env: Record<string, string | undefined> }

const authTarget = `http://127.0.0.1:${process.env.AUTH_PORT || 8787}`

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    proxy: { '/api': authTarget },
  },
  preview: {
    host: '127.0.0.1',
    proxy: { '/api': authTarget },
  },
})
