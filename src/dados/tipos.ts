import type { NomeModelo } from './modelos'

/** Peça dentro de uma sala. Metros a partir do centro; a porta fica em +z. */
export type Movel = {
  modelo: NomeModelo
  x: number
  z: number
  y?: number
  /** Graus. Em 0 a frente da peça aponta para a porta. */
  giro?: number
  escala?: number
  /** Presa na parede do fundo: some junto quando a parede abaixa. */
  parede?: boolean
}

export type Sala = {
  id: string
  nome: string
  descricao: string
  /** 'comum' fica fixa na fileira de baixo; 'projeto' entra na ponta direita. */
  tipo: 'projeto' | 'comum'
  situacao: 'pronta' | 'em-obras'
  cor: string
  /** Só segue depois de aprovado pelo QA. */
  qa?: boolean
  /** O primeiro posto ganha mesa maior no fundo, de frente para a porta; os outros sentam de frente para ele. */
  chefe?: boolean
  postos: string[]
  /** Peças próprias da sala; vazio usa a mobília padrão. */
  objetos: Movel[]
}
