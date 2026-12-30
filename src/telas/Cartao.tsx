import { useEffect, useState } from 'react'
import { vibrar } from '../aparelho'
import type { Preferencias } from '../jogo/memoria'
import type { Sessao } from '../jogo/tipos'
import { listar } from '../pecas'

function papelDe({ rodada, opcoes }: Sessao, id: string) {
  const r = rodada!
  if (!r.impostores.includes(id)) {
    return { rotulo: 'A palavra é', principal: r.palavra, detalhes: [`Categoria: ${r.categoria}`, 'Dê uma dica sem entregar.'] }
  }
  const parceiros = r.participantes.filter((j) => j.id !== id && r.impostores.includes(j.id)).map((j) => j.nome)
  const detalhes = [
    opcoes.comDica && `Pista: ${r.pista}`,
    opcoes.verCategoria && `Categoria: ${r.categoria}`,
    opcoes.seConhecem && parceiros.length > 0 && `Com você: ${listar(parceiros)}`,
  ].filter((d): d is string => Boolean(d))
  return { rotulo: 'O seu papel é', principal: 'Impostor', detalhes: [...detalhes, 'Escute bem e disfarce.'] }
}

/** O papel só entra na página enquanto o cartão está aberto. */
export function Cartao({ sessao, id, preferencias, aoVer }: {
  sessao: Sessao; id: string; preferencias: Preferencias; aoVer: (aberto: boolean) => void
}) {
  const [aberto, setAberto] = useState(false)
  const [tocar, setTocar] = useState(preferencias.tocarParaVer)

  const mudar = (valor: boolean) => {
    if (valor === aberto) return
    if (valor && preferencias.vibracao) vibrar(20)
    setAberto(valor)
    aoVer(valor)
  }

  useEffect(() => {
    if (!aberto) return
    const esconder = () => { setAberto(false); aoVer(false) }
    addEventListener('blur', esconder)
    addEventListener('pagehide', esconder)
    document.addEventListener('visibilitychange', esconder)
    return () => {
      removeEventListener('blur', esconder)
      removeEventListener('pagehide', esconder)
      document.removeEventListener('visibilitychange', esconder)
    }
  }, [aberto, aoVer])

  const papel = aberto ? papelDe(sessao, id) : null
  const segurar = {
    onPointerDown: (e: React.PointerEvent) => { if (e.button === 0) mudar(true) },
    onPointerUp: () => mudar(false),
    onPointerCancel: () => mudar(false),
    onPointerLeave: () => mudar(false),
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); mudar(true) } },
    onKeyUp: () => mudar(false),
  }
  return (
    <>
      <button
        className={`cartao${aberto ? ' aberto' : ''}`} aria-live="polite" onContextMenu={(e) => e.preventDefault()}
        {...(tocar ? { onClick: () => mudar(!aberto) } : segurar)}
      >
        {papel ? (
          <>
            <span className="rotulo">{papel.rotulo}</span>
            <strong className={papel.principal.length > 13 ? 'longo' : undefined}>{papel.principal}</strong>
            <span className="detalhes">{papel.detalhes.map((d) => <span key={d}>{d}</span>)}</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM4 20L20 4" /></svg>
            <span className="convite">{tocar ? 'Toque para ver' : 'Segure para ver'}</span>
            <span className="rotulo">{tocar ? 'Toque de novo para esconder' : 'Solte para esconder'}</span>
          </>
        )}
      </button>
      <button className="link" onClick={() => { mudar(false); setTocar(!tocar) }}>
        {tocar ? 'Prefiro segurar' : 'Prefiro tocar'}
      </button>
    </>
  )
}
