import { readFileSync, readdirSync } from 'node:fs'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { describe, expect, it } from 'vitest'
import { aproximar, lerCorpo, posar } from '../src/cena/poses'
import { SALAS } from '../src/dados/salas'
import { calcularPlanta } from '../src/planta/planta'
import { paradas } from '../src/planta/pontos'
import { colocar, sentar } from '../src/vida/lugares'
import { lerGente } from '../src/vida/ponte'
import { APARENCIAS, SITUACOES, type Pessoa } from '../src/vida/tipos'

const planta = calcularPlanta(SALAS)
const p = (id: string, mais: Partial<Pessoa> = {}): Pessoa => ({ id, agent: 'pessoa-1', project: 'videos', status: 'typing', task: 'x', since: 0, ...mais })

describe('lugares', () => {
  it('três sessões no mesmo projeto sentam em mesas diferentes, no posto do trabalho', () => {
    const m = sentar([p('a', { post: 'audio' }), p('b', { post: 'audio' }), p('c')], planta, new Map())
    expect(m.get('a')).toBe('videos/audio')
    expect(new Set(m.values()).size).toBe(3)
    expect([...m.values()].every((e) => e.startsWith('videos/'))).toBe(true)
  })
  it('ninguém é tirado da mesa por quem chega', () => {
    const antes = sentar([p('a', { post: 'audio' })], planta, new Map())
    const m = sentar([p('b', { post: 'audio' }), p('a', { post: 'audio' })], planta, antes)
    expect(m.get('a')).toBe('videos/audio')
  })
  it('quem muda de trabalho muda de mesa', () => {
    expect(sentar([p('a', { post: 'audio' })], planta, new Map([['a', 'videos/roteiro']])).get('a')).toBe('videos/audio')
  })
  it('excedente vai para a Equipe; projeto desconhecido também; quem não cabe não quebra nada', () => {
    const muitos = Array.from({ length: 30 }, (_, i) => p(`p${i}`))
    const m = sentar(muitos, planta, new Map())
    expect([...m.values()].filter((e) => e.startsWith('equipe/')).length).toBeGreaterThan(0)
    expect(new Set(m.values()).size).toBe(m.size)
    expect(colocar(muitos, planta, m)).toHaveLength(m.size)
    expect(sentar([p('z', { project: 'nao-existe' })], planta, new Map()).get('z')).toMatch(/^equipe\//)
  })
  it('sem posto certo, a etiqueta mostra o projeto, não o posto da mesa', () => {
    const g = [p('a', { project: 'equipe' }), p('b', { post: 'audio' })]
    const [a, b] = colocar(g, planta, sentar(g, planta, new Map()))
    expect(a!.titulo).toBe('Equipe compartilhada')
    expect(b!.titulo).toBe('Áudio')
  })
  it('quem tem nome aparece com ele, na mesa e na pausa', () => {
    const g = [p('a', { name: 'Edivaldo', post: 'cena-3d' }), p('b', { name: 'Robina', status: 'idle' })], livres = paradas(planta)
    expect(colocar(g, planta, sentar(g, planta, new Map(), livres, 100), livres).map((x) => x.titulo)).toEqual(['Edivaldo', 'Robina'])
  })
  it('o ajudante fica perto de quem o chamou', () => {
    const g = [p('a'), p('r', { agent: 'robo', boss: 'a' })]
    const [a, r] = colocar(g, planta, sentar(g, planta, new Map()))
    expect(Math.hypot(a!.pos[0] - r!.pos[0], a!.pos[1] - r!.pos[1])).toBeLessThan(1)
  })
})

describe('mensagens da ponte', () => {
  it('ignora o que não reconhece', () => {
    expect(lerGente('nada')).toEqual([])
    expect(lerGente('{"a":1}')).toEqual([])
    expect(lerGente(JSON.stringify([p('a'), null, p('b', { status: 'voando' as never }), p('c', { agent: '../x' as never }), p('d', { task: 'x'.repeat(200) }), p('e', { name: 'x'.repeat(21) })]))).toEqual([p('a')])
  })
})

describe('personagens', () => {
  it('há um arquivo para cada aparência', () => {
    expect(readdirSync('public/pessoas').sort()).toEqual([...APARENCIAS, 'joao', 'bel', 'kamaru', 'edivaldo', 'nilda', 'eli', 'zenildo', 'renata', 'robina', 'ervino', 'violeta', 'marina', 'buma', 'senvaldo', 'quiteria', 'chicao', 'naldo', 'filomena', 'tonho', 'mika', 'gogo', 'usagilda', 'kaka', 'chiquinha', 'claudin'].map((a) => `${a}.glb`).sort())
  })
  it.each(APARENCIAS)('%s: mãos e pés no lugar em todas as situações', async (nome) => {
    const b = readFileSync(`public/pessoas/${nome}.glb`)
    const { scene } = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '')
    const corpo = lerCorpo(scene), onde = (n: string) => corpo.ossos.get(n)!.getWorldPosition(new Vector3())
    for (const mesa of [{ tampo: 0.75, alcance: 0.6 }, { tampo: 0.72, alcance: 0.65 }]) for (const s of [...SITUACOES, 'andando', 'olhando', 'jogando', 'sentado'] as const) for (const t of [0, 0.3, 1.1, 7.7]) {
      const q = posar(corpo, s, t, mesa, t)
      for (const g of q.giros.values()) expect(g.toArray().every(Number.isFinite)).toBe(true)
      aproximar(corpo, q, 1); scene.updateMatrixWorld(true)
      for (const l of ['Left', 'Right']) {
        expect(onde(l + 'Foot').y).toBeGreaterThan(0.03); expect(onde(l + 'Foot').y).toBeLessThan(s === 'andando' ? 0.23 : 0.17)
        if (s === 'typing') { expect(onde(l + 'Hand').y).toBeGreaterThan(mesa.tampo + 0.03); expect(onde(l + 'Hand').z).toBeGreaterThan(mesa.alcance - 0.2) }
        if (s === 'typing' || s === 'thinking') expect(onde(l + 'Leg').y).toBeLessThan(mesa.tampo - 0.08)
      }
      if (s === 'waiting') expect(onde('RightHand').y).toBeGreaterThan(onde('Neck').y)
    }
  })
})
