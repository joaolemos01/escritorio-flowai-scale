import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // `vite build --mode site`: versão que mora em /escritorio dentro do site
  base: mode === 'site' ? '/escritorio/' : './',
  define: { 'import.meta.env.VITE_VOLTAR': JSON.stringify(mode === 'site' ? '/#escritorio' : '') },
  server: { host: '127.0.0.1', port: 5190 },
  build: { chunkSizeWarningLimit: 1600 },
  test: { include: ['testes/**/*.test.ts'] },
}))
