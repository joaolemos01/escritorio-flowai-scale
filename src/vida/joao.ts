import type { Mapa } from '../planta/caminho'
import type { Planta, Ponto } from '../planta/planta'
import type { Parada } from '../planta/pontos'
import { juntoDe, ladoDeFora, type Colocada } from './lugares'
import type { Pose } from './tipos'

// O João circula pelo escritório: atende quem o espera, olha e ajuda quem trabalha, joga quando há alguém jogando.

export type Destino = {
  /** Quem ou o que ele foi ver; serve para não repetir. */
  alvo: string
  pos: Ponto; giro: number; pose: Pose; fala: string
  /** Segundos parado ali. */
  dura: number
}
type Entrada = { gente: Colocada[]; planta: Planta; livres: Parada[]; mapa: Mapa; ultimo: string | null; sorte?: () => number }

export const naSala = (gente: Colocada[], sala: string) => gente.filter((p) => p.sala === sala && !p.posto)

export function decidir({ gente, planta, livres, mapa, ultimo, sorte = Math.random }: Entrada): Destino {
  const um = <T,>(l: T[]): T | undefined => l[Math.floor(sorte() * l.length)]
  const entre = (a: number, b: number) => a + sorte() * (b - a)

  const visitar = (p: Colocada, espera: boolean): Destino => {
    const s = planta.salas.find((x) => x.sala.id === p.sala)!, posto = p.posto!
    const ajuda = espera || sorte() < 0.5
    const dentro = -ladoDeFora(posto, s.x)
    // o ajudante fica do lado de dentro; com ele ali, o João olha por trás
    const temRobo = gente.some((q) => q.boss === p.id)
    const pos = mapa.perto(juntoDe(posto, dentro * (ajuda && !temRobo ? 0.72 : 0.45), ajuda && !temRobo ? -0.3 : -0.85))
    const olhe: Ponto = espera ? p.pos : posto.mesa
    return {
      alvo: p.id, pos, giro: Math.atan2(olhe[0] - pos[0], olhe[1] - pos[1]), pose: ajuda ? 'ajudando' : 'olhando',
      fala: espera ? 'Atendendo' : ajuda ? 'Ajudando' : 'Olhando o trabalho', dura: entre(9, 16),
    }
  }
  const parar = (l: Parada, fala: string, dura: number): Destino => ({ alvo: l.sala, pos: l.pos, giro: l.giro, pose: l.pose, fala, dura })
  const vagas = (sala: string) => livres.filter((l) => l.sala === sala && !gente.some((p) => Math.hypot(p.pos[0] - l.pos[0], p.pos[1] - l.pos[1]) < 0.4))

  const naMesa = gente.filter((p) => p.posto && p.agent !== 'robo')
  const espera = um(naMesa.filter((p) => p.status === 'waiting' && p.id !== ultimo))
  if (espera) return visitar(espera, true)
  if (ultimo !== 'jogos' && naSala(gente, 'jogos').length && sorte() < 0.5) {
    const l = um(vagas('jogos'))
    if (l) return parar(l, 'Jogando com a equipe', entre(16, 26))
  }
  const ocupados = naMesa.filter((p) => p.status !== 'idle')
  const outro = um(ocupados.filter((p) => p.id !== ultimo))
  // com pouca gente trabalhando, dá uma volta entre uma visita e outra
  if (outro && !(ocupados.length < 3 && ultimo && ocupados.some((p) => p.id === ultimo) && sorte() < 0.5)) return visitar(outro, false)
  const area = um(['copa', 'lounge', 'jogos'].filter((a) => a !== ultimo && vagas(a).length))
  const l = area && um(vagas(area))
  if (l) return parar(l, { copa: 'Pausa para o café', lounge: 'Descansando', jogos: 'Jogando' }[area as 'copa'], ocupados.length ? entre(8, 14) : entre(25, 45))
  const s = um(planta.salas)!
  return { alvo: s.sala.id, pos: mapa.perto(s.porta), giro: s.fileira === 'norte' ? Math.PI : 0, pose: 'idle', fala: 'Dando uma volta', dura: entre(8, 14) }
}
