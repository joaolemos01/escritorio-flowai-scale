import { APARENCIAS, SITUACOES, type Pessoa } from './tipos'

/** Programa que roda só no computador de quem usa e conta a situação de cada sessão. Fora dele, nada responde aqui. */
const ENDERECO = 'http://127.0.0.1:5191/vida'

const texto = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max
const valida = (p: Partial<Pessoa> | null): p is Pessoa =>
  !!p && texto(p.id, 40) && texto(p.project, 40) && texto(p.task, 80) && Number.isFinite(p.since) &&
  APARENCIAS.includes(p.agent!) && SITUACOES.includes(p.status!) &&
  (p.name === undefined || texto(p.name, 20)) && (p.post === undefined || texto(p.post, 60)) && (p.boss === undefined || texto(p.boss, 40))

export function lerGente(dados: string): Pessoa[] {
  try {
    const lista: unknown = JSON.parse(dados)
    return Array.isArray(lista) ? lista.filter(valida) : []
  } catch { return [] }
}

/** Escuta a ponte e tenta de novo sozinho. Devolve como desligar. */
export function ouvirPonte(mudou: (gente: Pessoa[]) => void, ligada: (sim: boolean) => void) {
  let fonte: EventSource, espera: ReturnType<typeof setTimeout>, sumir: ReturnType<typeof setTimeout> | undefined
  const ligar = () => {
    fonte = new EventSource(ENDERECO)
    fonte.onopen = () => { clearTimeout(sumir); sumir = undefined; ligada(true) }
    fonte.onmessage = (e: MessageEvent<string>) => mudou(lerGente(e.data))
    fonte.onerror = () => {
      ligada(false)
      // uma piscada na ligação não esvazia o escritório
      sumir ??= setTimeout(() => mudou([]), 6000)
      if (fonte.readyState === EventSource.CLOSED) espera = setTimeout(ligar, 5000)
    }
  }
  ligar()
  return () => { clearTimeout(espera); clearTimeout(sumir); fonte.close() }
}
