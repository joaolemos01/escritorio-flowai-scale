import { describe, expect, it } from 'vitest'
import { examinar } from '../scripts/verificar.mjs'

const nomes = ['Padaria Fictícia']
// montados em pedaços para o próprio teste não ser barrado
const j = (...p: string[]) => p.join('')

describe('verificação antes do GitHub', () => {
  it.each([
    ['chave de API', 'a.ts', j('x = "sk-', 'ant-api03-abcdefghijklmnopqrstuv"')],
    ['token do GitHub', 'a.ts', j('gh', 'p_', 'a'.repeat(36))],
    ['chave privada', 'a.pem', j('-----BEGIN RSA ', 'PRIVATE KEY-----')],
    ['arquivo .env', 'pasta/.env.local', 'X=1'],
    ['e-mail', 'a.md', j('fulano', '@', 'gmail.com')],
    ['telefone', 'a.md', j('(83) ', '91234-5678')],
    ['caminho da máquina', 'a.md', j('C:\\', 'Users\\fulano')],
    ['nome de cliente', 'a.md', j('site da PADARIA ', 'FICTICIA')],
    ['nome de cliente', j('padaria ', 'fictícia.png'), ''],
    ['pasta que fica só na máquina', 'docs/superpowers/x.md', ''],
  ])('barra %s', (motivo, caminho, texto) => {
    expect(examinar(caminho, texto, nomes)).toContain(motivo)
  })

  it('aceita texto comum e o e-mail anônimo do GitHub', () => {
    expect(examinar('README.md', 'Mesa 1.4 x 0.75 m, 1+fulano@users.noreply.github.com', nomes)).toEqual([])
  })
})
