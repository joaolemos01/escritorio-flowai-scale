import type { SalaPosta } from '../planta/planta'

type Peca = [x: number, y: number, largura: number, altura: number, cor: string]

// Metros, a partir do centro da peça na parede.
const SITE: Peca[] = [
  [0, -0.06, 2.04, 1.12, '#f7f9fb'],
  [0, 0.4, 2.04, 0.13, '#1943d3'], [-0.8, 0.4, 0.26, 0.05, '#ffffff'], [0.75, 0.4, 0.3, 0.05, '#a4f7ff'],
  [-0.52, 0.17, 0.8, 0.09, '#22303d'], [-0.62, 0.04, 0.6, 0.05, '#93a3b1'], [-0.75, -0.1, 0.34, 0.1, '#38a9e1'],
  [0.5, 0.06, 0.8, 0.44, '#bfe6fa'], [0.62, 0.02, 0.36, 0.36, '#38a9e1'],
  [-0.62, -0.41, 0.54, 0.26, '#dfe7ee'], [0, -0.41, 0.54, 0.26, '#dfe7ee'], [0.62, -0.41, 0.54, 0.26, '#dfe7ee'],
]
const DIGITANDO: Peca[] = [[-0.36, 0, 0.17, 0.17, '#22c55e'], [0, 0, 0.17, 0.17, '#22c55e'], [0.36, 0, 0.17, 0.17, '#22c55e']]
/** Calendário de postagens: cada quadrado colorido é um dia com algo marcado. */
const VAZIO = '#dfe7ee'
const CALENDARIO: Peca[] = [
  [0, 0, 1.06, 0.64, '#f7f9fb'], [0, 0.265, 1.06, 0.11, '#06b6d4'], [-0.32, 0.265, 0.3, 0.035, '#ffffff'],
  ...['#ff4b4b', VAZIO, '#e1499a', '#3b7bf6', VAZIO, VAZIO, '#22303d', '#ff4b4b', VAZIO, '#e1499a', '#3b7bf6', VAZIO, VAZIO, '#22303d', VAZIO]
    .map((cor, i): Peca => [-0.4 + (i % 5) * 0.2, 0.12 - Math.floor(i / 5) * 0.165, 0.155, 0.125, cor]),
]

function Painel({ sala, x, y, pecas, bolas }: { sala: SalaPosta; x: number; y: number; pecas: Peca[]; bolas?: boolean }) {
  const s = sala.fileira === 'norte' ? 1 : -1
  return (
    <group position={[sala.x + x * s, y, sala.z - 2.86 * s]} rotation-y={s === 1 ? 0 : Math.PI}>
      {pecas.map(([px, py, w, h, cor], i) => (
        <mesh key={i} position={[px, py, i * 0.002]} raycast={() => null}>
          {bolas ? <circleGeometry args={[w / 2, 24]} /> : <planeGeometry args={[w, h]} />}
          <meshBasicMaterial color={cor} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/** O que aparece dentro das janelas de navegador e do balão, que vêm vazios. */
export function Detalhes({ salas }: { salas: SalaPosta[] }) {
  return salas.map((s) =>
    s.sala.id === 'sites' ? <Painel key="site" sala={s} x={-1.4} y={1.65} pecas={SITE} />
      : s.sala.id === 'postagem' ? <Painel key="calendario" sala={s} x={2.15} y={1.775} pecas={CALENDARIO} />
      : s.sala.id === 'whatsapp' ? <Painel key="balao" sala={s} x={-0.9} y={1.78} pecas={DIGITANDO} bolas /> : null)
}
