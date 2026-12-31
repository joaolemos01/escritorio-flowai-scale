import { describe, expect, it } from 'vitest'
import { SALAS } from '../src/dados/salas'
import { criarMapa } from '../src/planta/caminho'
import { calcularPlanta, type Ponto } from '../src/planta/planta'
import { entrada, paradas } from '../src/planta/pontos'
import { decidir } from '../src/vida/joao'
import { colocar, sentar } from '../src/vida/lugares'
import type { Pessoa } from '../src/vida/tipos'

const planta = calcularPlanta(SALAS), mapa = criarMapa(planta), livres = paradas(planta), porta = entrada(planta)
let semente = 42
const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }
const dist = (a: Ponto, b: Ponto) => Math.hypot(a[0] - b[0], a[1] - b[1])
const p = (id: string, mais: Partial<Pessoa> = {}): Pessoa => ({ id, agent: 'pessoa-1', project: 'videos', status: 'typing', task: 'x', since: 0, ...mais })

/** O meio do caminho nunca pisa em móvel nem parede; só as pontas podem estar numa cadeira. */
function conferir(r: Ponto[]) {
  for (let i = 1; i + 2 < r.length; i++) {
    const [a, b] = [r[i]!, r[i + 1]!], n = Math.ceil(dist(a, b) / 0.1)
    for (let k = 0; k <= n; k++) expect(mapa.livre([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])).toBe(true)
  }
}
const pontos: [string, Ponto][] = [
  ...planta.salas.flatMap((s) => s.postos.map((q): [string, Ponto] => [q.endereco, q.assento])),
  ...livres.map((l): [string, Ponto] => [l.id, l.pos]), ['elevador', porta],
]

describe('caminhos', () => {
  it('toda cadeira, parada e o elevador ficam a menos de 1 metro de chão livre', () => {
    for (const [nome, q] of pontos) expect(dist(q, mapa.perto(q)), nome).toBeLessThan(1)
    for (const s of planta.salas) expect(mapa.livre(s.porta), s.sala.id).toBe(true)
  })
  it('200 trajetos sorteados não atravessam nada', () => {
    const t = performance.now()
    for (let i = 0; i < 200; i++) {
      const a = pontos[Math.floor(sorte() * pontos.length)]![1], b = pontos[Math.floor(sorte() * pontos.length)]![1], r = mapa.rota(a, b)
      expect(dist(r[0]!, a)).toBeLessThan(0.03); expect(dist(r.at(-1)!, b)).toBeLessThan(0.03)
      conferir(r)
    }
    expect((performance.now() - t) / 200).toBeLessThan(60)
  })
})

describe('áreas comuns', () => {
  it('as paradas começam pelos jogos e quem está em pé tem chão', () => {
    expect(livres[0]!.sala).toBe('jogos')
    expect(new Set(livres.map((l) => l.sala))).toEqual(new Set(['jogos', 'lounge', 'copa']))
    for (const l of livres) if (l.pose !== 'sentado') expect(dist(l.pos, mapa.perto(l.pos)), l.id).toBeLessThan(0.35)
  })
  it('na sinuca há onde o baixinho subir, dentro do tampo', () => {
    const s = planta.salas.find((x) => x.sala.id === 'jogos')!, m = s.moveis.find((x) => x.modelo === 'sinuca')!, comApoio = livres.filter((l) => l.apoio)
    expect(comApoio).toHaveLength(3)
    for (const l of comApoio) expect(dist([l.pos[0] + Math.sin(l.giro) * l.apoio!.frente, l.pos[1] + Math.cos(l.giro) * l.apoio!.frente], [m.pos[0], m.pos[2]]), l.id).toBeLessThan(0.8)
  })
  it('quem termina espera 8 s na mesa, depois vai para a pausa, e volta quando recebe tarefa', () => {
    const parado = [p('a', { status: 'idle', since: 100, post: 'audio' })]
    const m1 = sentar(parado, planta, new Map(), livres, 105)
    expect(m1.get('a')).toBe('videos/audio')
    const m2 = sentar(parado, planta, m1, livres, 109)
    expect(colocar(parado, planta, m2, livres)[0]!.sala).toBe('jogos')
    expect(sentar(parado, planta, m2, livres, 200).get('a')).toBe(m2.get('a'))
    expect(sentar([p('a', { post: 'audio' })], planta, m2, livres, 201).get('a')).toBe('videos/audio')
  })
  it('60 pessoas paradas não dividem lugar', () => {
    const g = Array.from({ length: 60 }, (_, i) => p(`p${i}`, { status: 'idle' })), m = sentar(g, planta, new Map(), livres, 1000)
    expect(new Set(m.values()).size).toBe(m.size)
    expect(m.size).toBeGreaterThan(livres.length)
  })
})

describe('João', () => {
  const cena = (g: Pessoa[]) => colocar(g, planta, sentar(g, planta, new Map(), livres, 1000), livres)
  const muitas = (g: Pessoa[], ultimo: string | null) => Array.from({ length: 200 }, () => decidir({ gente: cena(g), planta, livres, mapa, ultimo, sorte }))
  it('quem espera por ele vem primeiro', () => {
    for (const d of muitas([p('a'), p('w', { status: 'waiting' }), p('b')], 'a')) expect(d).toMatchObject({ alvo: 'w', fala: 'Atendendo' })
  })
  it('visita quem trabalha, sem repetir, sempre em chão livre', () => {
    const d = muitas([p('a'), p('b'), p('c', { project: 'sites' })], 'a')
    expect(new Set(d.map((x) => x.alvo))).toEqual(new Set(['b', 'c']))
    for (const x of d) expect(mapa.livre(x.pos)).toBe(true)
  })
  it('vai aos jogos quando há alguém lá, e não fica em cima de ninguém', () => {
    const g = [p('a'), p('i', { status: 'idle' })], d = muitas(g, 'a').filter((x) => x.fala === 'Jogando com a equipe')
    expect(d.length).toBeGreaterThan(40)
    const i = cena(g).find((x) => x.id === 'i')!
    for (const x of d) expect(dist(x.pos, i.pos)).toBeGreaterThan(0.4)
  })
  it('com o escritório vazio, passeia e descansa bastante entre uma volta e outra', () => {
    for (const d of muitas([], 'copa')) { expect(d.alvo).not.toBe('copa'); expect(d.dura).toBeGreaterThan(20) }
  })
})
