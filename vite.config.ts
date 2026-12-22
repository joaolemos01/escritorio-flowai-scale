import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { host: '127.0.0.1', port: 5190 },
  build: { chunkSizeWarningLimit: 1600 },
  test: { include: ['testes/**/*.test.ts'] },
})
