import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, type CSSProperties, type RefObject } from 'react'
import { Vector3 } from 'three'
import type { Planta } from '../planta/planta'
import { resumo } from '../interface/Interface'
import { ehJoao } from '../vida/joao'
import type { Colocada } from '../vida/lugares'
import { onde } from '../vida/onde'
import { JOAO } from '../vida/useJoao'
import type { Situacao } from '../vida/tipos'

export type Etiqueta = { chave: string; texto: string; em: [number, number, number]; cor?: string; tipo?: 'posto' | 'vaga' | 'pessoa'; status?: Situacao; tarefa?: string }

export function etiquetasDe(planta: Planta, aberta: string | null, gente: Colocada[] = [], fala = ''): Etiqueta[] {
  const sala = planta.salas.find((s) => s.sala.id === aberta)
  const joao: Etiqueta = { chave: JOAO, texto: 'João', em: [0, -50, 0], cor: '#b9fc01', tipo: 'pessoa', ...(sala && { tarefa: fala }) }
  if (sala) {
    if (sala.sala.situacao !== 'pronta') return [joao]
    const aqui = gente.filter((p) => p.sala === aberta), ocupados = new Set(aqui.map((p) => p.posto?.endereco))
    const pessoas = aqui.filter((p) => !ehJoao(p)).map((p): Etiqueta => ({
      chave: p.id, texto: p.titulo, em: [p.pos[0], 2, p.pos[1]],
      cor: p.cor, tipo: 'pessoa', status: p.status, tarefa: p.task,
    }))
    const livres = sala.postos.filter((p) => !ocupados.has(p.endereco)).map((p): Etiqueta => ({ chave: p.endereco, texto: p.nome, em: [p.mesa[0], 1.5, p.mesa[1]], cor: sala.sala.cor, tipo: 'posto' }))
    return [...livres, ...pessoas, joao]
  }
  const [vaga] = planta.vagas
  return [
    ...planta.salas.map((s): Etiqueta => {
      const r = resumo(gente, s.sala.id)
      return { chave: s.sala.id, texto: s.sala.nome, em: [s.x, 1.9, s.z], cor: s.sala.cor, ...(r && { tarefa: r.texto }), ...(r?.espera && { status: 'waiting' as const }) }
    }),
    joao,
    ...(vaga ? [{ chave: 'vaga', texto: 'Próximo projeto', em: [vaga[0], 0.3, vaga[1]], tipo: 'vaga' } as Etiqueta] : []),
  ]
}

/** Etiquetas em HTML por cima da cena; quem as posiciona é o Projetor. */
export function Etiquetas({ lista, camada }: { lista: Etiqueta[]; camada: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={camada} className="etiquetas" aria-hidden="true">
      {lista.map((e) => (
        <div key={e.chave} className={`etiqueta ${e.tipo ?? ''} ${e.status ?? ''}`} data-chave={e.chave} data-em={e.em.join(' ')} style={{ '--cor': e.cor } as CSSProperties}>
          {e.texto}{e.tarefa && <small>{e.tarefa}</small>}
        </div>
      ))}
    </div>
  )
}

const v = new Vector3()

export function Projetor({ camada, lista }: { camada: RefObject<HTMLDivElement | null>; lista: Etiqueta[] }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [lista, invalidate])
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld()
    for (const el of camada.current?.children ?? []) {
      const alvo = el as HTMLElement
      const [x = 0, y = 0, z = 0] = onde.get(alvo.dataset.chave!) ?? alvo.dataset.em!.split(' ').map(Number)
      v.set(x, y, z).project(camera)
      alvo.style.visibility = v.z < 1 ? 'visible' : 'hidden'
      alvo.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`
    }
  })
  return null
}
