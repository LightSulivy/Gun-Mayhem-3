import { defineConfig } from 'vite';

export default defineConfig({
  // Serveur de développement
  server: {
    port: 5173,
    open: true, // Ouvre le navigateur automatiquement
  },

  // Build de production
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
