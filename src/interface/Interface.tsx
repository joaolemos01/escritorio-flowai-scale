import type { Sala } from '../dados/tipos'

const situacao = (s: Sala) =>
  s.situacao === 'em-obras' ? 'em obras' : s.situacao === 'sem-moveis' ? 'sem móveis ainda' : s.postos.length ? `${s.postos.length} postos` : 'área comum'

export function Topo() {
  return (
    <header className="topo">
      <img src="./marca.svg" alt="" width="34" height="24" />
      <h1>Escritório <span>FlowAI Scale</span></h1>
    </header>
  )
}

type Navegar = { aberta: string | null; abrir: (id: string | null) => void }

export function Lista({ salas, aberta, abrir }: Navegar & { salas: Sala[] }) {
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
    <nav className="lista" aria-label="Salas">
      {grupo('Projetos', 'projeto')}
      {grupo('Para todos', 'comum')}
      <button type="button" className="ver-tudo" disabled={!aberta} onClick={() => abrir(null)}>Ver tudo <kbd>Esc</kbd></button>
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
      <p className="vazio">{sala.situacao === 'em-obras' ? 'Sala em obras' : sala.situacao === 'sem-moveis' ? 'Os móveis chegam na próxima etapa' : 'Nenhum agente aqui ainda'}</p>
    </aside>
  )
}
