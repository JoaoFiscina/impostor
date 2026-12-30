import { useState, type FormEvent } from 'react'
import type { Controle } from '../App'
import { erroNoNome, MAX_JOGADORES, TAMANHO_NOME } from '../jogo/partida'
import type { Jogador, Rodada, Sessao } from '../jogo/tipos'
import { Janela, listar } from '../pecas'

export function Placar({ sessao, ganhos }: { sessao: Sessao; ganhos?: Record<string, number> }) {
  const linhas = sessao.jogadores
    .map((j) => ({ ...j, pontos: sessao.placar[j.id] ?? 0 }))
    .sort((a, b) => b.pontos - a.pontos)
  return (
    <table className="placar">
      <caption>Placar</caption>
      <tbody>
        {linhas.map((j) => (
          <tr key={j.id}>
            <th scope="row">{j.nome}</th>
            <td className="ganho">{ganhos?.[j.id] ? `+${ganhos[j.id]}` : ''}</td>
            <td>{j.pontos}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Encerrar({ sessao, encerrar, aoFechar }: { sessao: Sessao; encerrar: () => void; aoFechar: () => void }) {
  return (
    <Janela titulo="Encerrar a sessão?" aoFechar={aoFechar}>
      <p>O placar é zerado. Os nomes ficam salvos para a próxima.</p>
      {sessao.opcoes.comPlacar && <Placar sessao={sessao} />}
      <button className="principal" onClick={encerrar}>Encerrar sessão</button>
      <button className="papel" onClick={aoFechar}>Continuar jogando</button>
    </Janela>
  )
}

function Lista({ jogadores, aoEscolher }: { jogadores: Jogador[]; aoEscolher: (j: Jogador) => void }) {
  return (
    <div className="nomes">
      {jogadores.map((j) => <button key={j.id} className="papel" onClick={() => aoEscolher(j)}>{j.nome}</button>)}
    </div>
  )
}

type Pagina = 'opcoes' | 'rever' | 'anular' | 'recomecar' | 'saiu' | 'chegou' | 'encerrar'

export function Menu({ sessao, r, agir, sortear, encerrar, aoFechar, aoRever }: Controle & {
  sessao: Sessao; r: Rodada; aoFechar: () => void; aoRever: (id: string) => void
}) {
  const [pagina, setPagina] = useState<Pagina>('opcoes')
  const [saindo, setSaindo] = useState<Jogador | null>(null)
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const acabou = r.fase === 'resultado' || r.fase === 'anulada'
  const falando = ['dicas', 'discussao', 'votacao'].includes(r.fase)
  const jaViram = r.fase === 'entrega' ? r.participantes.slice(0, r.entrega.indice) : falando ? r.participantes : []
  const todos = [...sessao.jogadores, ...sessao.chegando]
  const inicio = () => setPagina('opcoes')

  if (pagina === 'encerrar') return <Encerrar sessao={sessao} encerrar={encerrar} aoFechar={inicio} />
  if (pagina === 'rever') {
    return (
      <Janela titulo="Quem quer rever?" aoFechar={inicio}>
        <Lista jogadores={jaViram} aoEscolher={(j) => aoRever(j.id)} />
        <button className="discreto" onClick={inicio}>Cancelar</button>
      </Janela>
    )
  }
  if (pagina === 'anular') {
    return (
      <Janela titulo="Anular e sortear de novo?" aoFechar={inicio}>
        <p>Troca a palavra e os papéis. Ninguém pontua nesta rodada.</p>
        <button className="principal" onClick={sortear}>Anular e sortear</button>
        <button className="papel" onClick={inicio}>Cancelar</button>
      </Janela>
    )
  }
  if (pagina === 'recomecar') {
    return (
      <Janela titulo="Recomeçar as dicas?" aoFechar={inicio}>
        <p>A fila volta ao começo. A palavra e os papéis continuam os mesmos.</p>
        <button className="principal" onClick={() => { agir({ tipo: 'recomecarDicas' }); aoFechar() }}>Recomeçar dicas</button>
        <button className="papel" onClick={inicio}>Cancelar</button>
      </Janela>
    )
  }
  if (pagina === 'saiu') {
    return saindo ? (
      <Janela titulo={`${saindo.nome} saiu do jogo?`} aoFechar={() => setSaindo(null)}>
        <p>{acabou ? 'A próxima rodada começa sem essa pessoa.' : 'Se der para continuar, a rodada segue. Se não der, ela é anulada.'}</p>
        <button className="principal" onClick={() => { agir({ tipo: 'saiu', id: saindo.id }); aoFechar() }}>Confirmar saída</button>
        <button className="papel" onClick={() => setSaindo(null)}>Cancelar</button>
      </Janela>
    ) : (
      <Janela titulo="Quem saiu?" aoFechar={inicio}>
        <Lista jogadores={sessao.jogadores} aoEscolher={setSaindo} />
        <button className="discreto" onClick={inicio}>Cancelar</button>
      </Janela>
    )
  }
  if (pagina === 'chegou') {
    const enviar = (e: FormEvent) => {
      e.preventDefault()
      const problema = erroNoNome(nome, todos)
      setErro(problema)
      if (problema) return
      agir({ tipo: 'chegou', jogador: { id: crypto.randomUUID(), nome } })
      setNome('')
    }
    return (
      <Janela titulo="Quem chegou?" aoFechar={inicio}>
        <p>Entra na próxima rodada.</p>
        {todos.length < MAX_JOGADORES ? (
          <form className="adicionar" onSubmit={enviar}>
            <input
              value={nome} maxLength={TAMANHO_NOME} placeholder="Nome do jogador" aria-label="Nome do jogador" autoComplete="off"
              onChange={(e) => { setNome(e.target.value); setErro(null) }}
            />
            <button className="papel">Adicionar</button>
            {erro && <p className="erro" role="alert">{erro}</p>}
          </form>
        ) : <p>O grupo já tem {MAX_JOGADORES} jogadores.</p>}
        {sessao.chegando.length > 0 && <p>Esperando: <strong>{listar(sessao.chegando.map((j) => j.nome))}</strong></p>}
        <button className="principal" onClick={aoFechar}>Pronto</button>
      </Janela>
    )
  }
  return (
    <Janela titulo="Algo deu errado?" aoFechar={aoFechar}>
      <div className="menu">
        {jaViram.length > 0 && <button onClick={() => setPagina('rever')}><b>Rever meu papel</b><small>Esqueceu? Passe o celular e veja de novo.</small></button>}
        {!acabou && <button onClick={() => setPagina('anular')}><b>Anular e sortear de novo</b><small>Para quando alguém viu o que não devia.</small></button>}
        {falando && <button onClick={() => setPagina('recomecar')}><b>Recomeçar as dicas</b><small>Mesma palavra, fila do começo.</small></button>}
        <button onClick={() => setPagina('saiu')}><b>Alguém saiu</b><small>Tira a pessoa da fila.</small></button>
        <button onClick={() => setPagina('chegou')}><b>Alguém chegou</b><small>Joga a partir da próxima rodada.</small></button>
        <button className="perigo" onClick={() => setPagina('encerrar')}><b>Encerrar sessão</b><small>Mostra o placar e volta ao início.</small></button>
      </div>
      <button className="principal" onClick={aoFechar}>Voltar ao jogo</button>
    </Janela>
  )
}
