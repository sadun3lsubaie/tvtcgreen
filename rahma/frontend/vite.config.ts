import { defineConfig } from 'vite';
// The built files go to public/assets/world, so PHP serves them and the server does not need Node.
export default defineConfig({
  base: './',
  build: {
    outDir: '../public/assets/world', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 800, modulePreload: false,
    rollupOptions: { input: 'src/main.ts', output: { entryFileNames: 'main.js', chunkFileNames: '[name]-[hash].js' } },
  },
});
