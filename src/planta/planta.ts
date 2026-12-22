import { MODELOS, type NomeModelo } from '../dados/modelos'
import type { Movel, Sala } from '../dados/tipos'

// Metros. O corredor corre em x, com o meio em z = 0.
export const SALA = 6
export const CORREDOR = 3
export const PORTA = 1.8

export type Ponto = [x: number, z: number]
export type MovelNoMundo = { modelo: NomeModelo; pos: [number, number, number]; giro: number; escala: number; parede: boolean }
export type Posto = { endereco: string; nome: string; assento: Ponto; olhar: number; mesa: Ponto }
export type Lado = 'norte' | 'sul' | 'leste' | 'oeste'
export type Parede = { de: Ponto; ate: Ponto; tipo: 'externa' | 'divisoria'; lado?: Lado }
export type SalaPosta = { sala: Sala; x: number; z: number; fileira: 'norte' | 'sul'; porta: Ponto; postos: Posto[]; moveis: MovelNoMundo[] }
export type Planta = { salas: SalaPosta[]; vagas: Ponto[]; paredes: Parede[]; largura: number }

const PADRAO: Movel[] = [
  { modelo: 'prateleira', x: -1.6, z: -2.6 },
  { modelo: 'arquivo', x: 0, z: -2.55 },
  { modelo: 'planta', x: 2.4, z: -2.45 },
]

const apelido = (t: string) =>
  t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function validar(salas: Sala[]) {
  const ids = new Set<string>()
  for (const s of salas) {
    if (ids.has(s.id)) throw new Error(`O id de sala "${s.id}" está repetido em salas.ts.`)
    ids.add(s.id)
    if (s.postos.length > 6 || (s.tipo === 'projeto' && s.postos.length < 1))
      throw new Error(`${s.nome}: a sala aceita de 1 a 6 postos e tem ${s.postos.length}. Divida o projeto em duas salas.`)
    if (new Set(s.postos.map(apelido)).size !== s.postos.length) throw new Error(`${s.nome}: há um nome de posto repetido.`)
  }
}

const OBRAS: Movel[] = [
  { modelo: 'placa-obra', x: -1.6, z: 0 },
  { modelo: 'cone', x: -0.65, z: 2.5 },
  { modelo: 'cone', x: 0.65, z: 2.5 },
]

/** Ilha de mesas no meio da sala: uma fileira olha para a porta e a outra olha para o fundo. */
function ilha(sala: Sala) {
  const chefe = sala.chefe ?? false
  const colunas = chefe ? 1 : Math.ceil(sala.postos.length / 2)
  const moveis: Movel[] = []
  const postos = sala.postos.map((nome, i) => {
    const fundo = i < colunas
    const naFileira = fundo ? colunas : sala.postos.length - colunas
    const x = ((fundo ? i : i - colunas) - (naFileira - 1) / 2) * 1.42
    const s = fundo ? -1 : 1 // lado em que a pessoa senta
    const giro = fundo ? 180 : 0
    const meio = !chefe ? 0.36 : fundo ? 1.35 : 0.85 // distância da mesa ao meio da sala
    const mesa: NomeModelo = chefe && fundo ? 'mesa-gerente' : 'mesa'
    const tampo: number = MODELOS[mesa].tamanho[1]
    const recuo = MODELOS[mesa].tamanho[2] / 2 + 0.41
    const peca = (modelo: NomeModelo, dx: number, dz: number, y = tampo, extra = 0) =>
      moveis.push({ modelo, x: x + dx * s, z: s * (meio + dz), y, giro: giro + extra })
    peca(mesa, 0, 0, 0)
    peca('cadeira', 0, recuo, 0, 180 + (i % 2 ? 14 : -10))
    peca('monitor', 0, -0.14)
    peca('teclado', -0.04, 0.16)
    peca('mouse', 0.3, 0.17)
    if (i % 2) peca('caneca', 0.52, 0.02)
    else peca('papeis', -0.48, 0.1, tampo, 8)
    return { nome, endereco: `${sala.id}/${apelido(nome)}`, x, z: s * meio, assento: s * (meio + recuo), olhar: fundo ? 0 : Math.PI }
  })
  return { postos, moveis }
}

export function calcularPlanta(salas: Sala[]): Planta {
  validar(salas)
  const fila = { norte: [] as Sala[], sul: salas.filter((s) => s.tipo === 'comum') }
  for (const s of salas) if (s.tipo === 'projeto') (fila.norte.length <= fila.sul.length ? fila.norte : fila.sul).push(s)

  const modulos = Math.max(fila.norte.length, fila.sul.length)
  const xDe = (i: number) => (i + 0.5) * SALA
  const zDe = (f: 'norte' | 'sul') => (f === 'norte' ? -1 : 1) * (CORREDOR + SALA) / 2
  const prontas: SalaPosta[] = []
  const vagas: Ponto[] = []
  const paredes: Parede[] = []

  for (const fileira of ['norte', 'sul'] as const) {
    const z = zDe(fileira), s = fileira === 'norte' ? 1 : -1 // a fileira de baixo é a mesma sala girada 180°
    const lista = fila[fileira]
    lista.forEach((sala, i) => {
      const x = xDe(i)
      const mundo = (px: number, pz: number): Ponto => [x + px * s, z + pz * s]
      const { postos, moveis } = ilha(sala)
      const mobilia = sala.situacao === 'em-obras' ? (sala.objetos.length ? sala.objetos : OBRAS) : [...moveis, ...(sala.objetos.length ? sala.objetos : PADRAO)]
      prontas.push({
        sala, x, z, fileira,
        porta: mundo(0, SALA / 2),
        postos: postos.map((p) => ({
          nome: p.nome, endereco: p.endereco, mesa: mundo(p.x, p.z), assento: mundo(p.x, p.assento),
          olhar: p.olhar + (s === 1 ? 0 : Math.PI),
        })),
        moveis: mobilia.map((m) => {
          const [mx, mz] = mundo(m.x, m.z)
          return {
            modelo: m.modelo, pos: [mx, m.y ?? 0, mz], escala: m.escala ?? 1, parede: m.parede ?? false,
            giro: ((m.giro ?? 0) * Math.PI) / 180 + (s === 1 ? 0 : Math.PI),
          }
        }),
      })
      const fundo = z - (SALA / 2) * s, frente = z + (SALA / 2) * s, a = x - SALA / 2, b = x + SALA / 2
      paredes.push({ de: [a, fundo], ate: [b, fundo], tipo: 'externa', lado: fileira })
      paredes.push({ de: [a, frente], ate: [x - PORTA / 2, frente], tipo: 'divisoria' })
      paredes.push({ de: [x + PORTA / 2, frente], ate: [b, frente], tipo: 'divisoria' })
      if (i === 0) paredes.push({ de: [a, z - 3], ate: [a, z + 3], tipo: 'externa', lado: 'oeste' })
      const ultima = i === lista.length - 1
      paredes.push({ de: [b, z - 3], ate: [b, z + 3], tipo: ultima ? 'externa' : 'divisoria', ...(ultima && { lado: 'leste' as const }) })
    })
    for (let i = lista.length; i < modulos; i++) vagas.push([xDe(i), z])
  }
  return { salas: prontas, vagas, paredes, largura: modulos * SALA }
}

/** Retângulo que a peça ocupa no chão: [x mínimo, z mínimo, x máximo, z máximo]. */
export function ocupacao(m: MovelNoMundo): [number, number, number, number] {
  const [w, , d] = MODELOS[m.modelo].tamanho
  const c = Math.abs(Math.cos(m.giro)), s = Math.abs(Math.sin(m.giro))
  const mx = ((w * c + d * s) * m.escala) / 2, mz = ((w * s + d * c) * m.escala) / 2
  return [m.pos[0] - mx, m.pos[2] - mz, m.pos[0] + mx, m.pos[2] + mz]
}
