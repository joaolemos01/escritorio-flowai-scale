import { useEffect, useRef, useState } from 'react'
import type { Planta } from '../planta/planta'
import type { Parada } from '../planta/pontos'
import { telaCompacta } from '../interface/tela'
import { DEMO, tocarDemo } from './demo'
import { ehJoao } from './joao'
import { colocar, PAUSA, sentar, type Colocada } from './lugares'
import { ouvirPonte } from './ponte'
import type { Pessoa } from './tipos'

/** A versão do site não procura a ponte: mostra a demonstração. */
const TEM_PONTE = import.meta.env.MODE !== 'site'

/** `?poses` no endereço, só no desenvolvimento: uma pessoa de cada situação para conferir o visual. */
const AMOSTRA: Pessoa[] = import.meta.env.DEV && new URLSearchParams(location.search).has('poses') ? [
  { id: 'a', agent: 'pessoa-1', project: 'videos', post: 'roteiro', status: 'typing', task: 'Escrevendo o roteiro', since: 0 },
  { id: 'b', agent: 'pessoa-2', project: 'videos', post: 'cena-3d', status: 'thinking', task: 'Pensando', since: 0 },
  { id: 'c', agent: 'pessoa-3', project: 'videos', post: 'audio', status: 'shell', task: 'Esperando um comando', since: 0 },
  { id: 'd', agent: 'pessoa-4', project: 'videos', post: 'montagem', status: 'waiting', task: 'Esperando você', since: 0 },
  { id: 'e', agent: 'pessoa-5', project: 'qa', post: 'gerente', status: 'typing', task: 'Lendo arquivos', since: 0 },
  { id: 'f', agent: 'pessoa-6', project: 'sites', status: 'idle', task: 'Sem tarefa agora', since: 0 },
  { id: 'h', agent: 'pessoa-3', project: 'carrossel', status: 'idle', task: 'Sem tarefa agora', since: 0 },
  { id: 'i', agent: 'pessoa-2', project: 'whatsapp', status: 'idle', task: 'Sem tarefa agora', since: 0 },
  { id: 'j', agent: 'pessoa-1', project: 'sites', status: 'idle', task: 'Sem tarefa agora', since: 0 },
  { id: 'g', agent: 'robo', project: 'qa', status: 'thinking', task: 'Pensando', boss: 'e', since: 0 },
] : []

export type Ligacao = 'sem-ponte' | 'demo' | 'procurando' | 'ligada' | 'desligada'

export function useGente(planta: Planta, livres: Parada[]): { gente: Colocada[]; ligacao: Ligacao } {
  const [gente, setGente] = useState<Colocada[]>([])
  const [ligacao, setLigacao] = useState<Ligacao>(DEMO ? 'demo' : TEM_PONTE ? 'procurando' : 'sem-ponte')
  const lugar = useRef<Map<string, string>>(new Map())
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>
    const receber = (todos: Pessoa[]) => {
      clearTimeout(espera)
      // sem trabalho na gerência, o João é só quem circula pelo escritório
      const lista = todos.filter((p) => !ehJoao(p) || p.status !== 'idle')
      const agora = Date.now() / 1000
      lugar.current = sentar(lista, planta, lugar.current, livres, agora)
      setGente(colocar(lista, planta, lugar.current, livres))
      // quem acabou de terminar só levanta depois de um tempo: olha de novo quando a pausa do próximo vencer
      const faltam = lista.filter((p) => p.status === 'idle').map((p) => p.since + PAUSA - agora).filter((s) => s > 0)
      if (faltam.length) espera = setTimeout(() => receber(lista), Math.min(...faltam) * 1000 + 100)
    }
    if (AMOSTRA.length) { receber(AMOSTRA); setLigacao('sem-ponte'); return }
    if (DEMO) {
      const parar = tocarDemo(receber, telaCompacta(innerWidth, innerHeight))
      return () => { clearTimeout(espera); parar() }
    }
    if (!TEM_PONTE) return
    const desligar = ouvirPonte(receber, (sim) => setLigacao(sim ? 'ligada' : 'desligada'))
    return () => { clearTimeout(espera); desligar() }
  }, [planta, livres])
  return { gente, ligacao }
}
