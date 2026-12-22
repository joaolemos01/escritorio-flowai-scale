import { useMemo } from 'react'
import { BufferAttribute, CatmullRomCurve3, Color, TubeGeometry, Vector3 } from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import marca from '../../public/marca.svg?raw'

const CORES = [new Color('#1943d3'), new Color('#38a9e1'), new Color('#a4f7ff')] as const

/** Logo em relevo, a partir do mesmo SVG do topo. Centro em (0, 0), com `largura` metros. */
function relevo(largura: number) {
  const k = largura / 710
  const tubos = new SVGLoader().parse(marca).paths.flatMap((p) => p.subPaths).map((s) => {
    const pontos = s.getSpacedPoints(90).map((p) => new Vector3((p.x - 385) * k, (285 - p.y) * k, 0))
    return new TubeGeometry(new CatmullRomCurve3(pontos, false, 'centripetal'), 180, 8 * k, 6)
  })
  const g = mergeGeometries(tubos)
  const pos = g.getAttribute('position'), cor = new Float32Array(pos.count * 3), c = new Color()
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getX(i) / largura + pos.getY(i) / (largura * 0.72)) / 2 + 0.5))
    if (t < 0.55) c.lerpColors(CORES[0], CORES[1], t / 0.55)
    else c.lerpColors(CORES[1], CORES[2], (t - 0.55) / 0.45)
    c.toArray(cor, i * 3)
  }
  g.setAttribute('color', new BufferAttribute(cor, 3))
  return g
}

export function Marca({ em, giro }: { em: [number, number, number]; giro: number }) {
  const logo = useMemo(() => relevo(1.9), [])
  return (
    <group position={em} rotation-y={giro}>
      <mesh raycast={() => null}><boxGeometry args={[2.4, 1.7, 0.06]} /><meshStandardMaterial color="#101820" roughness={0.7} /></mesh>
      <mesh geometry={logo} position-z={0.06} raycast={() => null}><meshBasicMaterial vertexColors toneMapped={false} /></mesh>
    </group>
  )
}
