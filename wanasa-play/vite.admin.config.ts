import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: 'admin',
  // The panel can be at the root of its own port, or in a folder of the app.
  base: './',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../dist-admin', emptyOutDir: true },
  server: { port: 5174, proxy: { '/api': 'http://127.0.0.1:2568' } },
})
