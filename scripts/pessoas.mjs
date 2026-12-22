// Prepara os personagens: uma malha só, 22 ossos, sem animações e sem maleta.
// Os originais ficam fora do repositório; sem eles, os arquivos prontos em public/pessoas continuam valendo.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { Color, Matrix3, Vector3, Vector4 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { escreverGlb } from './glb.mjs'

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
      n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(giro).normalize(); nor.push(n.x, n.y, n.z)
      if (g.attributes.color) c.fromBufferAttribute(g.attributes.color, i); else c.set(1, 1, 1)
      c.multiply(m.material.color); cor.push(c.r, c.g, c.b)
      j.fromBufferAttribute(g.attributes.skinIndex, i); w.fromBufferAttribute(g.attributes.skinWeight, i)
      jun.push(...j.toArray().map((x) => doOsso(m.skeleton.bones[x]))); pes.push(...w.toArray())
    }
  }
  const lista = ossos.map((o) => ({ nome: o.name, pai: indice.get(o.parent), em: o.getWorldPosition(new Vector3()).toArray() }))
  const { kb, triangulos } = escreverGlb(`public/pessoas/${nome}.glb`, { pos, nor, cor, jun, pes }, lista, `${credito} (modified)`)
  console.log(nome, Math.round(b.length / 1024), 'KB →', kb, 'KB', ossos.length, 'ossos', triangulos, 'triângulos')
}
for (const [nome, p] of Object.entries(pessoas)) {
  if (origem[nome] && existsSync(origem[nome])) await preparar(nome, p)
  else console.log(nome, 'original não está aqui; mantido o arquivo pronto')
}
