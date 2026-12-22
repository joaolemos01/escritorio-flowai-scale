import { useGLTF } from '@react-three/drei'
import { Component, Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useThree } from '@react-three/fiber'
import { InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Material } from 'three'
import { MODELOS, type NomeModelo } from '../dados/modelos'
import type { MovelNoMundo } from '../planta/planta'

const CIMA = new Vector3(0, 1, 0)

function matriz(m: MovelNoMundo) {
  const [bx, by, bz] = MODELOS[m.modelo].base
  return new Matrix4()
    .compose(new Vector3(...m.pos), new Quaternion().setFromAxisAngle(CIMA, m.giro), new Vector3().setScalar(m.escala))
    .multiply(new Matrix4().makeTranslation(-bx, -by, -bz))
}

/** Uma malha desenhada uma vez só para todas as cópias. */
function Copias({ malha, material, local, moveis }: { malha: BufferGeometry; material: Material | Material[]; local: Matrix4; moveis: MovelNoMundo[] }) {
  const ref = useRef<InstancedMesh>(null)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const alvo = ref.current!
    moveis.forEach((m, i) => alvo.setMatrixAt(i, matriz(m).multiply(local)))
    alvo.instanceMatrix.needsUpdate = true
    alvo.computeBoundingSphere()
    invalidate()
  }, [moveis, local, invalidate])
  return <instancedMesh ref={ref} args={[malha, material, moveis.length]} castShadow receiveShadow raycast={() => null} />
}

function Modelo({ nome, moveis }: { nome: NomeModelo; moveis: MovelNoMundo[] }) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}${MODELOS[nome].arquivo}`, false, false)
  const partes = useMemo(() => {
    scene.updateMatrixWorld(true)
    const achadas: Mesh[] = []
    scene.traverse((o) => { if ((o as Mesh).isMesh) achadas.push(o as Mesh) })
    return achadas
  }, [scene])
  return partes.map((p) => <Copias key={p.uuid} malha={p.geometry} material={p.material} local={p.matrixWorld} moveis={moveis} />)
}

/** Peça que não carrega vira uma caixa neutra, sem derrubar a cena. */
class Reserva extends Component<{ nome: NomeModelo; caixa: ReactNode; children: ReactNode }, { falhou: boolean }> {
  override state = { falhou: false }
  static getDerivedStateFromError() { return { falhou: true } }
  override componentDidCatch() { console.warn(`Peça não carregou: ${MODELOS[this.props.nome].arquivo}`) }
  override render() { return this.state.falhou ? this.props.caixa : this.props.children }
}

export function Pecas({ moveis }: { moveis: MovelNoMundo[] }) {
  const grupos = useMemo(() => {
    const g = new Map<NomeModelo, MovelNoMundo[]>()
    for (const m of moveis) g.set(m.modelo, [...(g.get(m.modelo) ?? []), m])
    return [...g]
  }, [moveis])
  return grupos.map(([nome, lista]) => (
    <Reserva key={nome} nome={nome} caixa={lista.map((m, i) => {
      const [w, h, d] = MODELOS[nome].tamanho.map((v) => v * m.escala) as [number, number, number]
      return <mesh key={i} position={[m.pos[0], m.pos[1] + h / 2, m.pos[2]]} rotation-y={m.giro}><boxGeometry args={[w, h, d]} /><meshStandardMaterial color="#b9b4aa" /></mesh>
    })}>
      <Suspense fallback={null}><Modelo nome={nome} moveis={lista} /></Suspense>
    </Reserva>
  ))
}
