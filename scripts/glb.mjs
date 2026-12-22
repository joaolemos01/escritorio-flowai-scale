// Escreve um personagem .glb: uma malha só, cor por vértice, esqueleto sem giros.
import { writeFileSync } from 'node:fs'

/**
 * malha: { pos, nor, cor (linear, 0 a 1), jun (4 por vértice), pes (4 por vértice, 0 a 1) }
 * ossos: [{ nome, pai (índice ou undefined), em: [x, y, z] no mundo }]
 */
export function escreverGlb(arquivo, malha, ossos, copyright) {
  const V = malha.pos.length / 3, nor = [], cor = [], pes = [], jun = [...malha.jun]
  for (let i = 0; i < V; i++) {
    nor.push(...malha.nor.slice(i * 3, i * 3 + 3).map((x) => Math.round(x * 127)), 0)
    cor.push(...malha.cor.slice(i * 3, i * 3 + 3).map((x) => Math.round(Math.min(1, Math.max(0, x)) * 65535)), 65535)
    const q = malha.pes.slice(i * 4, i * 4 + 4), soma = q.reduce((a, x) => a + x, 0) || 1, u = q.map((x) => Math.round((x / soma) * 255))
    u[u.indexOf(Math.max(...u))] += 255 - u.reduce((a, x) => a + x, 0)
    u.forEach((x, z) => { if (!x) jun[i * 4 + z] = 0 })
    pes.push(...u)
  }
  const ext = (f, ini) => [0, 1, 2].map((e) => malha.pos.reduce((a, x, i) => (i % 3 === e ? f(a, x) : a), ini))
  const inv = ossos.flatMap(({ em: [x, y, z] }) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1])
  const partes = [new Float32Array(malha.pos), new Int8Array(nor), new Uint16Array(cor), new Uint8Array(jun), new Uint8Array(pes), new Float32Array(inv)]
  const passo = [12, 4, 8, 4, 4, 0]
  let byte = 0
  const vistas = partes.map((p, i) => {
    const r = { buffer: 0, byteOffset: byte, byteLength: p.byteLength, ...(passo[i] && { byteStride: passo[i], target: 34962 }) }
    byte += p.byteLength
    return r
  })
  const ac = (bufferView, componentType, type, extra = {}) => ({ bufferView, componentType, type, count: V, ...extra })
  const json = {
    asset: { version: '2.0', generator: 'escritorio-flowai-scale', copyright },
    scene: 0, scenes: [{ nodes: [0, ossos.length] }],
    nodes: [
      ...ossos.map((o, i) => {
        const p = o.em.map((v, e) => +(v - (o.pai === undefined ? 0 : ossos[o.pai].em[e])).toFixed(5))
        const filhos = ossos.flatMap((f, k) => (f.pai === i ? [k] : []))
        return { name: o.nome, translation: p, ...(filhos.length && { children: filhos }) }
      }),
      { name: 'corpo', mesh: 0, skin: 0 },
    ],
    skins: [{ joints: ossos.map((_, i) => i), inverseBindMatrices: 5, skeleton: 0 }],
    materials: [{ name: 'corpo', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.85 } }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2, JOINTS_0: 3, WEIGHTS_0: 4 }, material: 0 }] }],
    extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
    accessors: [
      ac(0, 5126, 'VEC3', { min: ext(Math.min, Infinity), max: ext(Math.max, -Infinity) }), ac(1, 5120, 'VEC3', { normalized: true }),
      ac(2, 5123, 'VEC4', { normalized: true }), ac(3, 5121, 'VEC4'), ac(4, 5121, 'VEC4', { normalized: true }),
      { ...ac(5, 5126, 'MAT4'), count: ossos.length },
    ],
    bufferViews: vistas, buffers: [{ byteLength: byte }],
  }
  let t = Buffer.from(JSON.stringify(json)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)])
  const bin = Buffer.concat(partes.map((p) => Buffer.from(p.buffer)))
  const cab = Buffer.alloc(20); cab.write('glTF'); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + t.length + bin.length, 8); cab.writeUInt32LE(t.length, 12); cab.write('JSON', 16)
  const cb = Buffer.alloc(8); cb.writeUInt32LE(bin.length, 0); cb.write('BIN\0', 4)
  const pronto = Buffer.concat([cab, t, cb, bin])
  writeFileSync(arquivo, pronto)
  return { kb: Math.round(pronto.length / 1024), triangulos: V / 3 }
}
