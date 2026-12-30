import { useRef, useState, type FormEvent, type PointerEvent } from 'react'
import type { Controle } from '../App'
import { erroNoNome, limiteDeImpostores, limparNome, MAX_JOGADORES, MIN_JOGADORES, TAMANHO_NOME } from '../jogo/partida'
import type { Jogador, Opcoes as TipoOpcoes } from '../jogo/tipos'
import { BANCO, IDS } from '../palavras'
import { Chave, Escolha, Topo } from '../pecas'

function Linha({ jogador, outros, aoRenomear, aoRemover, aoMover, aoPegar, arrastando }: {
  jogador: Jogador; outros: Jogador[]; arrastando: boolean
  aoRenomear: (nome: string) => void; aoRemover: () => void
  aoMover: (passo: -1 | 1) => void; aoPegar: (e: PointerEvent<HTMLButtonElement>) => void
}) {
  const [texto, setTexto] = useState(jogador.nome)
  const erro = texto === jogador.nome ? null : erroNoNome(texto, outros)
  const terminar = () => {
    if (erro) setTexto(jogador.nome)
    else { setTexto(limparNome(texto)); aoRenomear(limparNome(texto)) }
  }
  return (
    <li className={arrastando ? 'arrastando' : undefined}>
      <button
        className="alca" aria-label={`Mover ${jogador.nome}. Use as setas para cima e para baixo.`} onPointerDown={aoPegar}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
          e.preventDefault()
          aoMover(e.key === 'ArrowUp' ? -1 : 1)
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14" /></svg>
      </button>
      <input
        value={texto} maxLength={TAMANHO_NOME} aria-label={`Nome de ${jogador.nome}`} aria-invalid={Boolean(erro)}
        onChange={(e) => setTexto(e.target.value)} onBlur={terminar}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
      />
      <button className="icone" aria-label={`Remover ${jogador.nome}`} onClick={aoRemover}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </li>
  )
}

export function TelaJogadores({ dados, mudar, ir }: Controle) {
  const { jogadores } = dados
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [arrastado, setArrastado] = useState<string | null>(null)
  const lista = useRef<HTMLUListElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const faltam = MIN_JOGADORES - jogadores.length

  const trocar = (novos: Jogador[]) => mudar({
    jogadores: novos,
    opcoes: { ...dados.opcoes, impostores: Math.min(dados.opcoes.impostores, limiteDeImpostores(novos.length)) },
  })
  const levar = (id: string, destino: number) => {
    const quem = jogadores.find((j) => j.id === id)!
    const resto = jogadores.filter((j) => j.id !== id)
    const alvo = Math.max(0, Math.min(resto.length, destino))
    if (jogadores[alvo] !== quem) trocar([...resto.slice(0, alvo), quem, ...resto.slice(alvo)])
  }
  const adicionar = (e: FormEvent) => {
    e.preventDefault()
    const problema = erroNoNome(nome, jogadores)
    setErro(problema)
    if (problema) return
    trocar([...jogadores, { id: crypto.randomUUID(), nome: limparNome(nome) }])
    setNome('')
    campo.current?.focus()
  }

  return (
    <main className="tela">
      <Topo titulo="Quem vai jogar?" aoVoltar={() => ir('inicio')} />
      {jogadores.length < MAX_JOGADORES ? (
        <form className="adicionar" onSubmit={adicionar}>
          <input
            ref={campo} value={nome} maxLength={TAMANHO_NOME} placeholder="Nome do jogador" aria-label="Nome do jogador"
            autoComplete="off" autoCapitalize="words" enterKeyHint="done"
            onChange={(e) => { setNome(e.target.value); setErro(null) }}
          />
          <button className="papel">Adicionar</button>
          {erro && <p className="erro" role="alert">{erro}</p>}
        </form>
      ) : <p className="nota">Limite de {MAX_JOGADORES} jogadores atingido.</p>}
      {jogadores.length > 1 && <p className="nota">Arraste para seguir a ordem em que estão sentados.</p>}
      <ul
        className="jogadores" ref={lista}
        onPointerMove={(e) => {
          if (!arrastado || !lista.current) return
          const linhas = [...lista.current.children].map((l) => l.getBoundingClientRect())
          const alvo = linhas.findIndex((r) => e.clientY < r.bottom)
          levar(arrastado, alvo < 0 ? linhas.length - 1 : alvo)
        }}
        onPointerUp={() => setArrastado(null)} onPointerCancel={() => setArrastado(null)}
      >
        {jogadores.map((j, i) => (
          <Linha
            key={j.id} jogador={j} outros={jogadores.filter((o) => o.id !== j.id)} arrastando={arrastado === j.id}
            aoRenomear={(novo) => trocar(jogadores.map((o) => (o.id === j.id ? { ...o, nome: novo } : o)))}
            aoRemover={() => trocar(jogadores.filter((o) => o.id !== j.id))}
            aoMover={(passo) => levar(j.id, i + passo)}
            aoPegar={(e) => {
              // Captura na lista: a linha muda de lugar no meio do gesto.
              lista.current?.setPointerCapture(e.pointerId)
              setArrastado(j.id)
            }}
          />
        ))}
      </ul>
      <div className="acoes">
        <button className="principal" disabled={faltam > 0} onClick={() => ir('opcoes')}>
          {faltam > 0 ? `${faltam === 1 ? 'Falta 1 jogador' : `Faltam ${faltam} jogadores`}` : `Continuar com ${jogadores.length}`}
        </button>
      </div>
    </main>
  )
}

export function Opcoes({ dados, mudar, ir, sortear }: Controle) {
  const o = dados.opcoes
  const trocar = (parte: Partial<TipoOpcoes>) => mudar({ opcoes: { ...o, ...parte } })
  const limite = limiteDeImpostores(dados.jogadores.length)
  const todas = o.categorias.length === IDS.length
  return (
    <main className="tela">
      <Topo titulo="Opções da rodada" aoVoltar={() => ir('jogadores')} />
      <div className="folha">
        <Escolha
          nome="Dica para o impostor" valor={o.comDica ? 'com' : 'sem'} itens={[['com', 'Com dica'], ['sem', 'Sem dica']]}
          ajuda={o.comDica ? 'Ele recebe uma pista vaga para conseguir improvisar.' : 'Ele só fica sabendo que é o impostor.'}
          aoMudar={(v) => trocar({ comDica: v === 'com' })}
        />
        {limite > 1 && (
          <Escolha
            nome="Impostores" valor={o.impostores} ajuda="O grupo só vence se pegar todos."
            itens={Array.from({ length: limite }, (_, i) => [i + 1, String(i + 1)])} aoMudar={(impostores) => trocar({ impostores })}
          />
        )}
        <Escolha
          nome="Voltas de dicas" valor={o.voltas} ajuda="Quantas vezes cada um fala antes da conversa."
          itens={[[1, '1'], [2, '2'], [3, '3']]} aoMudar={(voltas) => trocar({ voltas })}
        />
        <Escolha
          nome="Tempo de conversa" valor={o.minutos} ajuda="Em minutos. O tempo avisa, mas não interrompe."
          itens={[[0, 'Livre'], [1, '1'], [2, '2'], [3, '3'], [5, '5']]} aoMudar={(minutos) => trocar({ minutos })}
        />
        <Escolha
          nome="Ordem da fila" valor={o.ordem}
          ajuda={o.ordem === 'mesa' ? 'Segue a mesa, começando por alguém sorteado.' : 'A ordem inteira é sorteada.'}
          itens={[['mesa', 'Da mesa'], ['sorteada', 'Sorteada']]} aoMudar={(ordem) => trocar({ ordem })}
        />
        <Chave nome="Impostor vê a categoria" ajuda="Deixa a vida dele mais fácil." valor={o.verCategoria} aoMudar={(verCategoria) => trocar({ verCategoria })} />
        {limite > 1 && o.impostores > 1 && (
          <Chave nome="Impostores se conhecem" ajuda="Cada um vê quem são os outros." valor={o.seConhecem} aoMudar={(seConhecem) => trocar({ seConhecem })} />
        )}
        <Chave nome="Placar" ajuda="Soma pontos até encerrar a sessão." valor={o.comPlacar} aoMudar={(comPlacar) => trocar({ comPlacar })} />
        <fieldset className="opcao">
          <legend>Categorias</legend>
          <div className="linha">
            <p>{todas ? 'Todas valendo.' : `${o.categorias.length} de ${IDS.length} escolhidas.`}</p>
            <button type="button" className="link" onClick={() => trocar({ categorias: todas ? [IDS[0]] : IDS })}>
              {todas ? 'Escolher algumas' : 'Marcar todas'}
            </button>
          </div>
          <div className="fichas">
            {BANCO.map((c) => {
              const marcada = o.categorias.includes(c.id)
              return (
                <label key={c.id}>
                  <input
                    type="checkbox" checked={marcada} disabled={marcada && o.categorias.length === 1}
                    onChange={() => trocar({ categorias: marcada ? o.categorias.filter((x) => x !== c.id) : [...o.categorias, c.id] })}
                  />
                  <span>{c.nome}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </div>
      <div className="acoes fixa"><button className="principal" onClick={sortear}>Sortear e começar</button></div>
    </main>
  )
}
