import { readFileSync } from 'node:fs'
import { Object3D, Vector3, type Bone, type SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { beforeAll, describe, expect, it } from 'vitest'
import { atuar, criarAtor, MEDIDAS, type Ator } from '../src/cena/movimentos'
import { SALAS } from '../src/dados/salas'
import { criarMapa } from '../src/planta/caminho'
import { calcularPlanta } from '../src/planta/planta'
import { decidir, MOVIMENTOS, sentarNaGerencia, separarJoao, type Movimento } from '../src/vida/joao'
import { colocar, sentar } from '../src/vida/lugares'
import type { Pessoa } from '../src/vida/tipos'

const VOLTA = MEDIDAS.joao!.volta
type Gltf = Awaited<ReturnType<GLTFLoader['parseAsync']>>
let g: Gltf, ator: Ator, sola: [SkinnedMesh, number[]][]
const osso = (n: string) => g.scene.getObjectByName(n) as Bone
const onde = (n: string) => osso(n).getWorldPosition(new Vector3())
const dura = (n: string) => g.animations.find((a) => a.name === n)!.duration
/** Põe o corpo no instante t do movimento, sem mistura. */
function em(n: Movimento, t: number) {
  atuar(ator, n, 0, 0, true)
  const { acao } = ator.faixas.get(n)!
  acao.time = t; ator.mixer.update(0); g.scene.updateMatrixWorld(true)
}
const instantes = (n: string, passo = 0.25) => Array.from({ length: Math.ceil(dura(n) / passo) }, (_, i) => i * passo)

beforeAll(async () => {
  const b = readFileSync('public/pessoas/joao.glb')
  g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '')
  ator = criarAtor(g.scene, g.animations, VOLTA)
  sola = []
  g.scene.traverse((o) => {
    const m = o as SkinnedMesh
    if (!m.isSkinnedMesh) return
    const p = m.geometry.attributes.position!, usados = new Set(m.geometry.index!.array)
    sola.push([m, [...usados].filter((i) => p.getY(i) < 0.05)])
  })
})

describe('arquivo do João', () => {
  it('tem todos os movimentos, e todos mexem nos mesmos ossos', () => {
    expect(g.animations.map((a) => a.name).sort()).toEqual([...MOVIMENTOS].sort())
    // trilha faltando num deles deixaria o osso no meio do caminho durante a troca
    const trilhas = (i: number) => g.animations[i]!.tracks.map((t) => t.name).sort()
    for (let i = 1; i < g.animations.length; i++) expect(trilhas(i), g.animations[i]!.name).toEqual(trilhas(0))
  })
  it('os pés ficam no chão, sem afundar', () => {
    const v = new Vector3()
    for (const n of MOVIMENTOS) for (const t of instantes(n)) {
      em(n, t)
      let menor = Infinity
      for (const [m, ids] of sola) { m.skeleton.update(); for (const i of ids) menor = Math.min(menor, m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).y) }
      expect(menor, `${n} ${t}`).toBeGreaterThan(-0.012); expect(menor, `${n} ${t}`).toBeLessThan(0.012)
    }
  })
  it('andando, o pé apoiado acompanha o chão', () => {
    const N = 60, d = dura('Andando') / N
    for (const l of ['Left', 'Right']) {
      let apoiado = 0
      for (let i = 0; i < N; i++) {
        em('Andando', i * d); const a = onde(l + 'ToeBase'), pe = onde(l + 'Foot')
        em('Andando', (i + 1) * d - 1e-6); const b = onde(l + 'ToeBase')
        if (pe.y > 0.112 || a.y > 0.034 || b.y > 0.034) continue
        apoiado++
        expect(b.z - a.z, `${l} ${i}`).toBeCloseTo(-VOLTA / N, 2.5)
      }
      expect(apoiado).toBeGreaterThan(N * 0.25)
    }
  })
  it('caneca, controle e celular só aparecem no movimento deles', () => {
    const dono: Record<string, Movimento> = { Caneca: 'Cafe', Controle: 'Videogame', Celular: 'Celular' }
    for (const n of MOVIMENTOS) for (const [x, de] of Object.entries(dono)) {
      em(n, 1)
      expect(osso(x).scale.x, `${x} em ${n}`).toBeCloseTo(n === de ? 1 : 0, 2)
    }
  })
  it('digita em cima do teclado, sem entrar na mesa', () => {
    const { tampo, alcance } = MEDIDAS.joao!.mesa!
    for (const t of instantes('Computador')) {
      em('Computador', t)
      for (const l of ['Left', 'Right']) for (const d of ['Index3', 'Middle3', '']) expect(onde(`${l}Hand${d}`).y, `${l}${d} ${t}`).toBeGreaterThan(tampo + 0.02)
      expect(Math.abs(onde('LeftHandMiddle3').z - alcance), `${t}`).toBeLessThan(0.1)
    }
  })
  it('trocar no meio de outra troca não dá pulo', () => {
    const peso = () => [...ator.faixas.values()].reduce((s, f) => s + f.acao.getEffectiveWeight(), 0)
    em('Parado', 0)
    let andado = 0, antes = onde('RightHand')
    for (const [n, quadros] of [['Cafe', 6], ['Andando', 5], ['Fliperama', 7], ['Cafe', 4], ['Sentado', 30]] as const) for (let i = 0; i < quadros; i++) {
      atuar(ator, n, 1 / 30, andado += n === 'Andando' ? 0.035 : 0)
      g.scene.updateMatrixWorld(true)
      const agora = onde('RightHand')
      expect(peso()).toBeCloseTo(1, 6)
      expect(agora.distanceTo(antes), `${n} ${i}`).toBeLessThan(0.12)
      antes = agora
    }
    expect(ator.faixas.get('Sentado')!.acao.getEffectiveWeight()).toBe(1)
  })
})

describe('João ao lado da mesa', () => {
  it('em qualquer mesa, olha para o lado em que a pessoa está', () => {
    const planta = calcularPlanta(SALAS), mapa = criarMapa(planta), eixo = new Object3D()
    const lado = (n: Movimento) => { em(n, 4); return Math.sign(new Vector3(0, 0, 1).transformDirection(osso('Head').matrixWorld).x) }
    const olha = { 'Ajudando': lado('Ajudando'), 'Ajudando do outro lado': lado('Ajudando do outro lado') }
    expect(olha).toEqual({ 'Ajudando': 1, 'Ajudando do outro lado': -1 })
    const vistos = new Set<string>()
    for (const s of planta.salas) if (s.sala.situacao === 'pronta') for (const posto of s.postos) {
      const gente = colocar([{ id: 'a', agent: 'pessoa-1', project: s.sala.id, status: 'typing', task: 'x', since: 0 }], planta, new Map([['a', posto.endereco]]))
      const d = decidir({ gente, planta, livres: [], mapa, ultimo: null, sorte: () => 0.1 })
      eixo.position.set(d.pos[0], 0, d.pos[1]); eixo.rotation.y = d.giro; eixo.updateMatrixWorld()
      const pessoa = eixo.worldToLocal(new Vector3(gente[0]!.pos[0], 0, gente[0]!.pos[1]))
      expect(olha[d.movimento as 'Ajudando'], posto.endereco).toBe(Math.sign(pessoa.x))
      vistos.add(d.movimento)
    }
    expect(vistos.size).toBe(2)
  })
})

describe('João na gerência', () => {
  const planta = calcularPlanta(SALAS)
  const eu = (status: Pessoa['status']): Pessoa => ({ id: 'servidor-gerencia', name: 'João', agent: 'pessoa-1', project: 'whatsapp', post: 'gerencia', status, task: 'Lendo as conversas do dia', since: 0 })
  const outro: Pessoa = { id: 'x', name: 'Naldo', agent: 'pessoa-5', project: 'whatsapp', post: 'primeiro-contato', status: 'typing', task: 'x', since: 0 }
  const na = (l: Pessoa[]) => colocar(l, planta, sentar(l, planta, new Map(), [], 100))

  it('o corpo dele é um só: sai da lista dos outros e vai para a mesa', () => {
    const { mesa, gente } = separarJoao(na([eu('typing'), outro]))
    expect(gente.map((p) => p.name)).toEqual(['Naldo'])
    const d = sentarNaGerencia(mesa!)
    expect(d).toMatchObject({ pos: mesa!.pos, giro: mesa!.giro, movimento: 'Computador', fala: 'Lendo as conversas do dia', mesa: { tampo: 0.75 } })
    expect(d.mesa!.alcance).toBeCloseTo(0.6, 2)
    expect(mesa!.posto?.endereco).toBe('whatsapp/gerencia')
  })
  it('sem relatório para fazer, ele circula', () => {
    expect(separarJoao(na([eu('idle'), outro]))).toMatchObject({ mesa: undefined, gente: [{ name: 'Naldo' }] })
    expect(separarJoao(na([outro])).mesa).toBeUndefined()
  })
})
