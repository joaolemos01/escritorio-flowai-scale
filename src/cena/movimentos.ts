import { AnimationMixer, type AnimationAction, type AnimationClip, type Object3D } from 'three'
import type { Movimento } from '../vida/joao'

// Para quem traz os movimentos gravados no próprio arquivo, como o João. Os outros são posados por cálculo, em poses.ts.

/** Segundos para passar de um movimento a outro. */
const TROCA = 0.5
/** Metros por segundo: as pernas dele são curtas. */
export const PASSO_CURTO = 1.05
/** Metros que o chão anda em uma volta de 'Andando'; é o que impede o pé de deslizar. */
export const VOLTA = 0.707

type Faixa = { acao: AnimationAction; peso: number; antes: number }
export type Ator = { mixer: AnimationMixer; faixas: Map<string, Faixa>; atual: Movimento | null; troca: number }

export function criarAtor(raiz: Object3D, clipes: AnimationClip[]): Ator {
  const mixer = new AnimationMixer(raiz)
  return { mixer, atual: null, troca: 1, faixas: new Map(clipes.map((c) => [c.name, { acao: mixer.clipAction(c).setEffectiveWeight(0).play(), peso: 0, antes: 0 }])) }
}

/** Avança dt segundos no movimento pedido, misturado com o que ainda está saindo. Devolve quanto falta para ficar só ele. */
export function atuar(ator: Ator, nome: Movimento, dt: number, andado: number, parado = false) {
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
    f.acao.time = n === 'Andando' ? ((andado / VOLTA) % 1) * dura : (f.acao.time + (parado ? 0 : dt)) % dura
  }
  ator.mixer.update(0)
  return 1 - k
}
