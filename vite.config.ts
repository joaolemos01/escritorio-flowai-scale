import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

// marca de cada personagem, que muda com o arquivo: quem já visitou o site não fica com o antigo guardado no navegador
const pasta = new URL('public/pessoas/', import.meta.url)
const marcas = Object.fromEntries(readdirSync(pasta).map((f) => [f.replace('.glb', ''), createHash('sha256').update(readFileSync(new URL(f, pasta))).digest('hex').slice(0, 8)]))

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // `vite build --mode site`: versão que mora em /escritorio dentro do site
  base: mode === 'site' ? '/escritorio/' : './',
  define: { 'import.meta.env.VITE_VOLTAR': JSON.stringify(mode === 'site' ? '/#escritorio' : ''), 'import.meta.env.VITE_PESSOAS': JSON.stringify(marcas) },
  server: { host: '127.0.0.1', port: 5190 },
  build: { chunkSizeWarningLimit: 1600 },
  test: { include: ['testes/**/*.test.ts'] },
}))
