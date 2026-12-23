import { PAUSA } from './lugares'
import type { Aparencia, Pessoa, Situacao } from './tipos'

// Demonstração: um roteiro que se repete, igual para todo mundo. Não consulta nada nem ninguém.

/** No site é sempre demonstração. No desenvolvimento, `?demo` no endereço. */
export const DEMO = import.meta.env.MODE === 'site' ||
  (import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo'))

/** Quanto dura uma volta do roteiro, em segundos. */
export const VOLTA = 150

/** Segundo em que começa, onde, situação e frase. `null` = foi embora. */
type Fala = [de: number, onde: string, status: Situacao, frase: string] | [de: number, onde: null]
type Papel = { id: string; agent: Aparencia; name?: string; boss?: string; celular?: true; falas: Fala[] }

const PAPEIS: Papel[] = [
  { id: 'roteiro', agent: 'pessoa-2', name: 'Robina', falas: [
    [0, 'videos/roteiro', 'typing', 'Escrevendo o roteiro'], [36, 'videos/roteiro', 'thinking', 'Pensando no gancho'],
    [54, 'videos/roteiro', 'typing', 'Escrevendo o roteiro'], [92, 'videos/roteiro', 'idle', 'Na pausa'],
    [138, 'videos/roteiro', 'typing', 'Escrevendo o roteiro'],
  ] },
  { id: 'cena', agent: 'pessoa-1', name: 'Edivaldo', celular: true, falas: [
    [0, 'videos/cena-3d', 'typing', 'Mexendo na cena 3D'], [32, 'videos/cena-3d', 'shell', 'Esperando a imagem ficar pronta'],
    [62, 'videos/cena-3d', 'typing', 'Mexendo na cena 3D'], [98, 'videos/cena-3d', 'idle', 'Na pausa'],
    [140, 'videos/cena-3d', 'typing', 'Mexendo na cena 3D'],
  ] },
  { id: 'audio', agent: 'pessoa-5', name: 'Zenildo', falas: [
    [0, 'videos/audio', 'typing', 'Gravando a voz'], [44, 'videos/audio', 'shell', 'Esperando a música ficar pronta'],
    [80, 'videos/audio', 'thinking', 'Conferindo os efeitos'], [106, 'videos/audio', 'idle', 'Na pausa'],
    [134, 'videos/audio', 'typing', 'Gravando a voz'],
  ] },
  // usa a mesa do QA quando o vídeo não está lá
  { id: 'revisora', agent: 'pessoa-6', name: 'Renata', falas: [
    [0, null], [42, 'qa/videos', 'typing', 'Conferindo as cenas'], [62, null],
    [92, 'qa/videos', 'typing', 'Conferindo as cenas'], [116, 'qa/videos', 'thinking', 'Olhando cada detalhe'], [146, null],
  ] },
  // o vídeo vai ao QA, volta para ajuste e é aprovado
  { id: 'montagem', agent: 'pessoa-3', name: 'Kamaru', celular: true, falas: [
    [0, 'videos/montagem', 'typing', 'Montando o vídeo'], [16, 'qa/videos', 'thinking', 'Mostrando o vídeo'],
    [40, 'videos/montagem', 'typing', 'Fazendo o ajuste do QA'], [64, 'qa/videos', 'thinking', 'Mostrando o ajuste'],
    [88, 'qa/videos', 'idle', 'Vídeo aprovado'], [142, 'videos/montagem', 'typing', 'Montando o vídeo'],
  ] },
  { id: 'gerente', agent: 'pessoa-4', name: 'Bel', celular: true, falas: [
    [0, 'qa/gerente', 'typing', 'Conferindo um carrossel'], [24, 'qa/gerente', 'thinking', 'Conferindo o vídeo'],
    [36, 'qa/gerente', 'typing', 'Pediu um ajuste no vídeo'], [50, 'qa/gerente', 'typing', 'Conferindo um site'],
    [72, 'qa/gerente', 'thinking', 'Conferindo o ajuste'], [84, 'qa/gerente', 'typing', 'Vídeo aprovado'],
    [100, 'qa/gerente', 'typing', 'Conferindo um carrossel'],
  ] },
  { id: 'ajudante', agent: 'robo', boss: 'gerente', falas: [[0, null], [20, 'qa/gerente', 'typing', 'Conferindo a lista'], [96, null]] },
  { id: 'postagem', agent: 'pessoa-2', name: 'Nilda', falas: [
    [0, 'equipe/postagem', 'typing', 'Escrevendo as legendas'], [88, 'equipe/postagem', 'typing', 'Colocando o vídeo na fila'],
    [112, 'equipe/postagem', 'idle', 'Na pausa'], [136, 'equipe/postagem', 'typing', 'Escrevendo as legendas'],
  ] },
  { id: 'pesquisa', agent: 'pessoa-3', name: 'Eli', falas: [
    [0, 'equipe/pesquisa', 'typing', 'Estudando um vídeo viral'], [50, 'equipe/pesquisa', 'thinking', 'Procurando pistas'],
    [76, 'equipe/pesquisa', 'typing', 'Anotando as lições'], [120, 'equipe/pesquisa', 'idle', 'Na pausa'],
    [142, 'equipe/pesquisa', 'typing', 'Estudando um vídeo viral'],
  ] },
  { id: 'pauta', agent: 'pessoa-5', name: 'Ervino', falas: [
    [0, 'carrossel/pauta', 'typing', 'Escolhendo o assunto'], [28, 'carrossel/pauta', 'thinking', 'Pensando no gancho'],
    [48, 'carrossel/pauta', 'typing', 'Montando o carrossel'], [104, 'carrossel/pauta', 'idle', 'Carrossel aprovado'],
    [136, 'carrossel/pauta', 'typing', 'Escolhendo o assunto'],
  ] },
  { id: 'texto', agent: 'pessoa-6', name: 'Violeta', falas: [
    [0, 'carrossel/texto', 'thinking', 'Pesquisando os fatos'], [18, 'carrossel/texto', 'typing', 'Escrevendo os textos'],
    [70, 'carrossel/texto', 'typing', 'Escrevendo a legenda'], [96, 'carrossel/texto', 'idle', 'Na pausa'],
    [132, 'carrossel/texto', 'thinking', 'Pesquisando os fatos'],
  ] },
  { id: 'capa', agent: 'pessoa-4', name: 'Marina', celular: true, falas: [
    [0, 'carrossel/capa', 'typing', 'Desenhando a capa'], [30, 'carrossel/capa', 'thinking', 'Escolhendo as cores'],
    [46, 'carrossel/capa', 'waiting', 'Qual capa fica melhor?'], [84, 'carrossel/capa', 'typing', 'Fazendo a capa'],
    [128, 'carrossel/capa', 'typing', 'Desenhando a capa'],
  ] },
  { id: 'sites', agent: 'pessoa-3', falas: [
    [0, null], [6, 'sites/previa', 'typing', 'Montando a prévia'], [56, 'sites/publicacao', 'shell', 'Publicando o site'],
    [74, 'sites/publicacao', 'idle', 'Site no ar'], [118, null],
  ] },
  { id: 'whatsapp', agent: 'pessoa-2', falas: [
    [0, 'whatsapp/duvidas', 'typing', 'Respondendo dúvidas'], [44, 'whatsapp/duvidas', 'thinking', 'Lendo a pergunta'],
    [58, 'whatsapp/fechamento', 'typing', 'Marcando uma conversa'], [110, 'whatsapp/duvidas', 'typing', 'Respondendo dúvidas'],
  ] },
]

/** Quem está no escritório neste segundo da demonstração. No celular, menos gente. */
export function cenaDaDemo(segundo: number, celular = false): Pessoa[] {
  const volta = Math.floor(segundo / VOLTA) * VOLTA, t = segundo - volta
  return PAPEIS.filter((p) => !celular || p.celular).flatMap(({ id, agent, name, boss, falas }): Pessoa[] => {
    const f = falas.filter((x) => x[0] <= t).at(-1)!
    if (f[1] === null) return []
    const [project = '', post = ''] = f[1].split('/'), de = volta + f[0]
    // sem tarefa, levanta na hora: na demonstração ninguém fica esperando na mesa
    return [{ id, agent, project, post, status: f[2], task: f[3], since: f[2] === 'idle' ? de - PAUSA : de, ...(name && { name }), ...(boss && { boss }) }]
  })
}

const MUDANCAS = [...new Set(PAPEIS.flatMap((p) => p.falas.map((f) => f[0])))].sort((a, b) => a - b)
/** Segundos até algo mudar no roteiro. */
export function ateMudar(segundo: number): number {
  const t = segundo % VOLTA
  return (MUDANCAS.find((m) => m > t) ?? VOLTA) - t
}

/** Toca o roteiro. Devolve como desligar. */
export function tocarDemo(mudou: (gente: Pessoa[]) => void, celular: boolean) {
  const inicio = Date.now() / 1000
  let espera: ReturnType<typeof setTimeout>
  const tocar = () => {
    const s = Date.now() / 1000 - inicio
    mudou(cenaDaDemo(s, celular).map((p) => ({ ...p, since: p.since + inicio })))
    espera = setTimeout(tocar, ateMudar(s) * 1000 + 30)
  }
  tocar()
  return () => clearTimeout(espera)
}
