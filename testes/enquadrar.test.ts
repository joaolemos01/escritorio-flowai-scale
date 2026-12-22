import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { enquadrar } from '../src/cena/enquadrar'

it.each([
  [1600, 900, 260, 0, 0, 0.3, 42], [1100, 800, 260, 0, 0, 0.3, 42], [1920, 1080, 260, 0, 0, 0.3, 66],
  [390, 780, 0, 60, 80, -1.25, 42], [360, 640, 0, 60, 80, -1.25, 42], [844, 390, 0, 56, 72, 0.3, 42],
])('o prédio cabe na tela %i × %i', (largura, altura, esq, topo, baixo, azimute, comprimento) => {
  const min = new Vector3(0, 0, -7.5), max = new Vector3(comprimento, 2.6, 7.5)
  const e = enquadrar(min, max, azimute, 0.8, 28, { largura, altura, esq, dir: 0, topo, baixo, margem: 12 })
  const cam = new PerspectiveCamera(28, largura / altura, 0.1, 2000)
  cam.position.copy(e.alvo).addScaledVector(e.dir, e.dist)
  cam.lookAt(e.alvo)
  cam.position.add(new Vector3(e.ox, e.oy, 0).applyQuaternion(cam.quaternion))
  cam.updateMatrixWorld()
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
    const p = new Vector3(x, y, z).project(cam)
    expect((p.x + 1) / 2 * largura).toBeGreaterThan(esq)
    expect(p.x).toBeLessThan(1)
    expect((1 - p.y) / 2 * altura).toBeGreaterThan(topo)
    expect((1 + p.y) / 2 * altura).toBeGreaterThan(baixo)
  }
})
