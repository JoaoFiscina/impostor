import { useEffect, useRef, type ReactNode } from 'react'

export function Mascote({ humor = 'pisca' }: { humor?: 'pisca' | 'feliz' | 'esperto' }) {
  return (
    <svg className="mascote" viewBox="90 95 340 320" aria-hidden="true">
      <path d="M116 150 372 118l34 232-256 44z" fill="#ffc83d" />
      <path d="M132 134 392 150l-20 246-250-26z" fill="#fff3dc" />
      <path d="M392 150l-4 52-56-56z" fill="#ff5d4a" />
      <g fill="none" stroke="#17204a" strokeWidth="18" strokeLinecap="round">
        {humor === 'feliz'
          ? <path d="M178 254q26-30 52 0M278 256q28-30 56 2" />
          : <><circle cx="204" cy="246" r="16" fill="#17204a" /><path d="M278 254q28-30 56 2" /></>}
        {humor === 'esperto' ? <path d="M208 326q70 8 108-24" /> : <path d="M202 318q56 40 116-6" />}
      </g>
    </svg>
  )
}

export function Janela({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal() }, [])
  return (
    <dialog
      ref={ref} className="janela" aria-labelledby="titulo-janela"
      onCancel={(e) => { e.preventDefault(); aoFechar() }}
      onClick={(e) => { if (e.target === e.currentTarget) aoFechar() }}
    >
      <div className="janela-miolo">
        <h2 id="titulo-janela">{titulo}</h2>
        {children}
      </div>
    </dialog>
  )
}

export function Escolha<T extends string | number>({ nome, ajuda, valor, itens, aoMudar }: {
  nome: string; ajuda: string; valor: T; itens: [T, string][]; aoMudar: (v: T) => void
}) {
  return (
    <fieldset className="opcao">
      <legend>{nome}</legend>
      <p>{ajuda}</p>
      <div className="segmentos">
        {itens.map(([v, rotulo]) => (
          <label key={v}>
            <input type="radio" name={nome} checked={v === valor} onChange={() => aoMudar(v)} />
            <span>{rotulo}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Chave({ nome, ajuda, valor, aoMudar }: {
  nome: string; ajuda: string; valor: boolean; aoMudar: (v: boolean) => void
}) {
  return (
    <label className="opcao chave">
      <span><strong>{nome}</strong><small>{ajuda}</small></span>
      <input type="checkbox" role="switch" checked={valor} onChange={(e) => aoMudar(e.target.checked)} />
    </label>
  )
}

export function Topo({ titulo, aoVoltar }: { titulo: string; aoVoltar: () => void }) {
  return (
    <header className="topo">
      <button className="icone" onClick={aoVoltar} aria-label="Voltar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <h1>{titulo}</h1>
    </header>
  )
}

export const listar = (nomes: string[]) => new Intl.ListFormat('pt-BR').format(nomes)
