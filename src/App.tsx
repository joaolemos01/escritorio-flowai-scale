import { useEffect, useMemo, useState } from 'react'
import { Cena } from './cena/Cena'
import { SALAS } from './dados/salas'
import { Carregando, Cartao, Lista, Topo, Voltar } from './interface/Interface'
import { calcularPlanta } from './planta/planta'
import { paradas } from './planta/pontos'
import { useGente } from './vida/useGente'

const temWebGL = () => {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

export function App() {
  const planta = useMemo(() => calcularPlanta(SALAS), [])
  const [aberta, setAberta] = useState<string | null>(null)
  const [webgl] = useState(temWebGL)
  const livres = useMemo(() => paradas(planta), [planta])
  const { gente, ligacao } = useGente(planta, livres)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAberta(null)
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])

  const sala = planta.salas.find((s) => s.sala.id === aberta)?.sala
  return (
    <>
      <main className="palco">
        {webgl ? <Cena planta={planta} gente={gente} livres={livres} aberta={aberta} abrir={setAberta} /> : (
          <p className="sem-3d">Este navegador está sem suporte a 3D (WebGL). Ative a aceleração de hardware ou abra em outro navegador.</p>
        )}
      </main>
      {webgl && <Carregando />}
      <Topo ligacao={ligacao} gente={gente} abrir={setAberta} />
      {!sala && <Voltar />}
      <Lista gente={gente} salas={planta.salas.map((s) => s.sala)} aberta={aberta} abrir={setAberta} />
      {sala && <Cartao sala={sala} gente={gente.filter((p) => p.sala === sala.id)} fechar={() => setAberta(null)} />}
    </>
  )
}
