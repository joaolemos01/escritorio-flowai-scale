// Barra o que não pode ir ao GitHub. Roda antes de cada commit e de cada envio.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const SEGREDOS = [
  ['chave de API', /\b(?:sk-(?:ant-|proj-)?[\w-]{20,}|gsk_\w{20,}|hf_[A-Za-z0-9]{20,}|AIza[\w-]{30,}|AKIA[A-Z0-9]{16}|xox[abprs]-[\w-]{10,})/],
  ['token do GitHub', /\b(?:gh[pousr]_\w{30,}|github_pat_\w{20,})/],
  ['token do Telegram', /\b\d{8,10}:AA[\w-]{30,}/],
  ['token da Meta', /\bEAA[A-Za-z0-9]{60,}/],
  ['token JWT', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\./],
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['senha ou segredo em texto', /\b(?:password|passwd|senha|secret|api[_-]?key|token)["']?\s*[:=]\s*["'][^"'\s]{8,}["']/i],
]
const PESSOAIS = [
  ['caminho da máquina', /(?:[A-Za-z]:[\\/]+|\/[a-z]\/|\/)(?:Users|home)[\\/]+\w+/],
  ['e-mail', /\b[\w.+-]+@(?!(?:users\.)?noreply\.|[\w.-]*anthropic\.com)[\w-]+(?:\.[\w-]+)*\.(?:com|br|net|org|io|dev|tech)\b/i],
  ['telefone', /(?:\+55[\s-]?)?\(\d{2}\)\s?9?\d{4}[-\s]?\d{4}\b|\+?\b55\d{10,11}\b/],
]
const simples = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Motivos para barrar um arquivo; lista vazia quer dizer limpo. */
export function examinar(caminho, texto, nomes) {
  const motivos = []
  const partes = caminho.split(/[\\/]/)
  if (partes.some((p) => /^\.env/.test(p))) motivos.push('arquivo .env')
  if (partes.includes('.privado') || caminho.startsWith('docs/superpowers/')) motivos.push('pasta que fica só na máquina')
  const regras = partes.at(-1) === 'package-lock.json' ? SEGREDOS : [...SEGREDOS, ...PESSOAIS]
  for (const [nome, padrao] of regras) if (padrao.test(texto)) motivos.push(nome)
  const plano = simples(`${caminho}\n${texto}`)
  if (nomes.some((n) => simples(n).trim() && plano.includes(simples(n).trim()))) motivos.push('nome de cliente')
  return motivos
}

function principal() {
  const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })
  const lista = '.privado/nomes.txt'
  const nomes = existsSync(lista) ? readFileSync(lista, 'utf8').split(/\r?\n/).filter(Boolean) : []
  const arquivos = git('ls-files', '-co', '--exclude-standard', '-z').toString().split('\0').filter(Boolean)
  let ruins = 0
  const relatar = (onde, motivos) => {
    if (!motivos.length) return
    ruins++
    console.error(`BARRADO ${onde}: ${motivos.join(', ')}`)
  }
  for (const a of arquivos) {
    if (existsSync(a)) relatar(a, examinar(a, readFileSync(a).toString('utf8'), nomes))
    // o que está no palco pode ser diferente do que está na pasta
    try { relatar(`${a} (no commit)`, examinar(a, git('show', `:${a}`).toString('utf8'), nomes)) } catch { /* ainda fora do palco */ }
  }
  if (!nomes.length) console.warn('Aviso: .privado/nomes.txt vazio; nomes de clientes não foram conferidos.')
  if (ruins) process.exit(1)
  console.log(`Verificação ok: ${arquivos.length} arquivos.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal()
