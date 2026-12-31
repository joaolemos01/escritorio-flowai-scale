import { readFileSync } from 'node:fs'
import { Vector3, type Bone, type SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { beforeAll, describe, expect, it } from 'vitest'
import { atuar, criarAtor, MEDIDAS, type Ator } from '../src/cena/movimentos'
import { SALAS } from '../src/dados/salas'
import { calcularPlanta } from '../src/planta/planta'
import { corpoDe, DA_EQUIPE, gestoDe, naMesa } from '../src/vida/elenco'
import { colocar } from '../src/vida/lugares'
import { SITUACOES } from '../src/vida/tipos'

const planta = calcularPlanta(SALAS)
/** O Eli não senta: fica de cócoras em cima do assento, que tem 44 cm. */
const chaoDe = (arquivo: string, n: string) => (arquivo === 'eli' && ['Computador', 'Analisando', 'Esperando', 'Sentado'].includes(n) ? 0.44 : 0)

it('só quem é do elenco troca de corpo', () => {
  expect(corpoDe({ name: 'Bel' })).toBe('bel')
  expect(corpoDe({ name: 'Kamaru' })).toBe('kamaru')
  expect(corpoDe({ name: 'Edivaldo' })).toBe('edivaldo')
  expect(corpoDe({ name: 'Nilda' })).toBe('nilda')
  expect(corpoDe({ name: 'Eli' })).toBe('eli')
  expect(corpoDe({ name: 'Zenildo' })).toBe('zenildo')
  expect(corpoDe({ name: 'Renata' })).toBe('renata')
  expect(corpoDe({ name: 'Robina' })).toBe('robina')
  expect(corpoDe({ name: 'Ervino' })).toBe('ervino')
  expect(corpoDe({ name: 'Violeta' })).toBe('violeta')
  expect(corpoDe({ name: 'Marina' })).toBe('marina')
  expect(corpoDe({ name: 'Buma' })).toBe('buma')
  expect(corpoDe({ name: 'Senvaldo' })).toBe('senvaldo')
  expect(corpoDe({ name: 'Quitéria' })).toBe('quiteria')
  expect(corpoDe({ name: 'Chicão' })).toBe('chicao')
  expect(corpoDe({ name: 'Naldo' })).toBe('naldo')
  expect(corpoDe({ name: 'Filomena' })).toBe('filomena')
  expect(corpoDe({ name: 'Tonho' })).toBe('tonho')
  expect(corpoDe({ name: 'Mika' })).toBe('mika')
  expect(corpoDe({ name: 'Gogó' })).toBe('gogo')
  expect(corpoDe({ name: 'Usagilda' })).toBe('usagilda')
  expect(corpoDe({ name: 'Kaka' })).toBe('kaka')
  expect(corpoDe({ name: 'Chiquinha' })).toBe('chiquinha')
  expect(corpoDe({ name: 'Claudin' })).toBe('claudin')
  for (const p of [{}, { name: 'Naruto' }, { name: 'constructor' }]) expect(corpoDe(p)).toBeUndefined()
})

describe.each([['Bel', 'pessoa-4', 'qa', 'gerente'], ['Kamaru', 'pessoa-3', 'videos', 'montagem'], ['Edivaldo', 'pessoa-1', 'videos', 'cena-3d'], ['Nilda', 'pessoa-2', 'postagem', 'fila'], ['Eli', 'pessoa-3', 'equipe', 'pesquisa'], ['Zenildo', 'pessoa-5', 'videos', 'audio'], ['Renata', 'pessoa-6', 'qa', 'videos'], ['Robina', 'pessoa-2', 'videos', 'roteiro'],
  ['Ervino', 'pessoa-5', 'carrossel', 'pauta'], ['Violeta', 'pessoa-6', 'carrossel', 'texto'], ['Marina', 'pessoa-4', 'carrossel', 'capa'], ['Buma', 'pessoa-2', 'sites', 'busca'], ['Senvaldo', 'pessoa-1', 'sites', 'previa'], ['Quitéria', 'pessoa-6', 'sites', 'publicacao'], ['Chicão', 'pessoa-3', 'sites', 'manutencao'], ['Naldo', 'pessoa-5', 'whatsapp', 'primeiro-contato'], ['Filomena', 'pessoa-4', 'whatsapp', 'duvidas'], ['Tonho', 'pessoa-1', 'whatsapp', 'fechamento'],
  ['Mika', 'pessoa-2', 'whatsapp', 'pos-venda'], ['Gogó', 'pessoa-5', 'postagem', 'youtube'], ['Usagilda', 'pessoa-6', 'postagem', 'instagram'], ['Kaka', 'pessoa-1', 'postagem', 'facebook'], ['Chiquinha', 'pessoa-4', 'postagem', 'tiktok']] as const)('%s no escritório', (nome, agent, project, post) => {
  const arquivo = corpoDe({ name: nome })!, { volta, mesa } = MEDIDAS[arquivo]!
  let g: Awaited<ReturnType<GLTFLoader['parseAsync']>>, ator: Ator, sola: [SkinnedMesh, number[]][]
  const onde = (n: string) => (g.scene.getObjectByName(n) as Bone).getWorldPosition(new Vector3())
  const dura = (n: string) => g.animations.find((a) => a.name === n)!.duration
  function em(n: (typeof DA_EQUIPE)[number], t: number) {
    atuar(ator, n, 0, 0, true)
    ator.faixas.get(n)!.acao.time = t; ator.mixer.update(0); g.scene.updateMatrixWorld(true)
  }
  const instantes = (n: string) => Array.from({ length: Math.ceil(dura(n) / 0.25) }, (_, i) => i * 0.25)
  beforeAll(async () => {
    const b = readFileSync(`public/pessoas/${arquivo}.glb`)
    g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '')
    ator = criarAtor(g.scene, g.animations, volta)
    sola = []
    g.scene.traverse((o) => {
      const m = o as SkinnedMesh
      if (m.isSkinnedMesh) sola.push([m, [...new Set(m.geometry.index!.array)].filter((i) => m.geometry.attributes.position!.getY(i) < 0.05)])
    })
  })

  it('tem todos os movimentos, e todos mexem nos mesmos ossos', () => {
    expect(g.animations.map((a) => a.name).sort()).toEqual([...DA_EQUIPE].sort())
    const trilhas = g.animations.map((a) => a.tracks.map((t) => t.name).sort())
    for (const t of trilhas) expect(t).toEqual(trilhas[0])
  })
  it('os pés ficam no chão (ou no assento), sem afundar', () => {
    const v = new Vector3()
    for (const n of DA_EQUIPE) for (const t of instantes(n)) {
      em(n, t)
      let menor = Infinity
      for (const [m, ids] of sola) { m.skeleton.update(); for (const i of ids) menor = Math.min(menor, m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).y) }
      menor -= chaoDe(arquivo, n)
      expect(menor, `${n} ${t}`).toBeGreaterThan(-0.015); expect(menor, `${n} ${t}`).toBeLessThan(0.015)
    }
  })
  it('andando, o pé apoiado acompanha o chão', () => {
    const N = 60, d = dura('Andando') / N
    for (const l of ['Left', 'Right']) {
      em('Parado', 0); const chao = onde(l + 'ToeBase').y
      let apoiado = 0
      for (let i = 0; i < N; i++) {
        em('Andando', i * d); const a = onde(l + 'ToeBase')
        em('Andando', (i + 1) * d - 1e-6); const b = onde(l + 'ToeBase')
        if (Math.max(a.y, b.y) > chao + 0.002) continue
        apoiado++
        expect(b.z - a.z, `${l} ${i}`).toBeCloseTo(-volta / N, 2.5)
      }
      expect(apoiado).toBeGreaterThan(N * 0.25)
    }
  })
  it('digita em cima do teclado, sem entrar na mesa', () => {
    for (const t of instantes('Computador')) {
      em('Computador', t)
      for (const l of ['Left', 'Right']) for (const d of ['Index3', 'Middle3', '']) expect(onde(`${l}Hand${d}`).y, `${l}${d} ${t}`).toBeGreaterThan(mesa!.tampo + 0.02)
      expect(Math.abs(onde('LeftHandMiddle3').z - mesa!.alcance), `${t}`).toBeLessThan(0.1)
    }
  })
  it('a caneca só aparece no café', () => {
    for (const n of DA_EQUIPE) { em(n, 1); expect((g.scene.getObjectByName('Caneca') as Bone).scale.x, n).toBeCloseTo(n === 'Cafe' ? 1 : 0, 2) }
  })
  it('cada situação tem o seu movimento', () => {
    const gestos = SITUACOES.map((status) => {
      const [p] = colocar([{ id: 'a', agent, name: nome, project, status, task: 'x', since: 0 }], planta, new Map([['a', `${project}/${post}`]]))
      expect(mesa).toEqual(expect.objectContaining({ tampo: p!.tampo }))
      return gestoDe(p!)
    })
    expect(gestos).toEqual(['Computador', 'Analisando', 'Esperando', 'Chamando', 'Parado'])
    expect(gestos.map(naMesa)).toEqual([true, true, true, false, false])
    expect(gestoDe({ pose: 'idle', sala: 'copa' })).toBe('Cafe')
  })
})

describe('Claudin, que tem 30 cm e sobe nos móveis', () => {
  /** Altura de onde ele pisa, em cada movimento. */
  const PISO: Partial<Record<(typeof DA_EQUIPE)[number], number>> = { Computador: 0.75, Analisando: 0.75, Esperando: 0.782, Fliperama: 1.235, Sentado: 0.434, Cafe: 0.9 }
  let g: Awaited<ReturnType<GLTFLoader['parseAsync']>>, ator: Ator
  const v = new Vector3()
  /** Pontos da malha presos aos ossos pedidos, no instante t. */
  const pontos = (n: (typeof DA_EQUIPE)[number], t: number, dono: RegExp) => {
    atuar(ator, n, 0, 0, true); ator.faixas.get(n)!.acao.time = t; ator.mixer.update(0); g.scene.updateMatrixWorld(true)
    const r: Vector3[] = []
    g.scene.traverse((o) => {
      const m = o as SkinnedMesh
      if (!m.isSkinnedMesh) return
      m.skeleton.update()
      const juntas = m.geometry.attributes.skinIndex!
      for (let i = 0; i < juntas.count; i++) if (dono.test(m.skeleton.bones[juntas.getX(i)]!.name)) r.push(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).clone())
    })
    return r
  }
  beforeAll(async () => {
    const b = readFileSync('public/pessoas/claudin.glb')
    g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '')
    ator = criarAtor(g.scene, g.animations, MEDIDAS.claudin!.volta)
  })

  it('tem todos os movimentos, e todos mexem nos mesmos ossos', () => {
    expect(g.animations.map((a) => a.name).sort()).toEqual([...DA_EQUIPE].sort())
    const trilhas = g.animations.map((a) => a.tracks.map((t) => t.name).sort())
    for (const t of trilhas) expect(t).toEqual(trilhas[0])
  })
  it('pisa no chão ou em cima do móvel, sem afundar', () => {
    for (const n of DA_EQUIPE) for (let t = 0; t < g.animations.find((a) => a.name === n)!.duration; t += 0.5) {
      const alto = Math.min(...pontos(n, t, /^Perna/).map((p) => p.y)) - (PISO[n] ?? 0)
      expect(alto, `${n} ${t}`).toBeGreaterThan(-0.012)
      if (!['Chamando', 'Observando', 'Andando'].includes(n)) expect(alto, `${n} ${t}`).toBeLessThan(0.015) // esses pulam
    }
  })
  it('andando, a pata apoiada acompanha o chão', () => {
    const embaixo = pontos('Parado', 0, /^PernaF2$/).map((p) => p.y < 0.01) // a sola inteira: a quina que encosta troca no meio do passo
    const sola = (t: number) => { const p = pontos('Andando', t, /^PernaF2$/).filter((_, i) => embaixo[i]); return p.reduce((s, q) => s + q.z, 0) / p.length }
    expect(sola(0.24) - sola(0.16)).toBeCloseTo(-MEDIDAS.claudin!.volta * 0.08, 2)
  })
  it('a caneca só aparece no café', () => {
    for (const n of DA_EQUIPE) { pontos(n, 1, /^$/); expect((g.scene.getObjectByName('Caneca') as Bone).scale.x, n).toBeCloseTo(n === 'Cafe' ? 1 : 0, 2) }
  })
})
