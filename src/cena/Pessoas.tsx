import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Group, Mesh, SkinnedMesh } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Mapa } from '../planta/caminho'
import type { Ponto } from '../planta/planta'
import { corpoDe, gestoDe, naMesa, type Gesto } from '../vida/elenco'
import type { Destino } from '../vida/joao'
import type { Colocada } from '../vida/lugares'
import { onde } from '../vida/onde'
import type { Pose } from '../vida/tipos'
import { JOAO } from '../vida/useJoao'
import { atuar, criarAtor, MEDIDAS } from './movimentos'
import { aproximar, lerCorpo, posar } from './poses'

const semAnimacao = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const QUADRO = 1000 / 30
const LENTO = 60 // milissegundos
const PASSO = 1.35 // metros por segundo
const PERTO = 1.1 // até aqui é só levantar ou sentar, sem caminhar
const ALTURA: Partial<Record<Pose | Gesto, number>> = {
  waiting: 2.1, typing: 1.55, thinking: 1.55, shell: 1.55, sentado: 1.55, Computador: 1.75, Analisando: 1.75, Esperando: 1.75, Sentado: 1.85, Videogame: 1.85,
}

/** Quem está andando, mudando de pose ou tocando um movimento gravado. Enquanto houver alguém aqui, a tela redesenha. */
const mexendo = new Set<string>()

/**
 * No máximo 30 quadros por segundo, e nenhum com todos parados ou a aba escondida.
 * Em aparelho fraco, descansa entre um quadro e outro o tempo que o quadro levou: a página continua respondendo.
 */
function Ritmo({ ativo }: { ativo: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (semAnimacao()) return
    let espera: ReturnType<typeof setTimeout>, pedido = 0
    const quadro = () => {
      if (!(ativo || mexendo.size) || document.hidden) { espera = setTimeout(quadro, QUADRO); return }
      const inicio = performance.now()
      invalidate()
      // o segundo aviso do navegador só vem depois que o quadro pedido foi desenhado
      pedido = requestAnimationFrame(() => {
        pedido = requestAnimationFrame(() => {
          const levou = performance.now() - inicio
          espera = setTimeout(quadro, levou > LENTO ? Math.min(levou, 1000) : Math.max(0, QUADRO - levou - 4))
        })
      })
    }
    quadro()
    return () => { clearTimeout(espera); cancelAnimationFrame(pedido) }
  }, [ativo, invalidate])
  return null
}

type Corpo = {
  id: string; arquivo: string; pos: Ponto; giro: number; tampo?: number; alcance?: number
  pose?: Pose
  /** No lugar da pose, para quem traz os movimentos no arquivo. */
  movimento?: Gesto
  /** Metros acima do chão, para a mão acertar uma mesa de outra altura. */
  sobe?: number
  /** Metros à frente do lugar, só depois de chegar: é como o baixinho sobe no móvel sem atravessar a lateral. */
  frente?: number
  /** De onde aparece; sem isso, já surge no lugar. */
  vemDe?: Ponto | undefined
  chegou?: (() => void) | undefined
  /** Muda quando há uma ordem nova, mesmo que seja para o mesmo lugar. */
  ordem?: unknown
}

const giroAte = (de: number, ate: number) => Math.atan2(Math.sin(ate - de), Math.cos(ate - de))

function Personagem({ c, mapa }: { c: Corpo; mapa: Mapa }) {
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}pessoas/${c.arquivo}.glb?${import.meta.env.VITE_PESSOAS[c.arquivo]}`, false, false)
  const { gl, invalidate } = useThree()
  const medida = MEDIDAS[c.arquivo]
  const grupo = useRef<Group>(null), mancha = useRef<Mesh>(null)
  const feito = useMemo(() => {
    const boneco = clone(scene), malhas: SkinnedMesh[] = []
    boneco.traverse((o) => {
      const m = o as SkinnedMesh
      if (m.isSkinnedMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.raycast = () => {}; malhas.push(m) }
    })
    return { boneco, malhas, corpo: lerCorpo(boneco), ator: animations.length && medida ? criarAtor(boneco, animations, medida.volta) : null }
  }, [scene, animations, medida])
  // cada um começa num ponto diferente, para ninguém digitar igual
  const fase = useMemo(() => [...c.id].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 997, 7) / 10, [c.id])
  const e = useRef({ nasceu: false, rota: null as Ponto[] | null, nova: false, assentou: false, andado: 0, t: 0, avisar: false }).current

  // destino novo: perto, só muda de posição; longe, vai andando
  useLayoutEffect(() => {
    const g = grupo.current!
    e.avisar = true
    if (!e.nasceu) {
      const [x, z] = c.vemDe ?? c.pos
      g.position.set(x, 0, z); g.rotation.y = c.giro
    }
    const aqui: Ponto = [g.position.x, g.position.z]
    e.rota = !semAnimacao() && Math.hypot(c.pos[0] - aqui[0], c.pos[1] - aqui[1]) > PERTO ? mapa.rota(aqui, c.pos).slice(1) : null
    e.nova = true; e.assentou = false
    mexendo.add(c.id); invalidate()
  }, [c.pos[0], c.pos[1], c.giro, c.pose, c.movimento, c.ordem, c.id, mapa, e, invalidate])
  useEffect(() => () => { mexendo.delete(c.id); onde.delete(c.id) }, [c.id])

  useFrame((_, delta) => {
    const g = grupo.current!, parado = semAnimacao(), dt = Math.min(delta, 0.1)
    e.t += dt
    // a aba ficou escondida no meio do caminho: já chegou
    if (e.rota && !e.nova && delta > 2) { const f = e.rota.at(-1)!; g.position.set(f[0], 0, f[1]); e.rota = null }
    let resta = e.nova ? 0 : (medida?.passo ?? PASSO) * dt
    e.nova = false
    const [dx, dz] = e.rota?.[0] ? [e.rota[0][0] - g.position.x, e.rota[0][1] - g.position.z] : [0, 0]
    if (e.rota && Math.hypot(dx, dz) > 0.01) {
      const vira = giroAte(g.rotation.y, Math.atan2(dx, dz))
      g.rotation.y += vira * (1 - Math.exp(-dt * 9))
      if (Math.abs(vira) > 1.2) resta *= 0.25 // vira antes de seguir
    }
    while (e.rota && resta > 0) {
      const p = e.rota[0]
      if (!p) { e.rota = null; break }
      const d = Math.hypot(p[0] - g.position.x, p[1] - g.position.z), a = Math.min(d, resta)
      if (d > 1e-4) { g.position.x += ((p[0] - g.position.x) / d) * a; g.position.z += ((p[1] - g.position.z) / d) * a }
      e.andado += a; resta -= a
      if (d - a < 1e-3) e.rota.shift()
      if (!e.rota.length) e.rota = null
    }
    const anda = !!e.rota, k = !e.nasceu || parado ? 1 : 1 - Math.exp(-dt * (anda ? 14 : 7))
    let longe = 0
    if (!anda) {
      const vira = giroAte(g.rotation.y, c.giro)
      const x = c.pos[0] + Math.sin(c.giro) * (c.frente ?? 0), z = c.pos[1] + Math.cos(c.giro) * (c.frente ?? 0)
      g.position.x += (x - g.position.x) * k; g.position.z += (z - g.position.z) * k; g.rotation.y += vira * k
      longe = Math.abs(x - g.position.x) + Math.abs(z - g.position.z) + Math.abs(vira) * (1 - k)
    }
    g.position.y += ((anda ? 0 : c.sobe ?? 0) - g.position.y) * k
    e.nasceu = true
    const pose = c.pose ?? 'idle', movimento = c.movimento ?? 'Parado'
    const falta = feito.ator ? atuar(feito.ator, anda ? 'Andando' : movimento, dt, e.andado, parado)
      : aproximar(feito.corpo, posar(feito.corpo, anda ? 'andando' : pose, parado ? 0.4 : fase + e.t, { tampo: c.tampo ?? 0.75, alcance: c.alcance ?? 0.6 }, e.andado), k)
    const baixinho = medida?.etiqueta
    onde.set(c.id, [g.position.x, baixinho ? g.position.y + (baixinho[anda ? 'Parado' : movimento] ?? baixinho.Parado) : anda ? 2 : ALTURA[feito.ator ? movimento : pose] ?? 1.98, g.position.z])

    // andando, a sombra é uma mancha no chão: refazer a do prédio a cada passo sairia caro
    const sombra = feito.malhas[0]?.castShadow
    if (anda === sombra) { feito.malhas.forEach((m) => { m.castShadow = !anda }); gl.shadowMap.needsUpdate = true }
    mancha.current!.visible = anda
    if (!anda && !e.assentou) {
      gl.shadowMap.needsUpdate = true
      if (longe < 0.01 && falta < 0.25) {
        e.assentou = true
        // quem tem movimento gravado segue se mexendo; os outros só se houver alguém trabalhando
        if (!feito.ator) mexendo.delete(c.id)
      }
    }
    if (!anda && longe < 0.05 && e.avisar) { e.avisar = false; c.chegou?.() }
  }, -1)
  return (
    <group ref={grupo}>
      <primitive object={feito.boneco} />
      <mesh ref={mancha} rotation-x={-Math.PI / 2} position-y={0.015} visible={false} raycast={() => null}>
        <circleGeometry args={[0.3, 20]} /><meshBasicMaterial color="#20160c" transparent opacity={0.28} depthWrite={false} />
      </mesh>
    </group>
  )
}

type Mesa = { tampo: number; alcance: number }

/** Quem tem corpo próprio traz o movimento gravado; numa mesa diferente da gravação, o corpo se ajeita para a mão cair no teclado. */
function comCorpo(p: Colocada): Pick<Corpo, 'arquivo' | 'pos' | 'pose' | 'movimento' | 'sobe' | 'frente'> {
  const arquivo = corpoDe(p)
  if (!arquivo) return { arquivo: p.agent, pos: p.pos, pose: p.pose }
  const movimento = gestoDe(p), mesa = naMesa(movimento) ? MEDIDAS[arquivo]?.mesa : undefined
  if (!mesa) return { arquivo, pos: p.pos, movimento, ...(MEDIDAS[arquivo]?.etiqueta && p.apoio) }
  return { arquivo, movimento, ...ajeitar(p, p, mesa) }
}

function ajeitar({ pos, giro }: { pos: Ponto; giro: number }, aqui: Mesa, gravada: Mesa): Pick<Corpo, 'pos' | 'sobe'> {
  const frente = aqui.alcance - gravada.alcance
  return { sobe: aqui.tampo - gravada.tampo, pos: [pos[0] + Math.sin(giro) * frente, pos[1] + Math.cos(giro) * frente] }
}

/** Personagem que não carrega some, sem derrubar o escritório. */
class Reserva extends Component<{ children: ReactNode }, { falhou: boolean }> {
  override state = { falhou: false }
  static getDerivedStateFromError() { return { falhou: true } }
  override componentDidCatch() { console.warn('Um personagem não carregou.') }
  override render() { return this.state.falhou ? null : this.props.children }
}

type Props = { gente: Colocada[]; mapa: Mapa; porta: Ponto; joao: { destino: Destino; chegou: () => void } }

export function Pessoas({ gente, mapa, porta, joao }: Props) {
  // quem fecha a sessão ainda anda até o elevador antes de sumir
  const [saindo, setSaindo] = useState<Colocada[]>([])
  const antes = useRef<Colocada[]>([])
  // quem já estava quando a tela abriu surge no lugar; quem vem depois entra pelo elevador
  const daCasa = useRef<Set<string> | null>(null)
  if (!daCasa.current && gente.length) daCasa.current = new Set(gente.map((p) => p.id))
  useLayoutEffect(() => {
    const aqui = new Set(gente.map((p) => p.id))
    const foram = antes.current.filter((p) => !aqui.has(p.id))
    setSaindo((s) => [...s.filter((p) => !aqui.has(p.id)), ...foram])
    antes.current = gente
  }, [gente])

  const { mesa, ...ate } = joao.destino
  const corpos: Corpo[] = [
    ...gente.map((p): Corpo => ({ id: p.id, ...comCorpo(p), giro: p.giro, tampo: p.tampo, alcance: p.alcance, vemDe: daCasa.current?.has(p.id) ? undefined : porta })),
    // quem volta antes de chegar ao elevador já está na lista de cima
    ...saindo.filter((p) => !gente.some((g) => g.id === p.id)).map((p): Corpo => ({ id: p.id, arquivo: corpoDe(p) ?? p.agent, pos: porta, giro: Math.PI, pose: 'idle', movimento: 'Parado', chegou: () => setSaindo((s) => s.filter((q) => q.id !== p.id)) })),
    { id: JOAO, arquivo: JOAO, ...ate, ...(mesa && ajeitar(ate, mesa, MEDIDAS[JOAO]!.mesa!)), ordem: joao.destino, chegou: joao.chegou },
  ]
  return (
    <>
      <Ritmo ativo={gente.some((p) => p.status !== 'idle')} />
      {corpos.map((c) => <Reserva key={c.id}><Suspense fallback={null}><Personagem c={c} mapa={mapa} /></Suspense></Reserva>)}
    </>
  )
}
