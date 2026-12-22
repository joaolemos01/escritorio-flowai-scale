import { useProgress } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import type { Sala } from '../dados/tipos'

/** Endereço de volta, quando o escritório está publicado dentro do site. */
const VOLTAR: string = import.meta.env.VITE_VOLTAR ?? ''
const CREDITOS = 'https://github.com/joaolemos01/escritorio-flowai-scale/blob/main/CREDITOS.md'

const situacao = (s: Sala) =>
  s.situacao === 'em-obras' ? 'em obras' : s.postos.length ? `${s.postos.length} postos` : 'área comum'

export function Topo() {
  return (
    <header className="topo">
      <img src={`${import.meta.env.BASE_URL}marca.svg`} alt="" width="34" height="24" />
      <h1>Escritório <span>FlowAI Scale</span></h1>
    </header>
  )
}

export function Voltar() {
  return VOLTAR ? <a className="voltar" href={VOLTAR}>Voltar ao site</a> : null
}

export function Carregando() {
  const { active, progress } = useProgress()
  if (!active && progress === 100) return null
  return <p className="carregando" role="status">Montando o escritório… {Math.round(progress)}%</p>
}

type Navegar = { aberta: string | null; abrir: (id: string | null) => void }

export function Lista({ salas, aberta, abrir }: Navegar & { salas: Sala[] }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [aberta])
  const grupo = (titulo: string, tipo: Sala['tipo']) => (
    <section>
      <h2>{titulo}</h2>
      <ul>
        {salas.filter((s) => s.tipo === tipo).map((s) => (
          <li key={s.id}>
            <button type="button" aria-pressed={aberta === s.id} onClick={() => abrir(aberta === s.id ? null : s.id)}>
              <i style={{ background: s.cor }} />
              <b>{s.nome}</b>
              <small>{situacao(s)}</small>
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

export function Cartao({ sala, fechar }: { sala: Sala; fechar: () => void }) {
  return (
    <aside className="cartao" aria-live="polite" style={{ '--cor': sala.cor } as React.CSSProperties}>
      <button type="button" className="fechar" aria-label="Fechar" onClick={fechar}>×</button>
      <h2>{sala.nome}</h2>
      <p>{sala.descricao}</p>
      {sala.postos.length > 0 && <ol>{sala.postos.map((p) => <li key={p}>{p}</li>)}</ol>}
      {sala.qa && <p className="qa">Passa pelo QA antes de sair</p>}
      <p className="vazio">{sala.situacao === 'em-obras' ? 'Sala em obras' : 'Nenhum agente aqui ainda'}</p>
    </aside>
  )
}
