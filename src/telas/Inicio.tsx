import { useState, useSyncExternalStore } from 'react'
import type { Controle, Tela } from '../App'
import { assinarInstalacao, ehIphone, instalado, instalar, podeInstalar } from '../instalar'
import { Chave, Janela, Mascote, Topo } from '../pecas'

export function Inicio({ dados, ir, encerrar, atualizar }: Controle & { atualizar: (() => void) | null }) {
  const [descartar, setDescartar] = useState(false)
  const [iphone, setIphone] = useState(false)
  const pronto = useSyncExternalStore(assinarInstalacao, podeInstalar)
  const interrompida = Boolean(dados.sessao?.rodada)
  return (
    <main className="tela inicio">
      <div className="capa">
        <Mascote />
        <h1>Impostor</h1>
        <p>Todo mundo sabe a palavra. Menos um.</p>
      </div>
      <div className="acoes">
        {atualizar && <button className="papel aviso" onClick={atualizar}>Versão nova pronta. Toque para atualizar.</button>}
        {interrompida ? (
          <>
            <button className="principal" onClick={() => ir('partida')}>Continuar partida</button>
            <button className="papel" onClick={() => setDescartar(true)}>Descartar</button>
          </>
        ) : <button className="principal" onClick={() => ir('jogadores')}>Jogar</button>}
        <div className="dupla">
          <button className="discreto" onClick={() => ir('ajuda')}>Como jogar</button>
          <button className="discreto" onClick={() => ir('config')}>Configurações</button>
        </div>
        {!instalado() && pronto && <button className="link" onClick={() => void instalar()}>Instalar no aparelho</button>}
        {!instalado() && !pronto && ehIphone() && <button className="link" onClick={() => setIphone(true)}>Instalar no iPhone</button>}
      </div>
      {descartar && (
        <Janela titulo="Descartar a partida?" aoFechar={() => setDescartar(false)}>
          <p>A rodada e o placar somem. Os nomes ficam salvos.</p>
          <button className="principal" onClick={() => { setDescartar(false); encerrar() }}>Descartar partida</button>
          <button className="papel" onClick={() => setDescartar(false)}>Manter</button>
        </Janela>
      )}
      {iphone && (
        <Janela titulo="Instalar no iPhone" aoFechar={() => setIphone(false)}>
          <p>No Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.</p>
          <button className="principal" onClick={() => setIphone(false)}>Entendi</button>
        </Janela>
      )}
    </main>
  )
}

export function ComoJogar({ ir }: { ir: (t: Tela) => void }) {
  return (
    <main className="tela">
      <Topo titulo="Como jogar" aoVoltar={() => ir('inicio')} />
      <ol className="passos">
        <li><strong>Passem o celular.</strong> Cada um vê seu papel em segredo. Todos recebem a mesma palavra, menos o impostor.</li>
        <li><strong>Digam uma dica por vez,</strong> em voz alta, na ordem da fila. Curta, sem entregar a palavra.</li>
        <li><strong>Conversem e apontem</strong> quem parece não saber do que está falando.</li>
        <li><strong>Pegaram o impostor?</strong> Ele ainda pode virar o jogo se adivinhar a palavra.</li>
      </ol>
      <section className="exemplo">
        <h2>Exemplo: a palavra é "Praia"</h2>
        <p><b>Bia:</b> "Volto sempre cansada."</p>
        <p><b>Léo:</b> "Tem gente que exagera na bagagem."</p>
        <p><b>Rui:</b> "Eu... gosto bastante." <em>Hmm.</em></p>
      </section>
      <div className="acoes"><button className="principal" onClick={() => ir('jogadores')}>Jogar</button></div>
    </main>
  )
}

export function Configuracoes({ dados, mudar, ir }: Controle) {
  const p = dados.preferencias
  const trocar = (parte: Partial<typeof p>) => mudar({ preferencias: { ...p, ...parte } })
  return (
    <main className="tela">
      <Topo titulo="Configurações" aoVoltar={() => ir('inicio')} />
      <div className="folha">
        <Chave nome="Sons" ajuda="Aviso de fim do tempo e contagem da votação." valor={p.som} aoMudar={(som) => trocar({ som })} />
        <Chave nome="Vibração" ajuda="Nem todo aparelho permite." valor={p.vibracao} aoMudar={(vibracao) => trocar({ vibracao })} />
        <Chave nome="Tocar em vez de segurar" ajuda="Um toque mostra o papel e outro esconde." valor={p.tocarParaVer} aoMudar={(tocarParaVer) => trocar({ tocarParaVer })} />
      </div>
      <p className="nota">Tudo fica só neste aparelho. O jogo não envia nada pela internet.</p>
    </main>
  )
}
