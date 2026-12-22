import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { enquadrar } from '../src/cena/enquadrar'

it.each([[1600, 900, 260, 42], [1100, 800, 260, 42], [390, 780, 0, 42], [1920, 1080, 260, 66]])('o prédio cabe na tela %i × %i', (largura, altura, livreEsq, comprimento) => {
  const min = new Vector3(0, 0, -7.5), max = new Vector3(comprimento, 2.6, 7.5)
  const e = enquadrar(min, max, 0.3, 0.8, 28, { largura, altura, livreEsq, margem: 24 })
  const cam = new PerspectiveCamera(28, largura / altura, 0.1, 2000)
  cam.position.copy(e.alvo).addScaledVector(e.dir, e.dist)
  cam.lookAt(e.alvo)
  cam.position.add(new Vector3(e.ox, e.oy, 0).applyQuaternion(cam.quaternion))
  cam.updateMatrixWorld()
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
    const p = new Vector3(x, y, z).project(cam)
    expect((p.x + 1) / 2 * largura).toBeGreaterThan(livreEsq)
    expect(p.x).toBeLessThan(1)
    expect(Math.abs(p.y)).toBeLessThan(1)
  }
})
