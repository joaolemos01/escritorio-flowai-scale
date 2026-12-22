import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { MODELOS } from '../src/dados/modelos'

it('toda peça tem arquivo e crédito, e todo arquivo está na lista', () => {
  const creditos = readFileSync('CREDITOS.md', 'utf8')
  for (const p of Object.values(MODELOS)) {
    expect(existsSync(`public/${p.arquivo}`), p.arquivo).toBe(true)
    expect(p.credito).toMatch(/by Polyfork \(https:\/\/polyfork\.dev\/asset\/.+\), CC BY 4\.0$/)
    expect(creditos).toContain(p.credito)
    expect(Math.min(...p.tamanho)).toBeGreaterThan(0)
  }
  expect(readdirSync('public/modelos').length).toBe(Object.keys(MODELOS).length)
  expect(Object.keys(MODELOS).length).toBe(69)
})
