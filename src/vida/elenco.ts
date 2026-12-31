import type { Movimento } from './joao'
import type { Colocada } from './lugares'

// Quem da equipe tem corpo próprio, com os movimentos gravados no arquivo. Os outros usam um corpo de APARENCIAS.

/** Nome na equipe → arquivo em public/pessoas. */
const CORPOS: Readonly<Record<string, string>> = { Bel: 'bel', Kamaru: 'kamaru', Edivaldo: 'edivaldo', Nilda: 'nilda', Eli: 'eli', Zenildo: 'zenildo', Renata: 'renata', Robina: 'robina',
  Ervino: 'ervino', Violeta: 'violeta', Marina: 'marina', Buma: 'buma', Senvaldo: 'senvaldo', Quitéria: 'quiteria', Chicão: 'chicao', Naldo: 'naldo', Filomena: 'filomena', Tonho: 'tonho',
  Mika: 'mika', Gogó: 'gogo', Usagilda: 'usagilda', Kaka: 'kaka', Chiquinha: 'chiquinha', Claudin: 'claudin' }
export const corpoDe = (p: { name?: string }) => (p.name && Object.hasOwn(CORPOS, p.name) ? CORPOS[p.name] : undefined)

/** O que cada um deles sabe fazer. */
export const DA_EQUIPE = ['Parado', 'Andando', 'Computador', 'Analisando', 'Esperando', 'Chamando', 'Observando', 'Fliperama', 'Sentado', 'Cafe'] as const
export type Gesto = Movimento | (typeof DA_EQUIPE)[number]

const NA_MESA = { typing: 'Computador', thinking: 'Analisando', shell: 'Esperando' } as const
export const naMesa = (g: Gesto) => Object.values<Gesto>(NA_MESA).includes(g)

/** A situação da pessoa, no movimento gravado que combina com ela. */
export function gestoDe({ pose, sala, posto }: Pick<Colocada, 'pose' | 'sala' | 'posto'>): (typeof DA_EQUIPE)[number] {
  switch (pose) {
    case 'typing': case 'thinking': case 'shell': return NA_MESA[pose]
    case 'waiting': return 'Chamando'
    case 'jogando': return 'Fliperama'
    case 'olhando': return 'Observando'
    case 'sentado': return 'Sentado'
    default: return sala === 'copa' && !posto ? 'Cafe' : 'Parado'
  }
}
