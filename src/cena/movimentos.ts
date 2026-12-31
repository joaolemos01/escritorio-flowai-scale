import { AnimationMixer, type AnimationAction, type AnimationClip, type Object3D } from 'three'
import type { Gesto } from '../vida/elenco'

// Para quem traz os movimentos gravados no próprio arquivo, como o João, a Bel e o resto do elenco. Os outros são posados por cálculo, em poses.ts.

/** Segundos para passar de um movimento a outro. */
const TROCA = 0.5
type Medida = {
  /** Metros por segundo. */
  passo: number
  /** Metros que o chão anda em uma volta de 'Andando'; é o que impede o pé de deslizar. */
  volta: number
  /** Mesa em que os movimentos de quem trabalha foram gravados. */
  mesa?: { tampo: number; alcance: number }
  /** Altura da etiqueta, em metros, para quem não tem tamanho de gente. */
  etiqueta?: Partial<Record<Gesto, number>> & { Parado: number }
}
/** Medidas de cada um, pelo nome do arquivo. */
export const MEDIDAS: Readonly<Record<string, Medida>> = {
  joao: { passo: 1.05, volta: 0.707, mesa: { tampo: 0.76, alcance: 0.53 } },
  bel: { passo: 1.15, volta: 0.8733, mesa: { tampo: 0.72, alcance: 0.65 } },
  kamaru: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  edivaldo: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  nilda: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  eli: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  zenildo: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  renata: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  robina: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  ervino: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  violeta: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  marina: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  buma: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  senvaldo: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  quiteria: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  chicao: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  naldo: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  filomena: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  tonho: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  mika: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  gogo: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  usagilda: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  kaka: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  chiquinha: { passo: 1.1, volta: 0.8333, mesa: { tampo: 0.75, alcance: 0.6 } },
  // tem 30 cm e trabalha em cima dos móveis
  claudin: { passo: 0.7, volta: 0.1653, mesa: { tampo: 0.75, alcance: 0.6 }, etiqueta: { Parado: 0.75, Chamando: 1.05, Computador: 1.7, Analisando: 1.7, Esperando: 1.7, Fliperama: 2.15, Sentado: 1.25, Cafe: 1.55 } },
}

type Faixa = { acao: AnimationAction; peso: number; antes: number }
export type Ator = { mixer: AnimationMixer; faixas: Map<string, Faixa>; atual: Gesto | null; troca: number; volta: number }

export function criarAtor(raiz: Object3D, clipes: AnimationClip[], volta: number): Ator {
  const mixer = new AnimationMixer(raiz)
  return { mixer, volta, atual: null, troca: 1, faixas: new Map(clipes.map((c) => [c.name, { acao: mixer.clipAction(c).setEffectiveWeight(0).play(), peso: 0, antes: 0 }])) }
}

/** Avança dt segundos no movimento pedido, misturado com o que ainda está saindo. Devolve quanto falta para ficar só ele. */
export function atuar(ator: Ator, nome: Gesto, dt: number, andado: number, parado = false) {
  if (nome !== ator.atual) {
    for (const [n, f] of ator.faixas) { f.antes = f.peso; if (n === nome && !f.peso) f.acao.time = 0 }
    ator.troca = ator.atual ? 0 : 1
    ator.atual = nome
  }
  ator.troca = parado ? 1 : Math.min(1, ator.troca + dt / TROCA)
  const k = ator.troca * ator.troca * (3 - 2 * ator.troca)
  for (const [n, f] of ator.faixas) {
    const dura = f.acao.getClip().duration
    f.peso = f.antes * (1 - k) + (n === nome ? k : 0)
    f.acao.setEffectiveWeight(f.peso)
    f.acao.time = n === 'Andando' ? ((andado / ator.volta) % 1) * dura : (f.acao.time + (parado ? 0 : dt)) % dura
  }
  ator.mixer.update(0)
  return 1 - k
}
