export const SITUACOES = ['typing', 'thinking', 'shell', 'waiting', 'idle'] as const
export type Situacao = (typeof SITUACOES)[number]
/** O que o corpo faz: a situação da sessão ou algo de quem está de pé pelo escritório. */
export type Pose = Situacao | 'andando' | 'olhando' | 'ajudando' | 'jogando' | 'sentado'
export const APARENCIAS = ['pessoa-1', 'pessoa-2', 'pessoa-3', 'pessoa-4', 'pessoa-5', 'pessoa-6', 'robo'] as const
export type Aparencia = (typeof APARENCIAS)[number]

/** Tudo o que o escritório sabe de alguém. Vem da ponte ou da demonstração, no mesmo formato. */
export type Pessoa = {
  id: string
  agent: Aparencia
  /** Só quem tem nome na equipe. */
  name?: string
  project: string
  post?: string
  status: Situacao
  task: string
  /** Só nos ajudantes: quem chamou. */
  boss?: string
  since: number
}
