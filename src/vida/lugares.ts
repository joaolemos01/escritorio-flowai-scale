import type { Planta, Ponto, Posto } from '../planta/planta'
import type { Pessoa } from './tipos'

export type Colocada = Pessoa & { sala: string; titulo: string; cor: string; posto: Posto; pos: Ponto; giro: number; tampo: number; alcance: number }
type Mesa = { sala: string; posto: Posto }

/** Quem senta em qual mesa. Cada um fica onde estava, a não ser que o trabalho dele tenha mudado de posto. */
export function sentar(gente: Pessoa[], planta: Planta, antes: ReadonlyMap<string, string>): Map<string, string> {
  const mesas = new Map<string, Mesa>()
  for (const s of planta.salas) if (s.sala.situacao === 'pronta') for (const p of s.postos) mesas.set(p.endereco, { sala: s.sala.id, posto: p })
  const lugar = new Map<string, string>(), ocupada = new Set<string>()
  const pegar = (id: string, mesa: string | undefined) => {
    if (!mesa || !mesas.has(mesa) || ocupada.has(mesa)) return false
    lugar.set(id, mesa); ocupada.add(mesa)
    return true
  }
  const livreEm = (sala: string) => [...mesas].find(([e, m]) => m.sala === sala && !ocupada.has(e))?.[0]
  const quer = (p: Pessoa) => (p.post ? `${p.project}/${p.post}` : undefined)
  // quem está sem tarefa escolhe por último
  const fila = gente.filter((p) => p.agent !== 'robo').sort((a, b) => Number(a.status === 'idle') - Number(b.status === 'idle'))
  const resto = fila.filter((p) => {
    const a = antes.get(p.id)
    return !(a && (!quer(p) || quer(p) === a) && pegar(p.id, a))
  })
  for (const p of resto) {
    pegar(p.id, quer(p)) || pegar(p.id, antes.get(p.id)) || pegar(p.id, livreEm(p.project)) || pegar(p.id, livreEm('equipe'))
  }
  return lugar
}

/** Junta cada pessoa com a mesa. O ajudante fica em pé, do outro lado de quem o chamou. */
export function colocar(gente: Pessoa[], planta: Planta, lugar: ReadonlyMap<string, string>): Colocada[] {
  return gente.flatMap((p) => {
    const mesa = lugar.get(p.boss ?? p.id)
    const s = planta.salas.find((x) => x.postos.some((q) => q.endereco === mesa))
    const posto = s?.postos.find((q) => q.endereco === mesa)
    if (!s || !posto) return []
    const recuo = Math.hypot(posto.assento[0] - posto.mesa[0], posto.assento[1] - posto.mesa[1])
    const gerente = !!s.sala.chefe && recuo > 0.78
    const emPe = p.status === 'waiting' || p.status === 'idle' || p.agent === 'robo'
    const c = Math.cos(posto.olhar), n = Math.sin(posto.olhar)
    // de pé: a pessoa do lado de fora da ilha, o ajudante do lado de dentro
    const fora = (posto.mesa[0] - s.x) * c >= 0 ? 0.66 : -0.66
    const [dx, dz] = emPe ? [p.agent === 'robo' ? -fora : fora, -0.12] : [0, 0]
    // sem posto certo, a etiqueta diz só o projeto; a cor é sempre a do projeto
    const dono = planta.salas.find((x) => x.sala.id === p.project)?.sala ?? s.sala
    const noPosto = p.post !== undefined && `${p.project}/${p.post}` === posto.endereco
    return [{
      ...p, sala: s.sala.id, cor: dono.cor, titulo: p.boss ? 'Ajudante' : noPosto ? posto.nome : dono.nome, posto, tampo: gerente ? 0.72 : 0.75, alcance: recuo - 0.16,
      pos: [posto.assento[0] + dx * c + dz * n, posto.assento[1] - dx * n + dz * c] as Ponto,
      giro: !emPe || p.agent === 'robo' ? posto.olhar : s.fileira === 'norte' ? 0.35 : Math.PI - 0.35,
    }]
  })
}
