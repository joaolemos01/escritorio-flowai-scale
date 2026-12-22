import { useProgress } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'
import type { Sala } from '../dados/tipos'
import { DEMO } from '../vida/demo'
import type { Colocada } from '../vida/lugares'
import type { Ligacao } from '../vida/useGente'

/** Endereço de volta, quando o escritório está publicado dentro do site. */
const VOLTAR: string = import.meta.env.VITE_VOLTAR ?? ''
const CREDITOS = 'https://github.com/joaolemos01/escritorio-flowai-scale/blob/main/CREDITOS.md'

/** Na demonstração, quem olha não é o dono do escritório. */
const ESPERANDO = DEMO ? 'chamando o João' : 'esperando você'

/** Resumo de uma sala: quem espera vem antes de quem trabalha. */
export function resumo(gente: Colocada[], sala: string): { texto: string; espera: boolean } | null {
  const aqui = gente.filter((p) => p.sala === sala && !p.boss)
  const espera = aqui.filter((p) => p.status === 'waiting').length, faz = aqui.filter((p) => p.status !== 'idle').length
  if (espera) return { texto: `${espera} ${ESPERANDO}`, espera: true }
  if (faz) return { texto: `${faz} trabalhando`, espera: false }
  return aqui.length ? { texto: `${aqui.length} na pausa`, espera: false } : null
}

const situacao = (s: Sala) =>
  s.situacao === 'em-obras' ? 'em obras' : s.postos.length ? `${s.postos.length} postos` : 'área comum'

const LIGACAO: Partial<Record<Ligacao, string>> = { ligada: 'Ao vivo', desligada: 'Sem ligação com o Claude Code' }

export function Topo({ ligacao, gente, abrir }: { ligacao: Ligacao; gente: Colocada[]; abrir: (id: string) => void }) {
  const espera = gente.filter((p) => p.status === 'waiting')
  return (
    <header className="topo">
      <img src={`${import.meta.env.BASE_URL}marca.svg`} alt="" width="34" height="24" />
      <h1>Escritório <span>FlowAI Scale</span></h1>
      {LIGACAO[ligacao] && <p className={`ligacao ${ligacao}`} role="status">{LIGACAO[ligacao]}</p>}
      {ligacao === 'demo' && <p className="ligacao demo">Demonstração<span>, com pessoas de exemplo</span></p>}
      {espera[0] && <button type="button" className="chamado" onClick={() => abrir(espera[0]!.sala)}>{espera.length} {ESPERANDO}</button>}
    </header>
  )
}

export function Voltar() {
  return VOLTAR ? <a className="voltar" href={VOLTAR}>Voltar ao site</a> : null
}

export function Carregando() {
  const { active, progress } = useProgress()
  // quem chega depois carrega sem cobrir a tela de novo
  const [pronto, setPronto] = useState(false)
  useEffect(() => { if (!active && progress === 100) setPronto(true) }, [active, progress])
  if (pronto) return null
  return <p className="carregando" role="status">Montando o escritório… {Math.round(progress)}%</p>
}

type Navegar = { aberta: string | null; abrir: (id: string | null) => void }

export function Lista({ salas, gente, aberta, abrir }: Navegar & { salas: Sala[]; gente: Colocada[] }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [aberta])
  const grupo = (titulo: string, tipo: Sala['tipo']) => (
    <section>
      <h2>{titulo}</h2>
      <ul>
        {salas.filter((s) => s.tipo === tipo).map((s) => [s, resumo(gente, s.id)] as const).map(([s, r]) => (
          <li key={s.id}>
            <button type="button" aria-pressed={aberta === s.id} onClick={() => abrir(aberta === s.id ? null : s.id)}>
              <i style={{ background: s.cor }} />
              <b>{s.nome}</b>
              <small className={r ? (r.espera ? 'espera' : 'ativo') : undefined}>{r?.texto ?? situacao(s)}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <nav ref={ref} className="lista" aria-label="Salas">
      {grupo('Projetos', 'projeto')}
      {grupo('Para todos', 'comum')}
      <button type="button" className="ver-tudo" disabled={!aberta} onClick={() => abrir(null)}>Ver tudo <kbd>Esc</kbd></button>
      <a className="creditos" href={CREDITOS} target="_blank" rel="noopener noreferrer">Peças 3D: Polyfork, CC BY 4.0</a>
    </nav>
  )
}

export function Cartao({ sala, gente, fechar }: { sala: Sala; gente: Colocada[]; fechar: () => void }) {
  return (
    <aside className="cartao" aria-live="polite" style={{ '--cor': sala.cor } as React.CSSProperties}>
      <button type="button" className="fechar" aria-label="Fechar" onClick={fechar}>×</button>
      <h2>{sala.nome}</h2>
      <p>{sala.descricao}</p>
      {sala.postos.length > 0 && gente.length === 0 && <ol>{sala.postos.map((p) => <li key={p}>{p}</li>)}</ol>}
      {sala.qa && <p className="qa">Passa pelo QA antes de sair</p>}
      {gente.length > 0 ? (
        <ul className="gente">{gente.map((p) => <li key={p.id} className={p.status}><b>{p.titulo}</b> {p.task}</li>)}</ul>
      ) : <p className="vazio">{sala.situacao === 'em-obras' ? 'Sala em obras' : 'Ninguém aqui agora'}</p>}
    </aside>
  )
}
