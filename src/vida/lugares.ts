import type { Planta, Ponto, Posto } from '../planta/planta'
import type { Apoio, Parada } from '../planta/pontos'
import type { Pessoa, Pose } from './tipos'

export type Colocada = Pessoa & {
  sala: string; titulo: string; cor: string; posto?: Posto
  pos: Ponto; giro: number; pose: Pose; tampo: number; alcance: number; apoio?: Apoio
}
type Mesa = { sala: string; posto: Posto }

/** Quanto tempo sem tarefa até levantar e ir para as áreas comuns. */
export const PAUSA = 8
export const descansa = (p: Pessoa, agora: number) => p.status === 'idle' && agora - p.since >= PAUSA

/** Quem fica em qual mesa ou parada. Cada um fica onde estava, a não ser que o trabalho dele tenha mudado de posto. */
export function sentar(gente: Pessoa[], planta: Planta, antes: ReadonlyMap<string, string>, livres: Parada[] = [], agora = Date.now() / 1000): Map<string, string> {
  const mesas = new Map<string, Mesa>()
  for (const s of planta.salas) if (s.sala.situacao === 'pronta') for (const p of s.postos) mesas.set(p.endereco, { sala: s.sala.id, posto: p })
  const lugar = new Map<string, string>(), ocupada = new Set<string>(), paradas = new Set(livres.map((p) => p.id))
  const pegar = (id: string, onde: string | undefined, onde_: { has: (k: string) => boolean } = mesas) => {
    if (!onde || !onde_.has(onde) || ocupada.has(onde)) return false
    lugar.set(id, onde); ocupada.add(onde)
    return true
  }
  const livreEm = (sala: string) => [...mesas].find(([e, m]) => m.sala === sala && !ocupada.has(e))?.[0]
  const quer = (p: Pessoa) => (p.post ? `${p.project}/${p.post}` : undefined)

  const pessoas = gente.filter((p) => p.agent !== 'robo')
  const folga = pessoas.filter((p) => descansa(p, agora))
  const naParada = new Set(folga.filter((p) => pegar(p.id, antes.get(p.id), paradas)).map((p) => p.id))
  for (const p of folga) if (!naParada.has(p.id)) pegar(p.id, livres.find((l) => !ocupada.has(l.id))?.id, paradas)

  // quem acabou de ficar sem tarefa, ou não coube nas paradas, escolhe mesa por último
  const fila = pessoas.filter((p) => !lugar.has(p.id)).sort((a, b) => Number(a.status === 'idle') - Number(b.status === 'idle'))
  const resto = fila.filter((p) => {
    const a = antes.get(p.id)
    return !(a && (!quer(p) || quer(p) === a) && pegar(p.id, a))
  })
  for (const p of resto) {
    pegar(p.id, quer(p)) || pegar(p.id, antes.get(p.id)) || pegar(p.id, livreEm(p.project)) || pegar(p.id, livreEm('equipe'))
  }
  return lugar
}

/** Ponto ao lado ou atrás da cadeira: dx para o lado, dz para a mesa. */
export const juntoDe = (posto: Posto, dx: number, dz: number): Ponto => {
  const c = Math.cos(posto.olhar), n = Math.sin(posto.olhar)
  return [posto.assento[0] + dx * c + dz * n, posto.assento[1] - dx * n + dz * c]
}
/** 1 ou -1: o lado da cadeira que dá para fora da ilha de mesas. */
export const ladoDeFora = (posto: Posto, salaX: number) => ((posto.mesa[0] - salaX) * Math.cos(posto.olhar) >= 0 ? 1 : -1)

/** Junta cada pessoa com o lugar. O ajudante fica em pé, do lado de dentro de quem o chamou. */
export function colocar(gente: Pessoa[], planta: Planta, lugar: ReadonlyMap<string, string>, livres: Parada[] = []): Colocada[] {
  return gente.flatMap((p): Colocada[] => {
    const onde = lugar.get(p.boss ?? p.id)
    const dono = planta.salas.find((x) => x.sala.id === p.project)?.sala
    const parada = livres.find((l) => l.id === onde)
    if (parada && !p.boss) {
      const cor = dono?.cor ?? '#9ca3af'
      return [{ ...p, sala: parada.sala, cor, titulo: p.name ?? dono?.nome ?? 'Equipe', pos: parada.pos, giro: parada.giro, pose: parada.pose, tampo: 0.75, alcance: 0.6, ...(parada.apoio && { apoio: parada.apoio }) }]
    }
    const s = planta.salas.find((x) => x.postos.some((q) => q.endereco === onde))
    const posto = s?.postos.find((q) => q.endereco === onde)
    if (!s || !posto) return []
    const recuo = Math.hypot(posto.assento[0] - posto.mesa[0], posto.assento[1] - posto.mesa[1])
    const gerente = !!s.sala.chefe && recuo > 0.78
    const emPe = p.status === 'waiting' || p.status === 'idle' || p.agent === 'robo'
    const fora = 0.66 * ladoDeFora(posto, s.x)
    // sem posto certo, a etiqueta diz só o projeto; a cor é sempre a do projeto
    const noPosto = p.post !== undefined && `${p.project}/${p.post}` === posto.endereco
    return [{
      ...p, sala: s.sala.id, cor: (dono ?? s.sala).cor, titulo: p.name ? p.name : p.boss ? 'Ajudante' : noPosto ? posto.nome : (dono ?? s.sala).nome,
      posto, tampo: gerente ? 0.72 : 0.75, alcance: recuo - 0.16,
      pose: p.agent === 'robo' ? 'olhando' : p.status,
      // de pé: ao lado da cadeira, meio de frente para a porta, que é de onde a câmera olha
      pos: emPe ? juntoDe(posto, p.agent === 'robo' ? -fora : fora, -0.12) : posto.assento,
      giro: !emPe || p.agent === 'robo' ? posto.olhar : s.fileira === 'norte' ? 0.35 : Math.PI - 0.35,
    }]
  })
}
