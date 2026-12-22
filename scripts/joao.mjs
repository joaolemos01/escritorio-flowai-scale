// O João em 3D, modelado por código a partir da imagem de referência dele.
// Medidas em metros, de pé, braços abertos, de frente para +z. O lado esquerdo dele é +x.
import { Color, Vector3 } from 'three'
import { escreverGlb } from './glb.mjs'

const COR = {
  pele: '#dd9b72', peleRosto: '#e2a37a', labio: '#c67f62', cabelo: '#43322a', barba: '#292322', sobrancelha: '#35261f',
  moletom: '#535456', moletomEscuro: '#434446', capuzDentro: '#2c2c2c', ziper: '#9a9c9e', cordao: '#a3a5a7',
  camiseta: '#1b2136', estampa: '#6ba3ad', jeans: '#345374', barra: '#587a9e', costura: '#4b6684',
  tenis: '#3a3a3c', sola: '#e6e5e1', cadarco: '#d9dadb', olho: '#fbfaf7', iris: '#5b3520', pupila: '#120d0b',
}
const cor = (c) => (c.isColor ? c : new Color(c))
const mistura = (a, b, t) => cor(a).clone().lerp(cor(b), Math.min(1, Math.max(0, t)))
const passo = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const v = (x, y, z) => new Vector3(x, y, z)

// ---------- esqueleto (os mesmos 22 ossos do elenco) ----------
const OSSOS = [
  ['Hips', null, 0, 0.68, 0], ['Spine', 'Hips', 0, 0.78, 0], ['Spine1', 'Spine', 0, 0.92, 0], ['Spine2', 'Spine1', 0, 1.06, 0],
  ['Neck', 'Spine2', 0, 1.3, -0.02], ['Head', 'Neck', 0, 1.385, -0.01],
  ...[['Left', 1], ['Right', -1]].flatMap(([l, s]) => [
    [`${l}Shoulder`, 'Spine2', s * 0.06, 1.225, -0.005], [`${l}Arm`, `${l}Shoulder`, s * 0.2, 1.21, -0.005],
    [`${l}ForeArm`, `${l}Arm`, s * 0.45, 1.21, -0.005], [`${l}Hand`, `${l}ForeArm`, s * 0.7, 1.21, -0.005],
  ]),
  ...[['Left', 1], ['Right', -1]].flatMap(([l, s]) => [
    [`${l}UpLeg`, 'Hips', s * 0.115, 0.64, 0], [`${l}Leg`, `${l}UpLeg`, s * 0.12, 0.36, 0.008],
    [`${l}Foot`, `${l}Leg`, s * 0.125, 0.09, -0.01], [`${l}ToeBase`, `${l}Foot`, s * 0.125, 0.02, 0.12],
  ]),
]
const indice = new Map(OSSOS.map(([n], i) => [n, i]))

// ---------- malha ----------
const malha = { pos: [], nor: [], cor: [], jun: [], pes: [] }
let semente = 7
const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }

function triangulo(a, b, c, tinta, peso) {
  const n = b.clone().sub(a).cross(c.clone().sub(a))
  if (n.lengthSq() < 1e-14) return
  n.normalize()
  for (const p of [a, b, c]) {
    malha.pos.push(p.x, p.y, p.z); malha.nor.push(n.x, n.y, n.z); malha.cor.push(tinta.r, tinta.g, tinta.b)
    const w = peso(p).filter(([, x]) => x > 0.001).slice(0, 4)
    while (w.length < 4) w.push(['Hips', 0])
    malha.jun.push(...w.map(([o]) => indice.get(o))); malha.pes.push(...w.map(([, x]) => x))
  }
}
/** Face de quatro cantos. pinta = cor ou função do centro; faceta = quanto a cor varia de face para face. */
function face(a, b, c, d, pinta, peso, faceta = 0.07) {
  const meio = a.clone().add(b).add(c).add(d).multiplyScalar(0.25)
  const t = cor(typeof pinta === 'function' ? pinta(meio) : pinta).clone().multiplyScalar(1 + (sorte() - 0.5) * 2 * faceta)
  triangulo(a, b, c, t, peso); triangulo(a, c, d, t, peso)
}
/** Une anéis de pontos. fechado = o anel dá a volta; tampas = [começo, fim]. */
function unir(aneis, pinta, peso, { fechado = true, tampas = [false, false], faceta, vira = false } = {}) {
  const f = (a, b, c, d) => (vira ? face(d, c, b, a, pinta, peso, faceta) : face(a, b, c, d, pinta, peso, faceta))
  for (let i = 0; i + 1 < aneis.length; i++) {
    const n = aneis[i].length
    for (let k = 0; k < (fechado ? n : n - 1); k++) { const q = (k + 1) % n; f(aneis[i][k], aneis[i][q], aneis[i + 1][q], aneis[i + 1][k]) }
  }
  const tampa = (anel, inverte) => {
    const m = anel.reduce((a, p) => a.add(p), v(0, 0, 0)).multiplyScalar(1 / anel.length)
    anel.forEach((p, k) => { const q = anel[(k + 1) % anel.length]; if (inverte !== vira) f2(q, p, m); else f2(p, q, m) })
  }
  const f2 = (a, b, c) => { const m = a.clone().add(b).add(c).multiplyScalar(1 / 3); triangulo(a, b, c, cor(typeof pinta === 'function' ? pinta(m) : pinta), peso) }
  if (tampas[0]) tampa(aneis[0], true)
  if (tampas[1]) tampa(aneis.at(-1), false)
}
const potencia = (x, e) => Math.sign(x) * Math.abs(x) ** e
/** Anel deitado (plano xz). Começa no lado +x e passa pela frente (+z)... no sentido que deixa a face para fora. */
const anel = (y, cx, rx, zt, zf, n, exp = 2.4, a0 = 0, a1 = Math.PI * 2, incluiFim = false) =>
  Array.from({ length: n + (incluiFim ? 1 : 0) }, (_, k) => {
    const a = a0 + ((a1 - a0) * k) / n, e = 2 / exp
    const s = Math.sin(a), c = Math.cos(a)
    return v(cx + rx * potencia(s, e), y, (zt + zf) / 2 + ((zf - zt) / 2) * potencia(c, e))
  })
/** Perfil [y, ...medidas] suavizado e recortado em mais anéis. */
function afinar(perfil, vezes) {
  const s = []
  for (let i = 0; i + 1 < perfil.length; i++) for (let k = 0; k < vezes; k++) {
    const t = k / vezes, p0 = perfil[Math.max(0, i - 1)], p1 = perfil[i], p2 = perfil[i + 1], p3 = perfil[Math.min(perfil.length - 1, i + 2)]
    s.push(p1.map((_, e) => e === 0 ? p1[0] + (p2[0] - p1[0]) * t
      : 0.5 * (2 * p1[e] + (p2[e] - p0[e]) * t + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * t * t + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * t ** 3)))
  }
  return [...s, perfil.at(-1)]
}
const noPerfil = (perfil, y) => {
  const i = Math.max(0, Math.min(perfil.length - 2, perfil.findIndex((p, k) => k + 1 < perfil.length && (y - p[0]) * (y - perfil[k + 1][0]) <= 0)))
  const a = perfil[i], b = perfil[i + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])))
  return a.map((x, e) => x + (b[e] - x) * t)
}
/** Altura z da superfície da frente em (x, y), para colar detalhes em cima. */
const frente = (perfil, exp) => (x, y) => {
  const [, rx, zt, zf] = noPerfil(perfil, y)
  return (zt + zf) / 2 + ((zf - zt) / 2) * Math.max(0, 1 - Math.min(1, Math.abs(x) / rx) ** exp) ** (1 / exp)
}
/** Tira colada numa superfície, seguindo pontos [x, y]. */
function tira(pontos, largura, alto, pinta, peso, sup, faceta = 0) {
  const pts = pontos.slice(0, -1).flatMap((p, i) => { const q = pontos[i + 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.03)); return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]) }).concat([pontos.at(-1)])
  const aneis = pts.map(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const nx = (-(b[1] - a[1]) / d) * largura / 2, ny = ((b[0] - a[0]) / d) * largura / 2
    const p = (s, h) => v(x + nx * s, y + ny * s, sup(x + nx * s, y + ny * s) + h)
    return [p(1, -0.004), p(1, alto), p(-1, alto), p(-1, -0.004)]
  })
  unir(aneis, pinta, peso, { tampas: [true, true], faceta })
}
/** Disco colado na superfície. */
function disco(cx, cy, rx, ry, alto, pinta, peso, sup, n = 12) {
  const m = v(cx, cy, sup(cx, cy) + alto)
  const b = Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * Math.PI, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a); return v(x, y, sup(x, y) + alto) })
  b.forEach((p, k) => triangulo(m, p, b[(k + 1) % n], cor(pinta), peso))
}
const so = (o) => () => [[o, 1]]
const entre = (a, b, t) => [[a, 1 - t], [b, t]]

// ---------- cabeça ----------
const CABECA = [ // y, meia largura, z de trás, z da frente
  [1.322, 0.04, 0.035, 0.128], [1.345, 0.072, 0.0, 0.15], [1.375, 0.094, -0.035, 0.156], [1.41, 0.11, -0.075, 0.153], [1.45, 0.118, -0.108, 0.149],
  [1.5, 0.121, -0.127, 0.146], [1.55, 0.12, -0.137, 0.145], [1.605, 0.114, -0.14, 0.14], [1.65, 0.104, -0.133, 0.128], [1.685, 0.086, -0.112, 0.105], [1.712, 0.055, -0.075, 0.068], [1.722, 0.018, -0.03, 0.025],
]
const cabecaFina = afinar(CABECA, 2), rosto = frente(cabecaFina, 2.5), naCabeca = so('Head')
/** 0 = de frente, π = nuca. */
const lado = (p) => Math.abs(Math.atan2(p.x, p.z - 0.005))
function peleOuPelo(p) {
  const a = lado(p), y = p.y
  const linha = a < 0.85 ? 1.634 : 1.634 - 0.02 * passo(0.85, 1.2, a)
  if (y > linha) return mistura(COR.cabelo, '#4a382f', (y - linha) * 6 + sorte() * 0.25)
  // degradê dos lados e da nuca
  if (a > 0.98) {
    const baixo = a > 1.9 ? 1.44 : 1.5
    const fade = passo(baixo, 1.625, y) * 0.8
    const costeleta = a < 1.42 ? passo(1.56, 1.42, y) * 0.95 : 0
    return mistura(COR.peleRosto, COR.cabelo, Math.max(fade, costeleta))
  }
  // barba: cheia no queixo, subindo pela mandíbula
  const borda = 1.422 + 0.066 * passo(0.45, 0.95, a)
  return mistura(COR.barba, COR.peleRosto, passo(borda - 0.008, borda + 0.022, y))
}
unir(cabecaFina.map(([y, rx, zt, zf]) => {
  const pelo = passo(1.62, 1.65, y) * 0.007
  return anel(y, 0, rx + pelo, zt - pelo, zf + pelo, 30, 2.5)
}), peleOuPelo, naCabeca, { tampas: [true, true], faceta: 0.035 })
// topete baixo, com volume
unir([[1.632, 0.106, -0.115, 0.146], [1.662, 0.108, -0.122, 0.146], [1.695, 0.099, -0.112, 0.132], [1.72, 0.078, -0.086, 0.102], [1.734, 0.044, -0.05, 0.06]].map(([y, rx, zt, zf]) => anel(y, 0, rx, zt, zf, 14, 2.8)),
  (p) => mistura(COR.cabelo, '#54413a', sorte() * 0.6), naCabeca, { tampas: [true, true], faceta: 0.08 })
for (const s of [1, -1]) {
  // olhos, sobrancelhas, orelhas
  const x = s * 0.054
  disco(x, 1.525, 0.027, 0.0175, 0.003, COR.olho, naCabeca, rosto, 14)
  disco(x - s * 0.002, 1.525, 0.0145, 0.0155, 0.0045, COR.iris, naCabeca, rosto)
  disco(x - s * 0.002, 1.525, 0.0075, 0.008, 0.006, COR.pupila, naCabeca, rosto, 10)
  disco(x + 0.004, 1.531, 0.0032, 0.0032, 0.0075, '#ffffff', naCabeca, rosto, 6)
  tira([[x - s * 0.029, 1.538], [x - s * 0.01, 1.5445], [x + s * 0.012, 1.543], [x + s * 0.029, 1.532]], 0.0065, 0.006, COR.sobrancelha, naCabeca, rosto)
  tira([[x - s * 0.03, 1.5705], [x + s * 0.004, 1.58], [x + s * 0.038, 1.564]], 0.017, 0.011, COR.sobrancelha, naCabeca, rosto, 0.05)
  const orelha = (d, k) => [[1.462, 0.012], [1.49, 0.024], [1.522, 0.03], [1.542, 0.02]].map(([y, r]) => v(s * (0.114 + d), y, -0.006 - r * k)).concat([[1.542, 0.02], [1.522, 0.03], [1.49, 0.024], [1.462, 0.012]].map(([y, r]) => v(s * (0.114 + d), y, -0.006 + r * k)))
  unir([orelha(0, 0.8), orelha(0.02, 1.05), orelha(0.03, 0.85)], (p) => mistura(COR.pele, COR.labio, Math.abs(p.x) > 0.14 ? 0.35 : 0), naCabeca, { tampas: [false, true], vira: s < 0 })
}
{ // nariz
  const z = (y) => rosto(0, y), c = COR.peleRosto
  const t = v(0, 1.538, z(1.538)), b = v(0, 1.476, z(1.476) + 0.042), e = [1, -1].map((s) => v(s * 0.026, 1.463, z(1.463) - 0.002)), m = v(0, 1.456, z(1.456) + 0.024), l = [1, -1].map((s) => v(s * 0.013, 1.52, z(1.52)))
  const f = (a, q, d, k) => triangulo(a, q, d, mistura(c, COR.labio, k), naCabeca)
  f(t, b, l[0], 0.05); f(t, l[1], b, 0); f(l[0], b, e[0], 0.12); f(l[1], e[1], b, 0.05); f(b, m, e[0], 0.35); f(b, e[1], m, 0.35)
}
// bigode, boca e mosca
tira([[-0.052, 1.405], [-0.043, 1.43], [-0.02, 1.4405], [0, 1.437], [0.02, 1.4405], [0.043, 1.43], [0.052, 1.405]], 0.019, 0.007, COR.barba, naCabeca, rosto, 0.06)
disco(0, 1.42, 0.04, 0.0135, 0.004, mistura(COR.peleRosto, COR.labio, 0.25), naCabeca, rosto, 14)
tira([[-0.035, 1.4285], [-0.02, 1.4195], [0, 1.4165], [0.02, 1.4195], [0.035, 1.4285]], 0.0045, 0.0055, '#7d4636', naCabeca, rosto)
tira([[0, 1.406], [0, 1.385]], 0.022, 0.004, COR.barba, naCabeca, rosto)
// pescoço
unir([[1.25, 0.09, -0.1, 0.055], [1.33, 0.084, -0.092, 0.05], [1.42, 0.08, -0.074, 0.05], [1.47, 0.06, -0.05, 0.04]].map(([y, rx, zt, zf]) => anel(y, 0, rx, zt, zf, 16, 2.2)),
  (p) => mistura(COR.pele, COR.labio, p.z > 0 ? 0.25 : 0), (p) => entre('Neck', 'Head', passo(1.34, 1.4, p.y)), {})

// ---------- tronco ----------
const TRONCO = [
  [0.652, 0.24, -0.163, 0.19], [0.7, 0.262, -0.18, 0.226], [0.76, 0.266, -0.186, 0.243], [0.85, 0.263, -0.187, 0.245], [0.95, 0.252, -0.184, 0.229],
  [1.05, 0.241, -0.18, 0.206], [1.14, 0.23, -0.174, 0.178], [1.21, 0.206, -0.16, 0.148], [1.26, 0.165, -0.14, 0.118], [1.295, 0.112, -0.115, 0.085],
]
const pesoTronco = (p) => {
  const y = p.y
  if (y < 0.78) return entre('Hips', 'Spine', passo(0.66, 0.78, y))
  if (y < 0.94) return entre('Spine', 'Spine1', passo(0.8, 0.94, y))
  return entre('Spine1', 'Spine2', passo(0.95, 1.1, y))
}
const troncoFino = afinar(TRONCO, 2), camisa = troncoFino.map(([y, rx, zt, zf]) => [y, rx - 0.014, zt + 0.014, zf - 0.012])
const peito = frente(camisa, 2.3), fora = frente(troncoFino, 2.3)
unir(camisa.map(([y, rx, zt, zf]) => anel(y, 0, rx, zt, zf, 24, 2.3)), COR.camiseta, pesoTronco, { tampas: [true, true], faceta: 0.06 })
// moletom: a volta toda, menos a abertura da frente
const ABERTO = 0.094
const angulo = (rx) => Math.asin(Math.min(1, (ABERTO / rx) ** (2.3 / 2)))
const casca = troncoFino.map(([y, rx, zt, zf]) => anel(y, 0, rx, zt, zf, 22, 2.3, angulo(rx), 2 * Math.PI - angulo(rx), true))
unir(casca, (p) => (p.y < 0.698 ? COR.moletomEscuro : COR.moletom), pesoTronco, { fechado: false, faceta: 0.1 })
for (const s of [1, -1]) {
  const borda = troncoFino.map(([y, rx]) => [s * Math.min(ABERTO, rx * 0.98), y])
  tira(borda, 0.012, 0.007, COR.ziper, pesoTronco, fora)
  // o moletom tem espessura: fecha entre a borda e a camiseta
  unir(borda.map(([x, y]) => [v(x, y, fora(x, y) + 0.002), v(x - s * 0.002, y, peito(x, y) - 0.01)]), COR.capuzDentro, pesoTronco, { fechado: false, vira: s > 0 })
  tira([[s * 0.128, 1.245], [s * 0.134, 1.17], [s * 0.13, 1.09]], 0.01, 0.014, COR.cordao, pesoTronco, fora)
  tira([[s * 0.13, 1.095], [s * 0.13, 1.082]], 0.015, 0.018, '#7e8082', pesoTronco, fora)
  tira([[s * 0.13, 0.915], [s * 0.165, 0.915], [s * 0.222, 0.79]], 0.006, 0.004, COR.moletomEscuro, pesoTronco, fora)
}
tira([[0.094, 0.672], [0.094, 0.652]], 0.017, 0.014, '#b9bbbd', pesoTronco, fora)
// estampa: </> e duas linhas
const E = (pts, l = 0.0115) => tira(pts, l, 0.003, COR.estampa, pesoTronco, peito)
E([[-0.052, 1.145], [-0.083, 1.112], [-0.052, 1.079]]); E([[0.017, 1.164], [-0.017, 1.06]]); E([[0.052, 1.145], [0.083, 1.112], [0.052, 1.079]])
E([[-0.08, 1.032], [-0.028, 1.032]], 0.006); E([[0.034, 1.032], [0.076, 1.032]], 0.006); E([[-0.08, 1.014], [-0.056, 1.014]], 0.006); E([[-0.046, 1.014], [0.042, 1.014]], 0.006)
{ // capuz caído nas costas: um rolo em volta do pescoço que engorda atrás
  const n = 18, m = 10
  const aneis = Array.from({ length: n + 1 }, (_, i) => {
    const f = ((i / n) * 2 - 1) * 2.62, tras = (Math.cos(f) + 1) / 2 // 1 na nuca, 0 na frente
    const c = v(Math.sin(f) * (0.118 + 0.012 * tras), 1.268 + 0.045 * Math.sin(Math.PI * Math.min(1, tras * 1.25)) - 0.035 * tras ** 3, -0.028 - Math.cos(f) * 0.118)
    const fora = v(Math.sin(f), 0, -Math.cos(f)), larg = 0.026 + 0.036 * tras, alt = 0.03 + 0.075 * tras ** 1.5
    return Array.from({ length: m }, (_, k) => {
      const a = (k / m) * 2 * Math.PI, cai = Math.sin(a) < 0 ? 1 + 0.55 * tras : 0.72
      return c.clone().addScaledVector(fora, Math.cos(a) * larg + (Math.sin(a) < 0 ? 0.022 * tras : 0)).add(v(0, Math.sin(a) * alt * cai, 0))
    })
  })
  unir(aneis, (p) => (Math.hypot(p.x, p.z + 0.028) < 0.112 && p.y > 1.27 ? COR.capuzDentro : COR.moletom), so('Spine2'), { tampas: [true, true], faceta: 0.1 })
}

// ---------- braços e mãos ----------
for (const [l, s] of [['Left', 1], ['Right', -1]]) {
  const [ox, oy, oz] = [0.2, 1.21, -0.005]
  const aro = (d, ry, rz, n = 12) => Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * Math.PI; return v(s * (ox + d), oy + ry * Math.sin(a), oz + rz * Math.cos(a)) })
  const peso = (p) => {
    const d = Math.abs(p.x) - ox
    if (d < 0.07) { const t = passo(-0.07, 0.07, d); return [['Spine2', (1 - t) * 0.6], [`${l}Shoulder`, (1 - t) * 0.4], [`${l}Arm`, t]] }
    if (d < 0.36) return entre(`${l}Arm`, `${l}ForeArm`, passo(0.18, 0.32, d))
    return entre(`${l}ForeArm`, `${l}Hand`, passo(0.49, 0.51, d))
  }
  const vira = s < 0
  unir([[-0.09, 0.06, 0.085], [-0.04, 0.082, 0.1], [0.02, 0.086, 0.099], [0.09, 0.081, 0.092], [0.16, 0.076, 0.084], [0.22, 0.073, 0.078], [0.25, 0.072, 0.076], [0.28, 0.071, 0.075], [0.35, 0.068, 0.071], [0.42, 0.066, 0.068], [0.452, 0.056, 0.058]].map((r) => aro(...r)), COR.moletom, peso, { faceta: 0.1, vira: !vira })
  unir([[0.45, 0.057, 0.059], [0.455, 0.06, 0.062], [0.496, 0.053, 0.056], [0.5, 0.044, 0.048]].map((r) => aro(...r)), COR.moletomEscuro, peso, { tampas: [false, true], faceta: 0.05, vira: !vira })
  const naMao = so(`${l}Hand`)
  /** Bloco arredondado de a até b; larg no eixo z, alt no eixo y. */
  const dedo = (pts, tinta = COR.pele) => unir(pts.map(([x, y, z, lz, ly]) => Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * 2 * Math.PI + 0.52; return v(s * x, oy + y, oz + z + lz * Math.cos(a) * 1.1, ).add(v(0, ly * Math.sin(a) * 1.1, 0)) })), tinta, naMao, { tampas: [true, true], faceta: 0.05, vira: !vira })
  dedo([[0.685, 0, 0, 0.032, 0.026], [0.72, 0, 0.002, 0.044, 0.026], [0.765, -0.002, 0.002, 0.048, 0.023], [0.793, -0.006, 0, 0.045, 0.019]])
  ;[0.034, 0.0115, -0.011, -0.0325].forEach((z, i) => {
    const c = [0.066, 0.074, 0.07, 0.056][i]
    dedo([[0.785, -0.006, z, 0.0112, 0.0125], [0.785 + c * 0.55, -0.012, z, 0.0108, 0.0118], [0.785 + c, -0.028, z * 0.96, 0.009, 0.0095]])
  })
  dedo([[0.71, -0.006, 0.034, 0.015, 0.014], [0.745, -0.016, 0.062, 0.0135, 0.0135], [0.782, -0.026, 0.074, 0.01, 0.0105]])
}

// ---------- pernas e tênis ----------
unir([[0.548, 0.06, -0.06, 0.055], [0.575, 0.15, -0.12, 0.112], [0.61, 0.226, -0.15, 0.147], [0.655, 0.236, -0.155, 0.158], [0.7, 0.236, -0.155, 0.16]].map(([y, rx, zt, zf]) => anel(y, 0, rx, zt, zf, 20, 2.4)),
  COR.jeans, (p) => (p.y < 0.6 ? [['Hips', 0.6], ['LeftUpLeg', p.x > 0 ? 0.4 : 0], ['RightUpLeg', p.x > 0 ? 0 : 0.4]] : [['Hips', 1]]), { tampas: [true, true], faceta: 0.09 })
for (const [l, s] of [['Left', 1], ['Right', -1]]) {
  const peso = (p) => {
    if (p.y > 0.55) return entre(`${l}UpLeg`, 'Hips', passo(0.56, 0.68, p.y) * 0.7)
    if (p.y > 0.24) return entre(`${l}Leg`, `${l}UpLeg`, passo(0.29, 0.43, p.y))
    return [[`${l}Leg`, 1]]
  }
  const anelPerna = ([y, cx, rx, zt, zf]) => anel(y, s * cx, rx, zt, zf, 14, 2.2)
  unir(afinar([[0.13, 0.127, 0.077, -0.09, 0.074], [0.2, 0.126, 0.08, -0.094, 0.079], [0.29, 0.124, 0.086, -0.098, 0.09], [0.37, 0.122, 0.092, -0.102, 0.102], [0.46, 0.12, 0.101, -0.117, 0.116], [0.55, 0.118, 0.111, -0.137, 0.132], [0.64, 0.115, 0.117, -0.15, 0.146]], 1).map(anelPerna), COR.jeans, peso, { tampas: [true, true], faceta: 0.13 })
  unir([[0.092, 0.127, 0.078, -0.09, 0.075], [0.095, 0.127, 0.085, -0.097, 0.082], [0.134, 0.127, 0.085, -0.097, 0.082], [0.138, 0.127, 0.077, -0.09, 0.074]].map(anelPerna), COR.barra, peso, { tampas: [true, false], faceta: 0.06 })
  const pe = (p) => entre(`${l}Foot`, `${l}ToeBase`, passo(0.09, 0.14, p.z))
  const sola = ([y, rx, zt, zf]) => anel(y, s * 0.13, rx, zt, zf, 16, 2.7)
  unir([[0, 0.054, -0.093, 0.186], [0.004, 0.058, -0.098, 0.192], [0.026, 0.057, -0.097, 0.19], [0.028, 0.052, -0.09, 0.183]].map(sola), COR.sola, pe, { tampas: [true, true], faceta: 0.02 })
  const cabedal = [[0.026, 0.054, -0.094, 0.186], [0.05, 0.053, -0.093, 0.176], [0.072, 0.05, -0.09, 0.13], [0.1, 0.047, -0.087, 0.07], [0.125, 0.044, -0.082, 0.045]]
  unir(cabedal.map(sola), COR.tenis, pe, { tampas: [false, true], faceta: 0.08 })
  for (const [z, y] of [[0.085, 0.099], [0.108, 0.088], [0.131, 0.0775]])
    unir([-1, 1].map((q) => [[-0.006, -0.004], [-0.005, 0.004], [0.005, 0.004], [0.006, -0.004]].map(([dz, dy]) => v(s * 0.13 + q * 0.03, y + dy - 0.004, z + dz - 0.004))), COR.cadarco, pe, { tampas: [true, true], faceta: 0 })
}

const ossos = OSSOS.map(([nome, pai, x, y, z]) => ({ nome, pai: pai === null ? undefined : indice.get(pai), em: [x, y, z] }))
const { kb, triangulos } = escreverGlb('public/pessoas/joao.glb', malha, ossos, 'FlowAI Scale')
console.log('joao', kb, 'KB', triangulos, 'triângulos')
