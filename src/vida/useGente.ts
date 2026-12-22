import { useEffect, useRef, useState } from 'react'
import type { Planta } from '../planta/planta'
import { colocar, sentar, type Colocada } from './lugares'
import { ouvirPonte } from './ponte'
import type { Pessoa } from './tipos'

/** A versão do site não procura a ponte. */
const TEM_PONTE = import.meta.env.MODE !== 'site'

/** `?poses` no endereço, só no desenvolvimento: uma pessoa de cada situação para conferir o visual. */
const AMOSTRA: Pessoa[] = import.meta.env.DEV && new URLSearchParams(location.search).has('poses') ? [
  { id: 'a', agent: 'pessoa-1', project: 'videos', post: 'roteiro', status: 'typing', task: 'Escrevendo o roteiro', since: 0 },
  { id: 'b', agent: 'pessoa-2', project: 'videos', post: 'cena-3d', status: 'thinking', task: 'Pensando', since: 0 },
  { id: 'c', agent: 'pessoa-3', project: 'videos', post: 'audio', status: 'shell', task: 'Esperando um comando', since: 0 },
  { id: 'd', agent: 'pessoa-4', project: 'videos', post: 'montagem', status: 'waiting', task: 'Esperando você', since: 0 },
  { id: 'e', agent: 'pessoa-5', project: 'qa', post: 'gerente', status: 'typing', task: 'Lendo arquivos', since: 0 },
  { id: 'f', agent: 'pessoa-6', project: 'qa', post: 'sites', status: 'idle', task: 'Sem tarefa agora', since: 0 },
  { id: 'g', agent: 'robo', project: 'qa', status: 'thinking', task: 'Pensando', boss: 'e', since: 0 },
] : []

export type Ligacao = 'sem-ponte' | 'procurando' | 'ligada' | 'desligada'

export function useGente(planta: Planta): { gente: Colocada[]; ligacao: Ligacao } {
  const [gente, setGente] = useState<Colocada[]>([])
  const [ligacao, setLigacao] = useState<Ligacao>(TEM_PONTE ? 'procurando' : 'sem-ponte')
  const lugar = useRef<Map<string, string>>(new Map())
  useEffect(() => {
    const receber = (lista: Pessoa[]) => {
      lugar.current = sentar(lista, planta, lugar.current)
      setGente(colocar(lista, planta, lugar.current))
    }
    if (AMOSTRA.length) { receber(AMOSTRA); setLigacao('sem-ponte'); return }
    if (TEM_PONTE) return ouvirPonte(receber, (sim) => setLigacao(sim ? 'ligada' : 'desligada'))
  }, [planta])
  return { gente, ligacao }
}
