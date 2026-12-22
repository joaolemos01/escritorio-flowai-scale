// Prepara os personagens: uma malha só, 22 ossos, sem animações e sem maleta.
// Os originais ficam fora do repositório; sem eles, os arquivos prontos em public/pessoas continuam valendo.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Color, Matrix3, Vector3, Vector4 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const pessoas = JSON.parse(readFileSync('scripts/pessoas.json', 'utf8'))
const origem = existsSync('.privado/origem.json') ? JSON.parse(readFileSync('.privado/origem.json', 'utf8')) : {}
mkdirSync('public/pessoas', { recursive: true })

async function preparar(nome, { credito }) {
  const b = readFileSync(origem[nome])
  const { scene } = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
  scene.updateMatrixWorld(true)
  const ossos = [], malhas = []
  scene.traverse((o) => {
    if (o.isBone && !o.name.startsWith('Face_')) ossos.push(o)
    if (o.isSkinnedMesh && !/lefthand|righthand/.test(o.name)) malhas.push(o)
  })
  const indice = new Map(ossos.map((o, i) => [o, i]))
  const doOsso = (o) => { while (!indice.has(o)) o = o.parent; return indice.get(o) } // osso do rosto vira cabeça

  const pos = [], nor = [], cor = [], jun = [], pes = [], v = new Vector3(), n = new Vector3(), c = new Color(), w = new Vector4(), j = new Vector4()
  for (const m of malhas) {
    const g = m.geometry, giro = new Matrix3().getNormalMatrix(m.matrixWorld), total = g.index?.count ?? g.attributes.position.count
    for (let k = 0; k < total; k++) {
      const i = g.index ? g.index.getX(k) : k
      m.getVertexPosition(i, v); m.localToWorld(v); pos.push(v.x, v.y, v.z)
      n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(giro).normalize(); nor.push(...n.toArray().map((x) => Math.round(x * 127)), 0)
      if (g.attributes.color) c.fromBufferAttribute(g.attributes.color, i); else c.set(1, 1, 1)
      c.multiply(m.material.color); cor.push(...c.toArray().map((x) => Math.round(Math.min(1, x) * 65535)), 65535)
      j.fromBufferAttribute(g.attributes.skinIndex, i); w.fromBufferAttribute(g.attributes.skinWeight, i)
      const q = w.toArray(), soma = q.reduce((a, x) => a + x, 0) || 1, u = q.map((x) => Math.round((x / soma) * 255))
      u[u.indexOf(Math.max(...u))] += 255 - u.reduce((a, x) => a + x, 0)
      jun.push(...j.toArray().map((x, z) => (u[z] ? doOsso(m.skeleton.bones[x]) : 0))); pes.push(...u)
    }
  }
  const V = pos.length / 3, onde = ossos.map((o) => o.getWorldPosition(new Vector3()))
  const min = [0, 1, 2].map((e) => pos.reduce((a, x, i) => (i % 3 === e ? Math.min(a, x) : a), Infinity))
  const max = [0, 1, 2].map((e) => pos.reduce((a, x, i) => (i % 3 === e ? Math.max(a, x) : a), -Infinity))
  const inv = onde.flatMap((p) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p.x, -p.y, -p.z, 1])
  const partes = [new Float32Array(pos), new Int8Array(nor), new Uint16Array(cor), new Uint8Array(jun), new Uint8Array(pes), new Float32Array(inv)]
  const passo = [12, 4, 8, 4, 4, 0]
  let onde8 = 0
  const vistas = partes.map((p, i) => { const r = { buffer: 0, byteOffset: onde8, byteLength: p.byteLength, ...(passo[i] && { byteStride: passo[i], target: 34962 }) }; onde8 += p.byteLength; return r })
  const ac = (bufferView, componentType, type, extra = {}) => ({ bufferView, componentType, type, count: V, ...extra })
  const n4 = (x) => +x.toFixed(5)
  const json = {
    asset: { version: '2.0', generator: 'escritorio-flowai-scale', copyright: `${credito} (modified)` },
    scene: 0, scenes: [{ nodes: [0, ossos.length] }],
    nodes: [
      ...ossos.map((o, i) => {
        const pai = indice.get(o.parent), p = pai === undefined ? onde[i] : onde[i].clone().sub(onde[pai])
        const filhos = o.children.filter((f) => indice.has(f)).map((f) => indice.get(f))
        return { name: o.name, translation: p.toArray().map(n4), ...(filhos.length && { children: filhos }) }
      }),
      { name: 'corpo', mesh: 0, skin: 0 },
    ],
    skins: [{ joints: ossos.map((_, i) => i), inverseBindMatrices: 5, skeleton: 0 }],
    materials: [{ name: 'corpo', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.85 } }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2, JOINTS_0: 3, WEIGHTS_0: 4 }, material: 0 }] }],
    extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
    accessors: [
      ac(0, 5126, 'VEC3', { min, max }), ac(1, 5120, 'VEC3', { normalized: true }), ac(2, 5123, 'VEC4', { normalized: true }),
      ac(3, 5121, 'VEC4'), ac(4, 5121, 'VEC4', { normalized: true }), { ...ac(5, 5126, 'MAT4'), count: ossos.length },
    ],
    bufferViews: vistas, buffers: [{ byteLength: onde8 }],
  }
  let t = Buffer.from(JSON.stringify(json)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)])
  const bin = Buffer.concat(partes.map((p) => Buffer.from(p.buffer)))
  const cab = Buffer.alloc(20); cab.write('glTF'); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + t.length + bin.length, 8); cab.writeUInt32LE(t.length, 12); cab.write('JSON', 16)
  const cb = Buffer.alloc(8); cb.writeUInt32LE(bin.length, 0); cb.write('BIN\0', 4)
  const pronto = Buffer.concat([cab, t, cb, bin])
  writeFileSync(`public/pessoas/${nome}.glb`, pronto)
  console.log(nome, Math.round(b.length / 1024), 'KB →', Math.round(pronto.length / 1024), 'KB', ossos.length, 'ossos', V / 3, 'triângulos')
}
for (const [nome, p] of Object.entries(pessoas)) {
  if (origem[nome] && existsSync(origem[nome])) await preparar(nome, p)
  else console.log(nome, 'original não está aqui; mantido o arquivo pronto')
}
