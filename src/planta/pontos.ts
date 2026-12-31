import type { NomeModelo } from '../dados/modelos'
import type { Planta, Ponto } from './planta'

export type PoseLivre = 'sentado' | 'jogando' | 'olhando' | 'idle'
/** Lugar para ficar numa área comum. */
export type Parada = { id: string; sala: string; pos: Ponto; giro: number; pose: PoseLivre; apoio?: Apoio }
/** Onde sobe quem é baixinho demais para ver por cima do móvel: metros acima do chão e à frente da parada. */
export type Apoio = { sobe: number; frente: number }
const APOIOS: Partial<Record<NomeModelo, Apoio>> = { sinuca: { sobe: 0.785, frente: 0.66 } }

/** Onde se fica em volta de cada móvel: [x, z, giro em graus, pose], no espaço do móvel. */
const EM_VOLTA: Partial<Record<NomeModelo, [number, number, number, PoseLivre][]>> = {
  fliperama: [[0, 0.86, 180, 'jogando']],
  sinuca: [[-0.55, 1.08, 180, 'olhando'], [0.6, -1.08, 0, 'olhando'], [0.7, 1.08, 200, 'idle']],
  sofa: [[-0.5, 0.2, 0, 'sentado'], [0.5, 0.2, 0, 'sentado']],
  poltrona: [[0, 0.03, 0, 'sentado']],
  ilha: [[-0.6, -0.85, 0, 'idle'], [0.55, -0.85, -10, 'idle']],
  'maquina-bebidas': [[0, 0.85, 180, 'olhando']],
}
const AREAS = ['jogos', 'lounge', 'copa']

/** Paradas das áreas comuns, alternando entre elas; Jogos primeiro. */
export function paradas(planta: Planta): Parada[] {
  const porArea = AREAS.map((id) => {
    const s = planta.salas.find((x) => x.sala.id === id)
    const tipos = Object.keys(EM_VOLTA) as NomeModelo[]
    return (s?.moveis ?? []).flatMap((m, i) => (EM_VOLTA[m.modelo] ?? []).map(([x, z, g, pose], k): Parada & { ordem: number } => {
      const c = Math.cos(m.giro), n = Math.sin(m.giro)
      const apoio = APOIOS[m.modelo]
      return { id: `${id}:${i}:${k}`, sala: id, pose, ...(apoio && { apoio }), giro: m.giro + (g * Math.PI) / 180, pos: [m.pos[0] + x * c + z * n, m.pos[2] - x * n + z * c], ordem: tipos.indexOf(m.modelo) }
    })).sort((a, b) => a.ordem - b.ordem).map(({ ordem: _, ...p }) => p)
  })
  return Array.from({ length: Math.max(0, ...porArea.map((a) => a.length)) }, (_, i) => porArea.flatMap((a) => a[i] ?? [])).flat()
}

/** Em frente ao elevador, por onde todos chegam e vão embora. */
export function entrada(planta: Planta): Ponto {
  const s = planta.salas.find((x) => x.sala.id === 'recepcao') ?? planta.salas[0]!
  const m = s.moveis.find((x) => x.modelo === 'elevador')
  return m ? [m.pos[0] + 0.75 * Math.sin(m.giro), m.pos[2] + 0.75 * Math.cos(m.giro)] : s.porta
}
