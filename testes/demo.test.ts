import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SALAS } from '../src/dados/salas'
import { calcularPlanta } from '../src/planta/planta'
import { paradas } from '../src/planta/pontos'
import { ateMudar, cenaDaDemo, VOLTA } from '../src/vida/demo'
import { colocar, sentar } from '../src/vida/lugares'

const planta = calcularPlanta(SALAS), livres = paradas(planta)
const semHora = (s: number, celular = false) => cenaDaDemo(s, celular).map(({ since: _, ...p }) => p)

describe('demonstração', () => {
  it.each([false, true])('todos têm lugar próprio no posto do roteiro o tempo todo (celular: %s)', (celular) => {
    let lugar = new Map<string, string>()
    for (let s = 0; s < VOLTA * 2; s++) {
      const g = cenaDaDemo(s, celular)
      lugar = sentar(g, planta, lugar, livres, s)
      const c = colocar(g, planta, lugar, livres)
      expect(c.length, `segundo ${s}`).toBe(g.length)
      expect(new Set(c.map((p) => p.pos.join())).size, `segundo ${s}`).toBe(c.length)
      for (const p of c) if (p.status !== 'idle' && !p.boss) expect(p.posto?.endereco, `${p.id} em ${s}`).toBe(`${p.project}/${p.post}`)
    }
  })
  it('a volta seguinte emenda sem ninguém trocar de lugar, e o celular tem menos gente', () => {
    expect(semHora(VOLTA)).toEqual(semHora(VOLTA - 0.01))
    expect(semHora(VOLTA + 40)).toEqual(semHora(40))
    expect(cenaDaDemo(60, true).length).toBeLessThan(cenaDaDemo(60).length)
  })
  it('a equipe aparece com nome', () => {
    const nomes = new Set(Array.from({ length: VOLTA }, (_, s) => cenaDaDemo(s)).flat().map((p) => p.name).filter(Boolean))
    expect([...nomes].sort()).toEqual(['Bel', 'Buma', 'Chicão', 'Chika', 'Edivaldo', 'Eli', 'Ervino', 'Frieren', 'Gojo', 'João', 'Kakashi', 'Kamaru', 'Marina', 'Mikasa', 'Naldo', 'Nilda', 'Quitéria', 'Renata', 'Robina', 'Senvaldo', 'Tanjiro', 'Usagi', 'Violeta', 'Zenildo'])
  })
  it('a sala do WhatsApp tem a equipe nas mesas, e o Pix espera o João antes do recibo', () => {
    const sala = (s: number) => cenaDaDemo(s).filter((p) => p.project === 'whatsapp')
    expect(sala(70).map((p) => [p.name, p.post])).toEqual([
      ['Naldo', 'primeiro-contato'], ['Frieren', 'duvidas'], ['Tanjiro', 'fechamento'], ['Mikasa', 'pos-venda'],
    ])
    expect(sala(95).find((p) => p.name === 'Tanjiro')).toMatchObject({ status: 'waiting', task: 'Confira um Pix' })
    expect(sala(110).find((p) => p.name === 'Mikasa')).toMatchObject({ status: 'typing', task: 'Mandando o recibo' })
  })
  it('o João senta na gerência, faz o relatório e volta a circular', () => {
    const joao = Array.from({ length: VOLTA }, (_, s) => cenaDaDemo(s).find((p) => p.name === 'João'))
    expect(new Set(joao.map((p) => p && `${p.project}/${p.post} ${p.task}`))).toEqual(new Set([undefined, 'whatsapp/gerencia Lendo as conversas do dia', 'whatsapp/gerencia Escrevendo o relatório']))
    // fora do momento em que o Pix espera por ele
    expect(joao.slice(86, 106).every((p) => !p)).toBe(true)
  })
  it('na sala de Postagem o vídeo só entra na fila depois de aprovado, e sai uma rede por vez', () => {
    const sala = (s: number) => cenaDaDemo(s).filter((p) => p.project === 'postagem')
    expect(sala(20).map((p) => [p.name, p.post])).toEqual([['Nilda', 'fila'], ['Gojo', 'youtube'], ['Usagi', 'instagram'], ['Kakashi', 'facebook'], ['Chika', 'tiktok']])
    const naFila = Array.from({ length: VOLTA }, (_, s) => s).find((s) => sala(s).some((p) => p.task === 'Colocando o vídeo na fila'))!
    expect(cenaDaDemo(naFila).find((p) => p.id === 'montagem')!.task).toBe('Vídeo aprovado')
    const ordem: string[] = []
    for (let s = 0; s < VOLTA; s++) {
      const postando = sala(s).filter((p) => p.task === 'Postando um vídeo')
      expect(postando.length, `segundo ${s}`).toBeLessThan(2)
      if (postando[0] && ordem.at(-1) !== postando[0].post) { expect(s).toBeGreaterThan(naFila); ordem.push(postando[0].post!) }
    }
    expect(ordem).toEqual(['youtube', 'instagram', 'facebook', 'tiktok'])
  })
  it('conta a história: vai ao QA, volta para ajuste, é aprovado e a equipe descansa', () => {
    const m = [20, 45, 70, 90].map((s) => cenaDaDemo(s).find((p) => p.id === 'montagem')!)
    expect(m.map((p) => p.project)).toEqual(['qa', 'videos', 'qa', 'qa'])
    expect(m[3]).toMatchObject({ status: 'idle', task: 'Vídeo aprovado' })
    expect(cenaDaDemo(100).filter((p) => p.status === 'idle').length).toBeGreaterThan(2)
    expect(ateMudar(VOLTA - 1)).toBe(1)
  })
  it('a versão do site não leva nada da ligação com o computador', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'escritorio-'))
    try {
      execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'site', '--logLevel', 'error', '--outDir', pasta], { env: { ...process.env, NODE_ENV: 'production' } })
      const codigo = readdirSync(join(pasta, 'assets')).filter((a) => /\.(js|css)$/.test(a)).map((a) => readFileSync(join(pasta, 'assets', a), 'utf8')).join('\n')
      expect(codigo.includes('Demonstração')).toBe(true)
      expect(codigo.match(/EventSource|5191|127\.0\.0\.1|\?poses/g)).toBeNull()
      // o endereço do personagem muda junto com o arquivo
      expect(codigo).toContain(createHash('sha256').update(readFileSync('public/pessoas/joao.glb')).digest('hex').slice(0, 8))
    } finally { rmSync(pasta, { recursive: true, force: true }) }
  }, 30_000)
})
