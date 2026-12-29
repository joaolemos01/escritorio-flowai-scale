import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Mapa } from '../planta/caminho'
import type { Planta } from '../planta/planta'
import type { Parada } from '../planta/pontos'
import { decidir, naSala, sentarNaGerencia, type Destino } from './joao'
import type { Colocada } from './lugares'

export const JOAO = 'joao'

/** O personagem do João: chega num lugar, fica um pouco, escolhe o próximo. Com trabalho na gerência, vai para a mesa e fica até acabar. */
export function useJoao(planta: Planta, gente: Colocada[], livres: Parada[], mapa: Mapa, mesa?: Colocada) {
  const agora = useRef(gente)
  agora.current = gente
  const inicio = useMemo((): Destino => {
    const s = planta.salas.find((x) => x.sala.id === 'recepcao') ?? planta.salas[0]!
    return { alvo: s.sala.id, pos: mapa.perto(s.porta), giro: s.fileira === 'norte' ? 0 : Math.PI, movimento: 'Parado', fala: 'Dando uma volta', dura: 2 }
  }, [planta, mapa])
  const [destino, setDestino] = useState(inicio)
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined)

  const pressa = useRef(false)

  const seguir = useCallback(() => {
    // com pressa, vale voltar em quem ele acabou de visitar: pode ter sido essa pessoa que chamou
    const comPressa = pressa.current
    pressa.current = false
    setDestino((d) => decidir({ gente: agora.current, planta, livres, mapa, ultimo: comPressa ? null : d.alvo }))
  }, [planta, livres, mapa])
  const chegou = useCallback(() => {
    if (pressa.current || destino.mesa) return
    clearTimeout(relogio.current)
    relogio.current = setTimeout(seguir, destino.dura * 1000)
  }, [destino, seguir])
  useEffect(() => () => clearTimeout(relogio.current), [])

  // o lugar e a frase dizem se algo mudou; a lista vem nova a cada aviso
  const naMesa = useRef(mesa)
  naMesa.current = mesa
  const trabalho = mesa && `${mesa.posto!.endereco} ${mesa.task}`
  useEffect(() => {
    if (!trabalho) return
    clearTimeout(relogio.current)
    pressa.current = false
    setDestino(sentarNaGerencia(naMesa.current!))
    return () => { relogio.current = setTimeout(seguir, 1500) }
  }, [trabalho, seguir])

  // alguém passou a esperar por ele, ou foi para os jogos: ele larga o passeio e vai
  const chamados = gente.filter((p) => p.status === 'waiting').length, jogando = naSala(gente, 'jogos').length
  const antes = useRef({ chamados: 0, jogando: 0 })
  useEffect(() => {
    const a = antes.current
    antes.current = { chamados, jogando }
    const atendendo = destino.fala === 'Atendendo'
    if (trabalho) return
    if ((chamados > a.chamados && !atendendo) || (jogando > a.jogando && !chamados && destino.alvo !== 'jogos')) {
      clearTimeout(relogio.current)
      pressa.current = true
      relogio.current = setTimeout(seguir, 1500)
    }
  }, [chamados, jogando, destino, seguir, trabalho])

  return { destino, chegou }
}
