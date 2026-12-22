import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Color, Matrix4, type InstancedMesh } from 'three'
import { CORREDOR, SALA, type Lado, type Parede, type Planta } from '../planta/planta'

const ALTA = 2.6, MURETA = 0.32, ESP = 0.12
const BRANCO = '#efebe3', PISO = '#cfa878', VIDRO = '#9fd8f5', AZUL = '#38a9e1'
const NORMAL: Record<Lado, [number, number]> = { norte: [0, -1], sul: [0, 1], leste: [1, 0], oeste: [-1, 0] }

/** Cor da sala puxada para o tecido, para o tapete não gritar. */
const tecido = (cor: string) => `#${new Color(cor).lerp(new Color('#6d5a4c'), 0.3).getHexString()}`

type Bloco = { em: [number, number, number]; tam: [number, number, number]; cor: string }

/** Muitas caixas num desenho só. */
function Blocos({ lista, vidro, sombra }: { lista: Bloco[]; vidro?: boolean; sombra?: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const m = new Matrix4(), c = new Color()
    lista.forEach((b, i) => {
      ref.current!.setMatrixAt(i, m.makeScale(...b.tam).setPosition(...b.em))
      ref.current!.setColorAt(i, c.set(b.cor))
    })
    ref.current!.instanceMatrix.needsUpdate = true
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true
    ref.current!.computeBoundingSphere()
    invalidate()
  }, [lista, invalidate])
  return (
    <instancedMesh key={lista.length} ref={ref} args={[undefined, undefined, lista.length]} castShadow={!!sombra} receiveShadow raycast={() => null}>
      <boxGeometry />
      {vidro ? <meshStandardMaterial transparent opacity={0.28} roughness={0.1} depthWrite={false} /> : <meshStandardMaterial roughness={0.85} />}
    </instancedMesh>
  )
}

function blocosDaParede(p: Parede, alta: boolean): { solidos: Bloco[]; vidros: Bloco[] } {
  const dx = p.ate[0] - p.de[0], dz = p.ate[1] - p.de[1], x = (p.de[0] + p.ate[0]) / 2, z = (p.de[1] + p.ate[1]) / 2
  const tam = (h: number, e = ESP): [number, number, number] => [dx ? Math.abs(dx) + ESP : e, h, dz ? Math.abs(dz) + ESP : e]
  if (p.tipo === 'divisoria')
    return {
      solidos: [{ em: [x, 0.4, z], tam: tam(0.8), cor: BRANCO }, { em: [x, 1.42, z], tam: tam(0.05, 0.08), cor: '#8a6b48' }],
      vidros: [{ em: [x, 1.1, z], tam: tam(0.6, 0.04), cor: VIDRO }],
    }
  const h = alta ? ALTA : MURETA
  return { solidos: [{ em: [x, h / 2, z], tam: tam(h), cor: BRANCO }, { em: [x, h + 0.03, z], tam: tam(0.06, ESP + 0.04), cor: AZUL }], vidros: [] }
}

/** Lados do prédio virados para a câmera: ali a parede vira mureta. */
export function useLadosAbertos() {
  const [abertos, setAbertos] = useState<Record<Lado, boolean>>({ norte: false, sul: true, leste: true, oeste: false })
  const atual = useRef(abertos)
  useFrame(({ camera }) => {
    const { x, z } = camera.getWorldDirection(camera.position.clone())
    const novo = { ...atual.current }
    let mudou = false
    for (const lado of Object.keys(NORMAL) as Lado[]) {
      const [nx, nz] = NORMAL[lado]
      const v = -(x * nx + z * nz)
      const aberto = atual.current[lado] ? v > -0.03 : v > 0.03 // folga para não piscar no limite
      if (aberto !== novo[lado]) { novo[lado] = aberto; mudou = true }
    }
    if (mudou) { atual.current = novo; setAbertos(novo) }
  })
  return abertos
}

export function Predio({ planta, abertos, naParede }: { planta: Planta; abertos: Record<Lado, boolean>; naParede: Record<'norte' | 'sul', ReactNode> }) {
  const piso = useMemo(() => {
    const meio = planta.largura / 2, fundo = CORREDOR + SALA * 2
    const l: Bloco[] = [
      { em: [meio, -0.36, 0], tam: [planta.largura + 1.2, 0.5, fundo + 1.2], cor: '#1b2835' },
      { em: [meio, -0.5, 0], tam: [planta.largura + 1.26, 0.07, fundo + 1.26], cor: AZUL },
      { em: [meio, -0.05, 0], tam: [planta.largura, 0.1, CORREDOR], cor: '#dcdad4' },
    ]
    for (const { x, z, porta, sala } of planta.salas) {
      const obra = sala.situacao === 'em-obras'
      l.push({ em: [x, -0.05, z], tam: [SALA, 0.1, SALA], cor: obra ? '#a9a69f' : PISO })
      l.push({ em: [porta[0], 0.004, porta[1] - Math.sign(porta[1]) * 0.22], tam: [1.6, 0.02, 0.4], cor: tecido(sala.cor) })
      if (sala.postos.length && !obra) l.push({ em: [x, 0.008, z], tam: [3.6, 0.016, 3.4], cor: tecido(sala.cor) })
    }
    for (const [x, z] of planta.vagas) l.push({ em: [x, -0.06, z], tam: [SALA - 0.3, 0.08, SALA - 0.3], cor: '#33475a' })
    return l
  }, [planta])
  const { solidos, vidros } = useMemo(() => {
    const partes = planta.paredes.map((p) => blocosDaParede(p, !p.lado || !abertos[p.lado]))
    return { solidos: partes.flatMap((p) => p.solidos), vidros: partes.flatMap((p) => p.vidros) }
  }, [planta, abertos])
  return (
    <>
      <Blocos lista={piso} />
      <Blocos lista={solidos} sombra />
      <Blocos lista={vidros} vidro />
      <group visible={!abertos.norte}>{naParede.norte}</group>
      <group visible={!abertos.sul}>{naParede.sul}</group>
    </>
  )
}
