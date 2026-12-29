import { describe, expect, it } from 'vitest'
import { SALAS } from '../src/dados/salas'
import type { Sala } from '../src/dados/tipos'
import { calcularPlanta, ocupacao, SALA } from '../src/planta/planta'

const comuns = SALAS.filter((s) => s.tipo === 'comum')
const projeto = (i: number, postos: number): Sala => ({
  id: `p${i}`, nome: `Projeto ${i}`, descricao: '', tipo: 'projeto', situacao: 'pronta', cor: '#ffffff',
  postos: Array.from({ length: postos }, (_, k) => `Posto ${k}`), objetos: [],
})
type Caixa = [number, number, number, number]
const bate = (a: Caixa, b: Caixa) => a[0] < b[2] - 1e-3 && b[0] < a[2] - 1e-3 && a[1] < b[3] - 1e-3 && b[1] < a[3] - 1e-3

function conferir(salas: Sala[]) {
  const p = calcularPlanta(salas)
  const caixas = p.salas.map((s): Caixa => [s.x - 3, s.z - 3, s.x + 3, s.z + 3])
  caixas.forEach((a, i) => caixas.slice(i + 1).forEach((b) => expect(bate(a, b)).toBe(false)))
  for (const s of p.salas) {
    expect(Math.abs(s.porta[1])).toBeCloseTo(1.5)
    const chao: [string, Caixa][] = []
    for (const m of s.moveis) {
      const c = ocupacao(m)
      const nome = `${s.sala.id}/${m.modelo}`
      expect(c[0], nome).toBeGreaterThanOrEqual(s.x - SALA / 2 + 0.05)
      expect(c[2], nome).toBeLessThanOrEqual(s.x + SALA / 2 - 0.05)
      expect(c[1], nome).toBeGreaterThanOrEqual(s.z - SALA / 2 + 0.05)
      expect(c[3], nome).toBeLessThanOrEqual(s.z + SALA / 2 - 0.05)
      if (m.pos[1] === 0) chao.push([nome, c])
    }
    chao.forEach(([n, a], i) => chao.slice(i + 1).forEach(([o, b]) => expect(bate(a, b), `${n} bate em ${o}`).toBe(false)))
  }
  const enderecos = p.salas.flatMap((s) => s.postos.map((x) => x.endereco))
  expect(new Set(enderecos).size).toBe(enderecos.length)
  return p
}

describe('planta', () => {
  it('o escritório de verdade tem 13 salas e uma vaga', () => {
    const p = conferir(SALAS)
    expect(p.salas).toHaveLength(13)
    expect(p.vagas).toHaveLength(1)
    expect(p.largura).toBe(42)
    expect(p.salas.find((s) => s.sala.id === 'postagem')!.postos.map((x) => x.endereco)).toEqual(['fila', 'youtube', 'instagram', 'facebook', 'tiktok'].map((m) => `postagem/${m}`))
    expect(p.salas.find((s) => s.sala.id === 'videos')!.postos[0]!.endereco).toBe('videos/roteiro')
  })

  it('funciona com 1 a 20 projetos e 1 a 6 postos', () => {
    for (let n = 1; n <= 20; n++)
      for (let k = 1; k <= 6; k++) conferir([...comuns, ...Array.from({ length: n }, (_, i) => projeto(i, k))])
  }, 20_000) // são 120 plantas; com o computador ocupado passa dos 5 s padrão

  it('sala nova não move as que já existem', () => {
    let salas = [...SALAS]
    for (let i = 0; i < 12; i++) {
      const antes = calcularPlanta(salas).salas.map((s) => [s.sala.id, s.x, s.z])
      salas = [...salas, projeto(i, 4)]
      expect(calcularPlanta(salas).salas.map((s) => [s.sala.id, s.x, s.z])).toEqual(expect.arrayContaining(antes))
    }
  })

  it('explica o erro quando a lista está errada', () => {
    expect(() => calcularPlanta([projeto(1, 7)])).toThrow(/Projeto 1.*1 a 6 postos/)
    expect(() => calcularPlanta([projeto(1, 0)])).toThrow(/Projeto 1.*1 a 6 postos/)
    expect(() => calcularPlanta([projeto(1, 2), projeto(1, 2)])).toThrow(/"p1".*repetido/)
    expect(() => calcularPlanta([{ ...projeto(1, 2), postos: ['Áudio', 'audio'] }])).toThrow(/Projeto 1.*repetido/)
  })
})
