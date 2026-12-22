import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import type { Group, SkinnedMesh } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Colocada } from '../vida/lugares'
import { aproximar, lerCorpo, posar } from './poses'

const semAnimacao = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const QUADRO = 1000 / 30

/** Enquanto alguém se mexe, no máximo 30 quadros por segundo. Com todos parados ou a aba escondida, nenhum. */
function Ritmo({ ativo }: { ativo: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (!ativo || semAnimacao()) return
    const t = setInterval(() => { if (!document.hidden) invalidate() }, QUADRO)
    return () => clearInterval(t)
  }, [ativo, invalidate])
  return null
}

function Personagem({ p }: { p: Colocada }) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}pessoas/${p.agent}.glb`, false, false)
  const { gl, invalidate } = useThree()
  const grupo = useRef<Group>(null)
  const feito = useMemo(() => {
    const boneco = clone(scene)
    boneco.traverse((o) => {
      const m = o as SkinnedMesh
      if (m.isSkinnedMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.raycast = () => {} }
    })
    return { boneco, corpo: lerCorpo(boneco) }
  }, [scene])
  // cada um começa num ponto diferente, para ninguém digitar igual
  const fase = useMemo(() => [...p.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) / 10, [p.id])
  const estado = useRef({ chegou: false, sombra: true })

  useLayoutEffect(() => { estado.current.sombra = true; invalidate() }, [p.status, p.pos[0], p.pos[1], invalidate])
  useFrame(({ clock }, delta) => {
    const g = grupo.current!, e = estado.current, parado = semAnimacao()
    const k = !e.chegou || parado ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 7)
    g.position.x += (p.pos[0] - g.position.x) * k
    g.position.z += (p.pos[1] - g.position.z) * k
    const volta = Math.atan2(Math.sin(p.giro - g.rotation.y), Math.cos(p.giro - g.rotation.y))
    g.rotation.y += volta * k
    e.chegou = true
    // quem está sem tarefa não gasta quadro: a pose fica parada
    const t = parado ? 0.4 : p.status === 'idle' ? fase : clock.elapsedTime + fase
    const falta = aproximar(feito.corpo, posar(feito.corpo, p.status, t, p), k)
    const longe = Math.abs(p.pos[0] - g.position.x) + Math.abs(p.pos[1] - g.position.z) + Math.abs(volta) * (1 - k)
    if (e.sombra) {
      gl.shadowMap.needsUpdate = true
      if (longe > 0.01 || (p.status === 'idle' && falta > 0.01)) invalidate()
      else if (falta < 0.2) e.sombra = false
    }
  }, -1)
  return <group ref={grupo}><primitive object={feito.boneco} /></group>
}

/** Personagem que não carrega some, sem derrubar o escritório. */
class Reserva extends Component<{ children: ReactNode }, { falhou: boolean }> {
  override state = { falhou: false }
  static getDerivedStateFromError() { return { falhou: true } }
  override componentDidCatch() { console.warn('Um personagem não carregou.') }
  override render() { return this.state.falhou ? null : this.props.children }
}

export function Pessoas({ gente }: { gente: Colocada[] }) {
  const { gl, invalidate } = useThree()
  useEffect(() => { gl.shadowMap.needsUpdate = true; invalidate() }, [gente.length, gl, invalidate])
  return (
    <>
      <Ritmo ativo={gente.some((p) => p.status !== 'idle')} />
      {gente.map((p) => <Reserva key={p.id}><Suspense fallback={null}><Personagem p={p} /></Suspense></Reserva>)}
    </>
  )
}
