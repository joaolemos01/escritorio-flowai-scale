// Traz as peças que faltam, mede cada uma e escreve src/dados/modelos.ts e CREDITOS.md.
import { appendFileSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const pecas = JSON.parse(readFileSync('scripts/pecas.json', 'utf8'))
const origem = existsSync('.privado/origem.json') ? JSON.parse(readFileSync('.privado/origem.json', 'utf8')) : {}
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

async function baixar(id) {
  for (let t = 0; t < 4; t++) {
    const r = await fetch(`https://polyfork.dev/cdn/${id}.glb`, { headers: { 'User-Agent': 'escritorio-3d/0.1' } })
    if (r.ok) return Buffer.from(await r.arrayBuffer())
    if (r.status !== 429) throw new Error(`${id}: HTTP ${r.status}`)
    await espera(2000 * 2 ** t)
  }
  throw new Error(`${id}: o site pediu para esperar; tente mais tarde`)
}

async function preparar([nome, { id, credito }]) {
  const destino = `public/modelos/${nome}.glb`
  let como = 'já estava'
  if (!existsSync(destino)) {
    if (origem[nome]) { copyFileSync(origem[nome], destino); como = 'copiada' }
    else { writeFileSync(destino, await baixar(id)); como = 'baixada' }
  }
  const b = readFileSync(destino)
  if (b.toString('latin1', 0, 4) !== 'glTF') throw new Error(`${nome}: não é um .glb`)
  const { scene } = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
  const caixa = new Box3().setFromObject(scene), t = caixa.getSize(new Vector3()), c = caixa.getCenter(new Vector3())
  const n = (v) => +v.toFixed(3)
  return { nome, credito, como, tamanho: [n(t.x), n(t.y), n(t.z)], base: [n(c.x), n(caixa.min.y), n(c.z)] }
}

const fila = Object.entries(pecas), prontas = []
await Promise.all(Array.from({ length: 4 }, async () => { while (fila.length) prontas.push(await preparar(fila.shift())) }))
prontas.sort((a, b) => a.nome.localeCompare(b.nome))

writeFileSync('src/dados/modelos.ts', `// Gerado por scripts/modelos.mjs. Não edite à mão.
// base = centro do piso da peça, em metros, no espaço do próprio arquivo.
export type Peca = { arquivo: string; tamanho: readonly [number, number, number]; base: readonly [number, number, number]; credito: string }
export const MODELOS = {
${prontas.map((p) => `  '${p.nome}': { arquivo: 'modelos/${p.nome}.glb', tamanho: [${p.tamanho.join(', ')}], base: [${p.base.join(', ')}], credito: ${JSON.stringify(p.credito)} },`).join('\n')}
} as const satisfies Record<string, Peca>
export type NomeModelo = keyof typeof MODELOS
`)
writeFileSync('CREDITOS.md', `# Créditos dos modelos 3D

Todos são da Polyfork, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Os arquivos das peças não foram alterados;
na cena, algumas peças aparecem em outro tamanho.

${prontas.map((p) => `- \`${p.nome}.glb\`: ${p.credito}`).join('\n')}
`)
const pessoas = JSON.parse(readFileSync('scripts/pessoas.json', 'utf8'))
appendFileSync('CREDITOS.md', `
## Personagens

Também da Polyfork, CC BY 4.0. **Arquivos modificados:** as roupas e o corpo viraram uma malha só, as animações e a
maleta saíram. As poses são feitas por código.

${Object.entries(pessoas).map(([nome, p]) => `- \`${nome}.glb\`: ${p.credito}`).join('\n')}

\`joao.glb\`, \`bel.glb\`, \`kamaru.glb\`, \`edivaldo.glb\`, \`nilda.glb\`, \`eli.glb\`, \`zenildo.glb\`, \`renata.glb\`, \`robina.glb\`, \`ervino.glb\`, \`violeta.glb\`, \`marina.glb\`, \`buma.glb\`, \`senvaldo.glb\`, \`quiteria.glb\`, \`chicao.glb\`, \`naldo.glb\`, \`filomena.glb\`, \`tonho.glb\`, \`mika.glb\`, \`gogo.glb\`, \`usagilda.glb\`, \`kaka.glb\`, \`chiquinha.glb\` e \`claudin.glb\` são da FlowAI Scale, modelados e animados no Blender, fora deste repositório. Não são da Polyfork e não estão liberados para uso de terceiros.
`)
const conta = {}
for (const p of prontas) conta[p.como] = (conta[p.como] ?? 0) + 1
console.log(prontas.length, 'peças', conta)
