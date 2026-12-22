import { PerspectiveCamera, Vector3 } from 'three'

/** Tamanho da tela e quanto a interface cobre de cada lado, em pixels. */
export type Tela = { largura: number; altura: number; esq: number; dir: number; topo: number; baixo: number; margem: number }

/**
 * Distância e deslocamento para um volume caber na parte livre da tela.
 * O deslocamento é nos eixos da câmera (direita, cima), em metros.
 */
export function enquadrar(min: Vector3, max: Vector3, azimute: number, elevacao: number, fov: number, tela: Tela) {
  const alvo = min.clone().add(max).multiplyScalar(0.5)
  const dir = new Vector3(Math.sin(azimute) * Math.cos(elevacao), Math.sin(elevacao), Math.cos(azimute) * Math.cos(elevacao))
  const cam = new PerspectiveCamera(fov, tela.largura / tela.altura, 0.1, 2000)
  const cantos = Array.from({ length: 8 }, (_, i) => new Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z))
  // parte livre, em coordenadas de tela de -1 a 1
  const esq = -1 + (2 * (tela.esq + tela.margem)) / tela.largura, dirt = 1 - (2 * (tela.dir + tela.margem)) / tela.largura
  const topo = 1 - (2 * (tela.topo + tela.margem)) / tela.altura, base = -1 + (2 * (tela.baixo + tela.margem)) / tela.altura
  const tan = Math.tan((fov * Math.PI) / 360)
  let dist = 40, ox = 0, oy = 0
  for (let k = 0; k < 40; k++) {
    cam.position.copy(alvo).addScaledVector(dir, dist)
    cam.lookAt(alvo)
    cam.position.add(new Vector3(ox, oy, 0).applyQuaternion(cam.quaternion))
    cam.updateMatrixWorld()
    const p = cantos.map((c) => c.clone().project(cam))
    const xs = p.map((v) => v.x), ys = p.map((v) => v.y)
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    ox += ((x0 + x1) / 2 - (esq + dirt) / 2) * dist * tan * cam.aspect * 0.8
    oy += ((y0 + y1) / 2 - (topo + base) / 2) * dist * tan * 0.8
    dist *= 1 + (Math.max((x1 - x0) / (dirt - esq), (y1 - y0) / (topo - base)) - 1) * 0.6
  }
  return { alvo, dir, dist, ox, oy }
}
