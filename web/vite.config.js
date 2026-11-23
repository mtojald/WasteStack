import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Front do WasteStack. Em desenvolvimento (npm run dev, porta 5173) as chamadas /api vão para o FastAPI local
// (python -m app.servidor, porta 8156). Em produção o FastAPI serve a pasta dist/ que o "npm run build" gera.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://127.0.0.1:8156' }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true
  }
});
