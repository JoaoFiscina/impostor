import { embaralhar, type Sorteador } from './sorteio'
import type { Acao, Categoria, Desfecho, Jogador, Opcoes, Rodada, Sessao, Usadas } from './tipos'

export const MIN_JOGADORES = 3
export const MAX_JOGADORES = 20
export const TAMANHO_NOME = 18

export const limiteDeImpostores = (jogadores: number) =>
  jogadores >= 10 ? 3 : jogadores >= 6 ? 2 : 1

export const limparNome = (nome: string) => nome.trim().replace(/\s+/g, ' ').slice(0, TAMANHO_NOME)

const chave = (nome: string) => limparNome(nome).toLocaleLowerCase('pt-BR')

export function erroNoNome(nome: string, outros: Jogador[]): string | null {
  if (!limparNome(nome)) return 'Escreva um nome.'
  if (outros.some((j) => chave(j.nome) === chave(nome))) return 'Já tem alguém com esse nome.'
  return null
}

export function escolherPalavra(banco: Categoria[], ids: string[], usadas: Usadas, rng: Sorteador) {
  const escolhidas = banco.filter((c) => ids.includes(c.id))
  const possiveis = escolhidas.length ? escolhidas : banco
  const categoria = possiveis[rng(possiveis.length)]
  const jaForam = new Set(usadas[categoria.id] ?? [])
  let livres = categoria.palavras.filter((p) => !jaForam.has(p.palavra))
  const esgotou = livres.length === 0
  if (esgotou) livres = categoria.palavras
  const palavra = livres[rng(livres.length)]
  const anteriores = esgotou ? [] : (usadas[categoria.id] ?? [])
  return { categoria, palavra, usadas: { ...usadas, [categoria.id]: [...anteriores, palavra.palavra] } }
}

/** Serve para a primeira rodada, para as seguintes e para sortear de novo após anular. */
export function novaRodada(
  sessao: Sessao, banco: Categoria[], usadas: Usadas, rng: Sorteador,
): { sessao: Sessao; usadas: Usadas } {
  const jogadores = [...sessao.jogadores, ...sessao.chegando].slice(0, MAX_JOGADORES)
  if (jogadores.length < MIN_JOGADORES) throw new Error('Faltam jogadores')
  const opcoes: Opcoes = {
    ...sessao.opcoes,
    impostores: Math.min(sessao.opcoes.impostores, limiteDeImpostores(jogadores.length)),
  }
  const sorteio = escolherPalavra(banco, opcoes.categorias, usadas, rng)
  const ids = jogadores.map((j) => j.id)
  const impostores = embaralhar(ids, rng).slice(0, opcoes.impostores)
  const inicio = rng(ids.length)
  const ordem = opcoes.ordem === 'sorteada'
    ? embaralhar(ids, rng)
    : [...ids.slice(inicio), ...ids.slice(0, inicio)]
  const rodada: Rodada = {
    fase: 'entrega',
    ...sorteio.palavra,
    categoria: sorteio.categoria.nome,
    participantes: jogadores,
    impostores,
    entrega: { indice: 0, etapa: 'passe' },
    ordem,
    fila: ordem,
    indice: 0,
    volta: 1,
    voltas: opcoes.voltas,
    historico: [],
    relogio: null,
    candidatos: null,
    votos: [],
    desfecho: null,
  }
  return {
    usadas: sorteio.usadas,
    sessao: { ...sessao, jogadores, chegando: [], opcoes, numero: sessao.numero + 1, rodada },
  }
}

export const filaTerminou = (r: Rodada) => r.indice >= r.fila.length

export function tempoRestante(r: Rodada, agora: number): number {
  if (!r.relogio) return 0
  const passou = r.relogio.desde === null ? 0 : agora - r.relogio.desde
  return Math.max(0, r.relogio.restante - passou)
}

export function pontosDaRodada(r: Rodada, desfecho: Desfecho): Record<string, number> {
  return Object.fromEntries(r.participantes.map(({ id }) => {
    const impostor = r.impostores.includes(id)
    if (desfecho === 'grupo') return [id, impostor ? 0 : 1]
    return [id, impostor ? (desfecho === 'escaparam' ? 2 : 1) : 0]
  }))
}

function encerrar(s: Sessao, r: Rodada, desfecho: Desfecho): Sessao {
  const placar = { ...s.placar }
  if (s.opcoes.comPlacar) {
    for (const [id, pontos] of Object.entries(pontosDaRodada(r, desfecho))) {
      placar[id] = (placar[id] ?? 0) + pontos
    }
  }
  return { ...s, placar, rodada: { ...r, fase: 'resultado', desfecho } }
}

/** Passa para a volta seguinte se a atual acabou e ainda há voltas. */
function virarVolta(r: Rodada): Rodada {
  if (r.indice < r.fila.length || r.volta >= r.voltas) return r
  return { ...r, volta: r.volta + 1, fila: r.ordem, indice: 0 }
}

const lembrar = (r: Rodada) =>
  [...r.historico, { fila: r.fila, indice: r.indice, volta: r.volta }]

function removerDaRodada(r: Rodada, id: string): Rodada {
  const sem = (ids: string[]) => ids.filter((i) => i !== id)
  const participantes = r.participantes.filter((j) => j.id !== id)
  const comuns = participantes.length - r.impostores.length
  if (r.impostores.includes(id) || participantes.length < MIN_JOGADORES || comuns <= r.impostores.length) {
    return { ...r, participantes, fase: 'anulada' }
  }
  const naEntrega = r.participantes.findIndex((j) => j.id === id)
  const indiceEntrega = r.entrega.indice - (naEntrega < r.entrega.indice ? 1 : 0)
  const naFila = r.fila.indexOf(id)
  const candidatos = r.candidatos && sem(r.candidatos)
  const nova: Rodada = {
    ...r,
    participantes,
    entrega: { indice: indiceEntrega, etapa: 'passe' },
    ordem: sem(r.ordem),
    fila: sem(r.fila),
    indice: r.indice - (naFila < r.indice ? 1 : 0),
    historico: [],
    candidatos: candidatos && candidatos.length > r.impostores.length ? candidatos : null,
    votos: [],
  }
  if (r.fase === 'entrega' && indiceEntrega >= participantes.length) return { ...nova, fase: 'dicas' }
  // O resultado dependia dos votos, então a votação recomeça sem quem saiu.
  if (r.fase === 'revelacao' && r.votos.includes(id)) return { ...nova, fase: 'votacao', candidatos: null }
  if (r.fase === 'revelacao' || r.fase === 'ultimaChance') nova.votos = r.votos
  return r.fase === 'dicas' ? virarVolta(nova) : nova
}

/** Uma ação que não vale na fase atual devolve a mesma sessão. */
export function agir(s: Sessao, a: Acao): Sessao {
  if (a.tipo === 'chegou') {
    const todos = [...s.jogadores, ...s.chegando]
    if (todos.length >= MAX_JOGADORES || erroNoNome(a.jogador.nome, todos)) return s
    return { ...s, chegando: [...s.chegando, { ...a.jogador, nome: limparNome(a.jogador.nome) }] }
  }
  const r = s.rodada
  if (!r) return s
  const com = (mudancas: Partial<Rodada>): Sessao => ({ ...s, rodada: { ...r, ...mudancas } })

  if (a.tipo === 'saiu') {
    if (!s.jogadores.some((j) => j.id === a.id)) return s
    const jogadores = s.jogadores.filter((j) => j.id !== a.id)
    const acabou = r.fase === 'resultado' || r.fase === 'anulada'
    return { ...s, jogadores, rodada: acabou ? r : removerDaRodada(r, a.id) }
  }
  if (a.tipo === 'recomecarDicas') {
    if (!['dicas', 'discussao', 'votacao'].includes(r.fase)) return s
    return com({
      fase: 'dicas', fila: r.ordem, indice: 0, volta: 1, voltas: s.opcoes.voltas,
      historico: [], relogio: null, candidatos: null, votos: [],
    })
  }

  switch (r.fase) {
    case 'entrega': {
      if (a.tipo === 'mostrarCartao') return com({ entrega: { ...r.entrega, etapa: 'cartao' } })
      if (a.tipo !== 'passarAdiante' || r.entrega.etapa !== 'cartao') return s
      const indice = r.entrega.indice + 1
      return com({ entrega: { indice, etapa: 'passe' }, fase: indice >= r.participantes.length ? 'dicas' : 'entrega' })
    }
    case 'dicas': {
      const terminou = filaTerminou(r)
      if (a.tipo === 'proximo' && !terminou) {
        return { ...s, rodada: virarVolta({ ...r, historico: lembrar(r), indice: r.indice + 1 }) }
      }
      if (a.tipo === 'pular' && r.indice < r.fila.length - 1) {
        const atual = r.fila[r.indice]
        return com({ historico: lembrar(r), fila: [...r.fila.filter((id) => id !== atual), atual] })
      }
      if (a.tipo === 'voltar' && r.historico.length) {
        return com({ ...r.historico[r.historico.length - 1], historico: r.historico.slice(0, -1) })
      }
      if (a.tipo === 'maisUmaVolta' && terminou) {
        return { ...s, rodada: virarVolta({ ...r, historico: lembrar(r), voltas: r.voltas + 1 }) }
      }
      if (a.tipo === 'discutir' && terminou) {
        const { minutos } = s.opcoes
        return com({ fase: 'discussao', relogio: minutos ? { restante: minutos * 60_000, desde: a.agora } : null })
      }
      return s
    }
    case 'discussao': {
      if (a.tipo === 'votar') return com({ fase: 'votacao', relogio: null, candidatos: null, votos: [] })
      if (!r.relogio) return s
      const restante = 'agora' in a ? tempoRestante(r, a.agora) : 0
      if (a.tipo === 'pausar') return com({ relogio: { restante, desde: null } })
      if (a.tipo === 'retomar' && r.relogio.desde === null) return com({ relogio: { restante, desde: a.agora } })
      if (a.tipo === 'maisTempo') {
        const pausado = r.relogio.desde === null
        return com({ relogio: { restante: restante + 30_000, desde: pausado ? null : a.agora } })
      }
      return s
    }
    case 'votacao': {
      const elegiveis = r.candidatos ?? r.participantes.map((j) => j.id)
      if (a.tipo === 'desempatar' && !r.candidatos) {
        const candidatos = elegiveis.filter((id) => a.candidatos.includes(id))
        return candidatos.length > r.impostores.length ? com({ candidatos }) : s
      }
      if (a.tipo === 'empatouDeNovo' && r.candidatos) return com({ fase: 'revelacao', votos: [] })
      if (a.tipo === 'confirmarVotos') {
        const votos = elegiveis.filter((id) => a.votos.includes(id))
        return votos.length === r.impostores.length ? com({ fase: 'revelacao', votos }) : s
      }
      return s
    }
    case 'revelacao': {
      if (a.tipo !== 'revelar') return s
      const pegaram = r.impostores.every((id) => r.votos.includes(id))
      return pegaram ? com({ fase: 'ultimaChance' }) : encerrar(s, r, 'escaparam')
    }
    case 'ultimaChance':
      return a.tipo === 'ultimaChance' ? encerrar(s, r, a.acertou ? 'virada' : 'grupo') : s
    default:
      return s
  }
}
