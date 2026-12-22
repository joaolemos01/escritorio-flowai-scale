import { MODELOS } from '../dados/modelos'
import { CORREDOR, ocupacao, SALA, type Planta, type Ponto } from './planta'

const CELULA = 0.15
const FOLGA = 0.22 // meio corpo
const ALCANCE = 1.8 // até onde se procura chão livre em volta de uma cadeira

export type Mapa = {
  /** Chão onde dá para andar, ligado ao corredor. */
  livre: (p: Ponto) => boolean
  /** O ponto livre mais perto. */
  perto: (p: Ponto) => Ponto
  /** Caminho de um ponto a outro. A primeira e a última perna podem sair de uma cadeira ou entrar nela. */
  rota: (de: Ponto, ate: Ponto) => Ponto[]
}

/** Quadriculado do chão do prédio, com paredes e móveis marcados. */
export function criarMapa(planta: Planta): Mapa {
  const z0 = -(CORREDOR / 2 + SALA), L = Math.ceil(planta.largura / CELULA), A = Math.ceil((-2 * z0) / CELULA)
  const chao = new Uint8Array(L * A)
  const cel = ([x, z]: Ponto): [number, number] => [Math.floor(x / CELULA), Math.floor((z - z0) / CELULA)]
  const meio = (i: number): Ponto => [((i % L) + 0.5) * CELULA, z0 + (Math.floor(i / L) + 0.5) * CELULA]
  const pintar = (a: number, b: number, c: number, d: number, valor: number) => {
    // conta a célula cujo meio cai dentro do retângulo
    const i0 = Math.ceil(a / CELULA - 0.5), i1 = Math.floor(c / CELULA - 0.5), j0 = Math.ceil((b - z0) / CELULA - 0.5), j1 = Math.floor((d - z0) / CELULA - 0.5)
    for (let j = Math.max(0, j0); j <= Math.min(A - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(L - 1, i1); i++) chao[j * L + i] = valor
  }
  const r = SALA / 2, e = 1e-6
  pintar(0, -CORREDOR / 2, planta.largura - e, CORREDOR / 2 - e, 1)
  for (const s of planta.salas) pintar(s.x - r, s.z - r, s.x + r - e, s.z + r - e, 1)
  for (const p of planta.paredes) {
    const f = FOLGA + 0.06
    pintar(Math.min(p.de[0], p.ate[0]) - f, Math.min(p.de[1], p.ate[1]) - f, Math.max(p.de[0], p.ate[0]) + f, Math.max(p.de[1], p.ate[1]) + f, 0)
  }
  for (const s of planta.salas) for (const m of s.moveis) {
    if (m.pos[1] > 0.3 || MODELOS[m.modelo].tamanho[1] * m.escala < 0.2) continue // em cima da mesa, na parede ou tapete
    const [a, b, c, d] = ocupacao(m)
    pintar(a - FOLGA, b - FOLGA, c + FOLGA, d + FOLGA, 0)
  }
  // canto fechado não conta como livre: só vale o que se liga ao corredor
  const ligado = new Uint8Array(L * A), [ci, cj] = cel([planta.largura / 2, 0]), fila = [cj * L + ci]
  ligado[fila[0]!] = 1
  for (let k = 0; k < fila.length; k++) {
    const i = fila[k]!, x = i % L
    for (const n of [x > 0 ? i - 1 : -1, x < L - 1 ? i + 1 : -1, i - L, i + L]) if (n >= 0 && n < L * A && chao[n] && !ligado[n]) { ligado[n] = 1; fila.push(n) }
  }
  const ok = (i: number, j: number) => i >= 0 && j >= 0 && i < L && j < A && ligado[j * L + i] === 1
  const livre = (p: Ponto) => ok(...cel(p))

  const celulaPerto = (p: Ponto) => {
    const [i, j] = cel(p)
    let melhor = -1, menor = Infinity
    for (let raio = Math.ceil(ALCANCE / CELULA); melhor < 0; raio *= 2) {
      for (let b = j - raio; b <= j + raio; b++) for (let a = i - raio; a <= i + raio; a++) if (ok(a, b)) {
        const m = meio(b * L + a), d = Math.hypot(m[0] - p[0], m[1] - p[1])
        if (d < menor) { menor = d; melhor = b * L + a }
      }
    }
    return melhor
  }
  const perto = (p: Ponto): Ponto => (livre(p) ? p : meio(celulaPerto(p)))
  const reto = (a: Ponto, b: Ponto) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELULA / 3))
    for (let k = 0; k <= n; k++) if (!livre([a[0] + ((b[0] - a[0]) * k) / (n || 1), a[1] + ((b[1] - a[1]) * k) / (n || 1)])) return false
    return true
  }

  const rota = (de: Ponto, ate: Ponto): Ponto[] => {
    const a = perto(de), b = perto(ate), ini = celulaPerto(a), fim = celulaPerto(b)
    const custo = new Float32Array(L * A).fill(Infinity), veio = new Int32Array(L * A).fill(-1)
    const falta = (i: number) => { const dx = Math.abs((i % L) - (fim % L)), dz = Math.abs(Math.floor(i / L) - Math.floor(fim / L)); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz) }
    // monte binário: [prioridade, célula]
    const monte: [number, number][] = [[falta(ini), ini]]
    const por = (x: [number, number]) => { monte.push(x); let k = monte.length - 1; while (k) { const q = (k - 1) >> 1; if (monte[q]![0] <= monte[k]![0]) break; [monte[q], monte[k]] = [monte[k]!, monte[q]!]; k = q } }
    const tirar = () => {
      const topo = monte[0]!, u = monte.pop()!
      if (monte.length) { monte[0] = u; for (let k = 0; ;) { let m = k; for (const q of [2 * k + 1, 2 * k + 2]) if (q < monte.length && monte[q]![0] < monte[m]![0]) m = q; if (m === k) break; [monte[m], monte[k]] = [monte[k]!, monte[m]!]; k = m } }
      return topo[1]
    }
    custo[ini] = 0
    const feito = new Uint8Array(L * A)
    while (monte.length) {
      const i = tirar()
      if (i === fim) break
      if (feito[i]) continue
      feito[i] = 1
      const x = i % L, z = Math.floor(i / L)
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dz) || !ok(x + dx, z + dz) || !ok(x + dx, z) || !ok(x, z + dz)) continue
        const n = (z + dz) * L + x + dx, c = custo[i]! + (dx && dz ? 1.414 : 1)
        if (c < custo[n]!) { custo[n] = c; veio[n] = i; por([c + falta(n), n]) }
      }
    }
    const passos: Ponto[] = [b]
    for (let i = veio[fim]!; i >= 0; i = veio[i]!) passos.push(meio(i))
    passos.push(a); passos.reverse()
    // tira as voltinhas: vai reto enquanto der
    const limpa: Ponto[] = [passos[0]!]
    for (let k = 0; k < passos.length - 1;) {
      let m = passos.length - 1
      while (m > k + 1 && !reto(passos[k]!, passos[m]!)) m--
      limpa.push(passos[m]!); k = m
    }
    return [de, ...limpa, ate].filter((p, k, t) => !k || Math.hypot(p[0] - t[k - 1]![0], p[1] - t[k - 1]![1]) > 0.02)
  }
  return { livre, perto, rota }
}
