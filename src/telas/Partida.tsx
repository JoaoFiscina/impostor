import { useCallback, useEffect, useRef, useState } from 'react'
import type { Controle } from '../App'
import { tocar, vibrar } from '../aparelho'
import { filaTerminou, pontosDaRodada, tempoRestante } from '../jogo/partida'
import type { Rodada, Sessao } from '../jogo/tipos'
import { listar, Mascote } from '../pecas'
import { Cartao } from './Cartao'
import { Encerrar, Menu, Placar } from './Menu'

interface Props extends Controle { sessao: Sessao; r: Rodada; nome: (id: string) => string }

const TITULOS: Record<Rodada['fase'], string> = {
  entrega: 'Papéis', dicas: 'Dicas', discussao: 'Conversa', votacao: 'Votação',
  revelacao: 'Revelação', ultimaChance: 'Última chance', resultado: 'Resultado', anulada: 'Rodada anulada',
}

export function Partida(props: Controle & { menu: boolean; setMenu: (v: boolean) => void }) {
  const { dados, menu, setMenu, ir } = props
  const sessao = dados.sessao
  const r = sessao?.rodada
  const [revendo, setRevendo] = useState<string | null>(null)
  useEffect(() => { if (!r) ir('inicio') }, [r, ir])
  // Trocar de rodada, de fase ou de participantes encerra qualquer consulta ao papel.
  useEffect(() => setRevendo(null), [sessao?.numero, r?.fase, r?.participantes])
  if (!sessao || !r) return null
  const nome = (id: string) => [...r.participantes, ...sessao.jogadores].find((j) => j.id === id)?.nome ?? '?'
  const p: Props = { ...props, sessao, r, nome }
  const Fase = FASES[r.fase]
  return (
    <main className={`tela partida fase-${r.fase}`}>
      <header className="topo">
        <h1>{TITULOS[r.fase]}</h1>
        <span className="rodada">Rodada {sessao.numero}</span>
        <button className="icone" onClick={() => setMenu(true)} aria-label="Menu da partida">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </header>
      {revendo
        ? <Rever {...p} id={revendo} aoFechar={() => setRevendo(null)} />
        : <Fase key={r.fase === 'entrega' ? `${sessao.numero}-${r.participantes[r.entrega.indice].id}` : `${sessao.numero}-${r.fase}`} {...p} />}
      {menu && (
        <Menu {...props} sessao={sessao} r={r} aoFechar={() => setMenu(false)} aoRever={(id) => { setMenu(false); setRevendo(id) }} />
      )}
    </main>
  )
}

function Passe({ nome, texto, botao, aoTocar }: { nome: string; texto: string; botao: string; aoTocar: () => void }) {
  return (
    <>
      <div className="palco">
        <p className="sobre">{texto}</p>
        <p className="nome-grande">{nome}</p>
      </div>
      <div className="acoes"><button className="principal" onClick={aoTocar}>{botao}</button></div>
    </>
  )
}

function Rever({ id, nome, sessao, dados, aoFechar }: Props & { id: string; aoFechar: () => void }) {
  const [etapa, setEtapa] = useState<'passe' | 'cartao'>('passe')
  const nada = useCallback(() => {}, [])
  if (etapa === 'passe') {
    return <Passe nome={nome(id)} texto="Passe o celular para" botao="Sou eu" aoTocar={() => setEtapa('cartao')} />
  }
  return (
    <>
      <div className="palco"><Cartao sessao={sessao} id={id} preferencias={dados.preferencias} aoVer={nada} /></div>
      <div className="acoes"><button className="principal" onClick={aoFechar}>Voltar para a partida</button></div>
    </>
  )
}

function Entrega({ r, sessao, dados, agir }: Props) {
  const [viu, setViu] = useState(false)
  const [aberto, setAberto] = useState(false)
  const aoVer = useCallback((valor: boolean) => { setAberto(valor); if (valor) setViu(true) }, [])
  const jogador = r.participantes[r.entrega.indice]
  const progresso = `${r.entrega.indice + 1} de ${r.participantes.length}`
  if (r.entrega.etapa === 'passe') {
    return (
      <>
        <p className="progresso">{progresso}</p>
        <Passe nome={jogador.nome} texto="Passe o celular para" botao="Sou eu" aoTocar={() => agir({ tipo: 'mostrarCartao' })} />
      </>
    )
  }
  return (
    <>
      <p className="progresso">{progresso} · {jogador.nome}</p>
      <div className="palco"><Cartao sessao={sessao} id={jogador.id} preferencias={dados.preferencias} aoVer={aoVer} /></div>
      <div className="acoes">
        <button className={`principal${viu && !aberto ? '' : ' invisivel'}`} onClick={() => agir({ tipo: 'passarAdiante' })}>
          Já vi, passar adiante
        </button>
      </div>
    </>
  )
}

function Dicas({ r, nome, agir }: Props) {
  const terminou = filaTerminou(r)
  const ultimo = r.indice === r.fila.length - 1
  const seguinte = terminou ? null : r.fila[r.indice + 1] ?? (r.volta < r.voltas ? r.ordem[0] : null)
  const lista = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const ol = lista.current
    const item = ol?.children[Math.min(r.indice, r.fila.length - 1)] as HTMLElement | undefined
    if (ol && item) ol.scrollTop = item.offsetTop - ol.clientHeight / 2 + item.offsetHeight / 2
  }, [r.indice, r.fila])
  return (
    <>
      <p className="progresso">Volta {r.volta} de {r.voltas}</p>
      <div className="vez" aria-live="polite">
        {terminou ? (
          <><p className="sobre">Todo mundo falou</p><p className="nome-grande">E agora?</p></>
        ) : (
          <>
            <p className="sobre">Agora fala</p>
            <p className="nome-grande" data-teste="vez" key={`${r.volta}-${r.fila[r.indice]}`}>{nome(r.fila[r.indice])}</p>
            <p className="depois">{seguinte ? <>Depois: <strong>{nome(seguinte)}</strong></> : 'É a última dica.'}</p>
          </>
        )}
      </div>
      <ol className="fila" ref={lista} aria-label="Fila das dicas" tabIndex={0}>
        {r.fila.map((id, i) => {
          const estado = i < r.indice ? 'falou' : i === r.indice ? 'agora' : 'falta'
          return (
            <li key={id} className={estado} aria-current={estado === 'agora' ? 'step' : undefined}>
              <span className="numero">{i + 1}</span>
              <span className="quem">{nome(id)}</span>
              <span className="estado">{estado === 'falou' ? 'já falou' : estado === 'agora' ? 'falando' : ''}</span>
            </li>
          )
        })}
      </ol>
      <div className="acoes">
        {terminou ? (
          <>
            <button className="principal" onClick={() => agir({ tipo: 'discutir', agora: Date.now() })}>Ir para a conversa</button>
            <div className="dupla">
              <button className="discreto" onClick={() => agir({ tipo: 'voltar' })} disabled={!r.historico.length}>Voltar</button>
              <button className="discreto" onClick={() => agir({ tipo: 'maisUmaVolta' })}>Mais uma volta</button>
            </div>
          </>
        ) : (
          <>
            <button className="principal" onClick={() => agir({ tipo: 'proximo' })}>Próximo</button>
            <div className="dupla">
              <button className="discreto" onClick={() => agir({ tipo: 'voltar' })} disabled={!r.historico.length}>Voltar</button>
              <button className="discreto" onClick={() => agir({ tipo: 'pular' })} disabled={ultimo}>Pular</button>
            </div>
          </>
        )}
      </div>
    </>
  )
}

function Discussao({ r, dados, agir }: Props) {
  const [agora, setAgora] = useState(Date.now)
  const relogio = r.relogio
  const andando = Boolean(relogio && relogio.desde !== null)
  const resta = tempoRestante(r, agora)
  const acabou = relogio !== null && resta === 0
  // Se já abriu com o tempo esgotado (depois de recarregar), não apita de novo.
  const avisado = useRef(acabou)
  const { som, vibracao } = dados.preferencias

  useEffect(() => {
    setAgora(Date.now())
    if (!andando) return
    const t = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(t)
  }, [andando, relogio])
  useEffect(() => {
    if (!acabou) { avisado.current = false; return }
    if (avisado.current) return
    avisado.current = true
    if (som) tocar([660, 520, 660])
    if (vibracao) vibrar([120, 80, 120])
  }, [acabou, som, vibracao])

  const segundos = Math.ceil(resta / 1000)
  return (
    <>
      <div className="palco">
        <p className="sobre">{acabou ? 'O tempo acabou. Hora de decidir.' : 'Quem não convenceu?'}</p>
        {relogio
          ? <p className="relogio" role="timer">{Math.floor(segundos / 60)}:{String(segundos % 60).padStart(2, '0')}</p>
          : <p className="nome-grande">Conversem à vontade</p>}
        {relogio && (
          <div className="dupla">
            <button className="discreto" disabled={acabou} onClick={() => agir({ tipo: andando ? 'pausar' : 'retomar', agora: Date.now() })}>
              {andando ? 'Pausar' : 'Retomar'}
            </button>
            <button className="discreto" onClick={() => agir({ tipo: 'maisTempo', agora: Date.now() })}>Mais 30 s</button>
          </div>
        )}
      </div>
      <div className="acoes"><button className="principal" onClick={() => agir({ tipo: 'votar' })}>Ir para a votação</button></div>
    </>
  )
}

function Votacao({ r, nome, dados, agir }: Props) {
  const [marcados, setMarcados] = useState<string[]>([])
  const [empate, setEmpate] = useState(false)
  const [contagem, setContagem] = useState<number | null>(null)
  const quantos = r.impostores.length
  const elegiveis = r.candidatos ?? r.participantes.map((j) => j.id)
  const validos = marcados.filter((id) => elegiveis.includes(id))
  const { som, vibracao } = dados.preferencias

  useEffect(() => {
    if (contagem === null) return
    if (som) tocar([contagem ? 440 : 880])
    if (vibracao) vibrar(contagem ? 30 : 120)
    const t = setTimeout(() => setContagem(contagem ? contagem - 1 : null), contagem ? 800 : 1400)
    return () => clearTimeout(t)
  }, [contagem, som, vibracao])

  const marcar = (id: string) => {
    if (validos.includes(id)) return setMarcados(validos.filter((x) => x !== id))
    if (empate) return setMarcados([...validos, id])
    setMarcados(quantos === 1 ? [id] : validos.length < quantos ? [...validos, id] : validos)
  }
  const pronto = empate ? validos.length > quantos : validos.length === quantos
  const instrucao = empate
    ? 'Marque todos que empataram.'
    : r.candidatos ? 'Desempate: votem só entre estes.'
      : quantos === 1 ? 'Apontem juntos e marquem o mais votado.' : `Apontem juntos e marquem os ${quantos} mais votados.`

  if (contagem !== null) {
    return <div className="palco contagem" role="status"><p key={contagem}>{contagem || 'Apontem!'}</p></div>
  }
  return (
    <>
      <div className="linha instrucao">
        <p>{instrucao}</p>
        {!empate && <button className="papel" onClick={() => setContagem(3)}>Contar 3, 2, 1</button>}
      </div>
      <div className="suspeitos">
        {elegiveis.map((id) => (
          <label key={id}>
            <input type="checkbox" checked={validos.includes(id)} onChange={() => marcar(id)} />
            <span>{nome(id)}</span>
          </label>
        ))}
      </div>
      <div className="acoes">
        <button
          className="principal" disabled={!pronto}
          onClick={() => {
            agir(empate ? { tipo: 'desempatar', candidatos: validos } : { tipo: 'confirmarVotos', votos: validos })
            setEmpate(false)
            setMarcados([])
          }}
        >
          {empate ? 'Votar de novo entre eles' : 'Confirmar'}
        </button>
        {r.candidatos
          ? <button className="discreto" onClick={() => agir({ tipo: 'empatouDeNovo' })}>Empatou de novo</button>
          : (
            <button className="discreto" onClick={() => { setEmpate(!empate); setMarcados([]) }}>
              {empate ? 'Não empatou' : 'Deu empate'}
            </button>
          )}
      </div>
    </>
  )
}

function Revelacao({ r, nome, agir }: Props) {
  const acao = useRef(agir)
  acao.current = agir
  useEffect(() => {
    const t = setTimeout(() => acao.current({ tipo: 'revelar' }), 2600)
    return () => clearTimeout(t)
  }, [])
  return (
    <button className="palco suspense" onClick={() => agir({ tipo: 'revelar' })}>
      <span className="sobre">{r.votos.length ? 'O grupo apontou' : 'Empate de novo'}</span>
      <span className="nome-grande">{r.votos.length ? listar(r.votos.map(nome)) : 'Ninguém decidiu'}</span>
      <span className="pontinhos" aria-hidden="true"><i /><i /><i /></span>
      <span className="sobre">Toque para revelar</span>
    </button>
  )
}

function UltimaChance({ r, nome, agir }: Props) {
  return (
    <>
      <div className="palco entrada">
        <Mascote humor="esperto" />
        <p className="sobre">Pegaram!</p>
        <p className="nome-grande">{listar(r.impostores.map(nome))}</p>
        <p>{r.impostores.length === 1 ? 'Diga em voz alta: qual era a palavra?' : 'Combinem e digam em voz alta: qual era a palavra?'}</p>
      </div>
      <div className="acoes">
        <button className="principal" onClick={() => agir({ tipo: 'ultimaChance', acertou: false })}>Errou</button>
        <button className="papel" onClick={() => agir({ tipo: 'ultimaChance', acertou: true })}>Acertou</button>
      </div>
    </>
  )
}

function Resultado({ r, sessao, nome, dados, sortear, ir, encerrar }: Props) {
  const { som, vibracao } = dados.preferencias
  useEffect(() => {
    if (som) tocar(r.desfecho === 'grupo' ? [523, 659, 784] : [392, 330, 262])
    if (vibracao) vibrar(60)
    // Só ao chegar ao resultado.
  }, [])
  const um = r.impostores.length === 1
  const titulo = r.desfecho === 'grupo' ? 'O grupo venceu!'
    : r.desfecho === 'virada' ? 'Virada no fim!' : um ? 'O impostor escapou!' : 'Os impostores escaparam!'
  return (
    <>
      <div className="rolagem entrada">
        <div className="veredito">
          <Mascote humor={r.desfecho === 'grupo' ? 'feliz' : 'esperto'} />
          <h2>{titulo}</h2>
        </div>
        <dl className="papel ficha">
          <div className="destaque"><dt>A palavra era</dt><dd>{r.palavra}</dd></div>
          <div><dt>{um ? 'Impostor' : 'Impostores'}</dt><dd>{listar(r.impostores.map(nome))}</dd></div>
          <div><dt>Categoria</dt><dd>{r.categoria}</dd></div>
          {sessao.opcoes.comDica && <div><dt>Pista do impostor</dt><dd>{r.pista}</dd></div>}
        </dl>
        {sessao.opcoes.comPlacar && r.desfecho && <Placar sessao={sessao} ganhos={pontosDaRodada(r, r.desfecho)} />}
      </div>
      <Seguir sessao={sessao} sortear={sortear} ir={ir} encerrar={encerrar} />
    </>
  )
}

function Anulada({ sessao, sortear, ir, encerrar }: Props) {
  return (
    <>
      <div className="palco">
        <Mascote />
        <p className="nome-grande">Rodada anulada</p>
        <p>Ninguém pontua. É só sortear outra.</p>
      </div>
      <Seguir sessao={sessao} sortear={sortear} ir={ir} encerrar={encerrar} />
    </>
  )
}

function Seguir({ sessao, sortear, ir, encerrar }: Pick<Props, 'sessao' | 'sortear' | 'ir' | 'encerrar'>) {
  const [fim, setFim] = useState(false)
  return (
    <div className="acoes">
      <button className="principal" onClick={sortear}>Nova rodada</button>
      <div className="dupla">
        <button className="discreto" onClick={() => ir('opcoes')}>Mudar opções</button>
        <button className="discreto" onClick={() => setFim(true)}>Encerrar sessão</button>
      </div>
      {fim && <Encerrar sessao={sessao} encerrar={encerrar} aoFechar={() => setFim(false)} />}
    </div>
  )
}

const FASES = {
  entrega: Entrega, dicas: Dicas, discussao: Discussao, votacao: Votacao,
  revelacao: Revelacao, ultimaChance: UltimaChance, resultado: Resultado, anulada: Anulada,
}
