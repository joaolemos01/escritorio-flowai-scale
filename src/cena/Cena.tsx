import { CameraControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Box3, PerspectiveCamera, Vector3, type InstancedMesh } from 'three'
import { criarMapa } from '../planta/caminho'
import { entrada, type Parada } from '../planta/pontos'
import { separarJoao } from '../vida/joao'
import type { Colocada } from '../vida/lugares'
import { useJoao } from '../vida/useJoao'
import { SALA, type Planta, type SalaPosta } from '../planta/planta'
import { telaCompacta } from '../interface/tela'
import { Detalhes } from './Detalhes'
import { enquadrar } from './enquadrar'
import { Etiquetas, etiquetasDe, Projetor } from './Etiquetas'
import { Marca } from './Marca'
import { Pecas } from './Pecas'
import { Pessoas } from './Pessoas'
import { Predio, useLadosAbertos } from './Predio'

type Props = { planta: Planta; gente: Colocada[]; livres: Parada[]; aberta: string | null; abrir: (id: string | null) => void }
const semAnimacao = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function Camera({ planta, sala }: { planta: Planta; sala: SalaPosta | undefined }) {
  const ref = useRef<CameraControls>(null)
  const primeira = useRef(true)
  const { camera, size, invalidate } = useThree()
  useEffect(() => {
    const c = ref.current!
    c.setBoundary(new Box3(new Vector3(0, 0, -7), new Vector3(planta.largura, 1.5, 7)))
    const { fov } = camera as PerspectiveCamera
    const r = SALA / 2
    const [min, max] = sala
      ? [new Vector3(sala.x - r, 0, sala.z - r), new Vector3(sala.x + r, 2, sala.z + r)]
      : [new Vector3(0, 0, -7.8), new Vector3(planta.largura, 1.8, 7.8)]
    const { width: largura, height: altura } = size
    const compacta = telaCompacta(largura, altura), emPe = altura > largura
    const tela = compacta
      ? { largura, altura, esq: 0, dir: sala && !emPe ? 300 : 0, topo: 56, baixo: sala && emPe ? 236 : 72, margem: 10 }
      : { largura, altura, esq: 256, dir: 0, topo: 0, baixo: 0, margem: sala ? 40 : 28 }
    // em pé, o prédio fica no comprimento da tela
    const azimute = !sala ? (emPe ? -1.3 : 0.3) : sala.fileira === 'norte' ? 0.5 : Math.PI - 0.5
    const e = enquadrar(min, max, azimute, sala ? 0.8 : emPe ? 0.95 : 0.82, fov, tela)
    c.maxDistance = Math.max(e.dist * 1.6, 60)
    const voar = !primeira.current && !semAnimacao()
    primeira.current = false
    const p = e.dir.clone().multiplyScalar(e.dist).add(e.alvo)
    void c.normalizeRotations().setLookAt(p.x, p.y, p.z, e.alvo.x, e.alvo.y, e.alvo.z, voar)
    void c.setFocalOffset(e.ox, -e.oy, 0, voar)
    invalidate()
  }, [sala, planta, camera, size.width, size.height, invalidate])
  return <CameraControls ref={ref} makeDefault minDistance={4} minPolarAngle={0.15} maxPolarAngle={1.25} smoothTime={0.45} dollyToCursor />
}

function Contorno({ x, z }: { x: number; z: number }) {
  const m = SALA / 2 - 0.09
  return ([[0, -m, SALA - 0.1, 0.07], [0, m, SALA - 0.1, 0.07], [-m, 0, 0.07, SALA - 0.1], [m, 0, 0.07, SALA - 0.1]] as const).map(([dx, dz, w, d], i) => (
    <mesh key={i} position={[x + dx, 0.03, z + dz]} raycast={() => null}><boxGeometry args={[w, 0.05, d]} /><meshBasicMaterial color="#b9fc01" toneMapped={false} /></mesh>
  ))
}

/** A sombra só é refeita quando algo na cena muda, não a cada giro da câmera. */
function SombraFixa({ quando }: { quando: unknown }) {
  const { gl, invalidate, scene } = useThree()
  const pecas = useRef(-1)
  useEffect(() => { gl.shadowMap.autoUpdate = false }, [gl])
  useEffect(() => { gl.shadowMap.needsUpdate = true; invalidate() }, [gl, quando, invalidate])
  useFrame(() => {
    let n = 0
    scene.traverse((o) => { if ((o as InstancedMesh).isInstancedMesh) n++ })
    if (n !== pecas.current) { pecas.current = n; gl.shadowMap.needsUpdate = true }
  })
  return null
}

function Mundo({ planta, gente, aberta, abrir, mapa, joao }: Props & { mapa: ReturnType<typeof criarMapa>; joao: ReturnType<typeof useJoao> }) {
  const abertos = useLadosAbertos()
  const sala = planta.salas.find((s) => s.sala.id === aberta)
  const { chao, norte, sul } = useMemo(() => {
    const de = (f?: 'norte' | 'sul') => planta.salas.filter((s) => !f || s.fileira === f).flatMap((s) => s.moveis).filter((m) => m.parede === !!f)
    return { chao: de(), norte: de('norte'), sul: de('sul') }
  }, [planta])
  const recepcao = planta.salas.find((s) => s.sala.id === 'recepcao')
  const meio = planta.largura / 2
  const porta = useMemo(() => entrada(planta), [planta])
  const [sombra] = useState((): [number, number] => (telaCompacta(innerWidth, innerHeight) ? [2048, 2048] : [4096, 4096]))
  const luz = useMemo(() => new Vector3(meio + 14, 26, 12), [meio])
  return (
    <>
      <Camera planta={planta} sala={sala} />
      <hemisphereLight args={['#eaf4ff', '#7a6048', 1.5]} />
      <directionalLight position={luz} intensity={2.6} color="#ffe9cc" castShadow shadow-mapSize={sombra} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-meio - 4} shadow-camera-right={meio + 4} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-camera-far={70}
        ref={(l) => { if (l) { l.target.position.set(meio, 0, 0); l.target.updateMatrixWorld() } }} />
      <SombraFixa quando={abertos} />
      <Predio planta={planta} abertos={abertos} naParede={{ norte: <><Pecas moveis={norte} /><Detalhes salas={planta.salas} /></>, sul: <><Pecas moveis={sul} />{recepcao && <Marca em={[recepcao.x - 0.7, 1.55, recepcao.z + 2.9]} giro={Math.PI} />}</> }} />
      <Pecas moveis={chao} />
      <Pessoas gente={gente} mapa={mapa} porta={porta} joao={joao} />
      {planta.salas.map((s) => (
        <group key={s.sala.id}>
          <mesh position={[s.x, 0.5, s.z]} visible={false}
            onClick={(e) => { e.stopPropagation(); if (e.delta < 10) abrir(s.sala.id) }}
            onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
            <boxGeometry args={[SALA, 1, SALA]} /><meshBasicMaterial />
          </mesh>
        </group>
      ))}
      {sala && <Contorno x={sala.x} z={sala.z} />}
    </>
  )
}

export function Cena(props: Props) {
  const camada = useRef<HTMLDivElement>(null)
  // o Canvas pode perder a primeira medida da tela e ficar preto; medir de novo resolve
  useEffect(() => {
    const t = setTimeout(() => dispatchEvent(new Event('resize')), 0)
    return () => clearTimeout(t)
  }, [])
  const mapa = useMemo(() => criarMapa(props.planta), [props.planta])
  const { mesa, gente } = useMemo(() => separarJoao(props.gente), [props.gente])
  const joao = useJoao(props.planta, gente, props.livres, mapa, mesa)
  const fala = joao.destino.fala
  const lista = useMemo(() => etiquetasDe(props.planta, props.aberta, props.gente, fala), [props.planta, props.aberta, props.gente, fala])
  return (
    <div className="palco">
      <Canvas frameloop="demand" shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 28, near: 0.5, far: 400 }}>
        <color attach="background" args={['#080c11']} />
        <Mundo {...props} gente={gente} mapa={mapa} joao={joao} />
        <Projetor camada={camada} lista={lista} />
      </Canvas>
      <Etiquetas lista={lista} camada={camada} />
    </div>
  )
}
