import { useCallback, useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useTelaAcesa } from './aparelho'
import { carregar, guardar, type Guardado } from './jogo/memoria'
import { agir, MIN_JOGADORES, novaRodada } from './jogo/partida'
import { sortear } from './jogo/sorteio'
import type { Acao, Sessao } from './jogo/tipos'
import { BANCO, IDS } from './palavras'
import { ComoJogar, Configuracoes, Inicio } from './telas/Inicio'
import { Opcoes, TelaJogadores } from './telas/Preparo'
import { Partida } from './telas/Partida'

export type Tela = 'inicio' | 'ajuda' | 'config' | 'jogadores' | 'opcoes' | 'partida'

export interface Controle {
  dados: Guardado
  ir: (tela: Tela) => void
  mudar: (parte: Partial<Guardado>) => void
  agir: (acao: Acao) => void
  /** Começa, repete ou sorteia de novo, sempre com os jogadores e opções atuais. */
  sortear: () => void
  encerrar: () => void
}

const EM_JOGO = 'impostor:em-jogo'
const ANTERIOR: Record<Tela, Tela> = {
  inicio: 'inicio', ajuda: 'inicio', config: 'inicio', jogadores: 'inicio', opcoes: 'jogadores', partida: 'partida',
}

const emJogo = (valor?: boolean) => {
  try {
    if (valor === undefined) return sessionStorage.getItem(EM_JOGO) === '1'
    if (valor) sessionStorage.setItem(EM_JOGO, '1')
    else sessionStorage.removeItem(EM_JOGO)
  } catch { /* armazenamento bloqueado */ }
  return false
}

export function App() {
  const [dados, setDados] = useState(() => carregar(localStorage, IDS))
  const atual = useRef(dados)
  const [tela, setTela] = useState<Tela>(() => (dados.sessao?.rodada && emJogo() ? 'partida' : 'inicio'))
  const [menu, setMenu] = useState(false)
  const { needRefresh: [temVersaoNova], updateServiceWorker } = useRegisterSW()

  const mudar = useCallback((parte: Partial<Guardado>) => {
    const novo = { ...atual.current, ...parte }
    guardar(localStorage, atual.current, novo)
    atual.current = novo
    setDados(novo)
  }, [])

  const ir = useCallback((destino: Tela) => {
    emJogo(destino === 'partida')
    setMenu(false)
    setTela(destino)
  }, [])

  const controle: Controle = {
    dados, mudar, ir,
    agir: (acao) => {
      const antes = atual.current.sessao
      if (!antes) return
      const sessao = agir(antes, acao)
      if (sessao !== antes) mudar({ sessao, jogadores: sessao.jogadores })
    },
    sortear: () => {
      const { jogadores, opcoes, sessao, usadas } = atual.current
      const base: Sessao = sessao ?? { jogadores, opcoes, chegando: [], placar: {}, numero: 0, rodada: null }
      if (jogadores.length + base.chegando.length < MIN_JOGADORES) return ir('jogadores')
      const novo = novaRodada({ ...base, jogadores, opcoes }, BANCO, usadas, sortear)
      mudar({ ...novo, jogadores: novo.sessao.jogadores })
      ir('partida')
    },
    encerrar: () => { mudar({ sessao: null }); ir('inicio') },
  }

  useTelaAcesa(tela === 'partida')

  // Mantém uma entrada extra no histórico para o botão voltar do aparelho não fechar o jogo.
  useEffect(() => {
    if (tela === 'inicio') return
    const proteger = () => { if (history.state?.jogo !== true) history.pushState({ jogo: true }, '') }
    const voltar = () => {
      if (tela === 'partida') { setMenu((m) => !m); proteger() } else ir(ANTERIOR[tela])
    }
    proteger()
    addEventListener('popstate', voltar)
    return () => removeEventListener('popstate', voltar)
  }, [tela, ir])

  useEffect(() => { scrollTo(0, 0) }, [tela])

  switch (tela) {
    case 'ajuda': return <ComoJogar ir={ir} />
    case 'config': return <Configuracoes {...controle} />
    case 'jogadores': return <TelaJogadores {...controle} />
    case 'opcoes': return <Opcoes {...controle} />
    case 'partida': return <Partida {...controle} menu={menu} setMenu={setMenu} />
    default:
      return <Inicio {...controle} atualizar={temVersaoNova ? () => void updateServiceWorker(true) : null} />
  }
}
