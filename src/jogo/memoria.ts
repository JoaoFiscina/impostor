import { limiteDeImpostores, MAX_JOGADORES } from './partida'
import type { Jogador, Opcoes, Rodada, Sessao, Usadas } from './tipos'

export interface Preferencias { som: boolean; vibracao: boolean; tocarParaVer: boolean }

export interface Guardado {
  jogadores: Jogador[]
  opcoes: Opcoes
  preferencias: Preferencias
  usadas: Usadas
  sessao: Sessao | null
}

const PREFIXO = 'impostor:v1:'
const FASES = ['entrega', 'dicas', 'discussao', 'votacao', 'revelacao', 'ultimaChance', 'resultado', 'anulada']

export const PREFERENCIAS_PADRAO: Preferencias = { som: true, vibracao: true, tocarParaVer: false }

export const opcoesPadrao = (categorias: string[]): Opcoes => ({
  impostores: 1, comDica: true, verCategoria: false, seConhecem: false,
  voltas: 2, ordem: 'mesa', minutos: 2, comPlacar: true, categorias,
})

type Solto = Record<string, unknown>
const objeto = (v: unknown): v is Solto => typeof v === 'object' && v !== null && !Array.isArray(v)
const textos = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')
const inteiro = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const jogadores = (v: unknown): v is Jogador[] =>
  Array.isArray(v) && v.length <= MAX_JOGADORES
  && v.every((j) => objeto(j) && typeof j.id === 'string' && typeof j.nome === 'string')

function opcoesValidas(v: unknown): v is Opcoes {
  return objeto(v)
    && [1, 2, 3].includes(v.impostores as number)
    && ['comDica', 'verCategoria', 'seConhecem', 'comPlacar'].every((c) => typeof v[c] === 'boolean')
    && [1, 2, 3].includes(v.voltas as number)
    && ['mesa', 'sorteada'].includes(v.ordem as string)
    && [0, 1, 2, 3, 5].includes(v.minutos as number)
    && textos(v.categorias)
}

function rodadaValida(v: unknown): v is Rodada {
  if (!objeto(v) || !FASES.includes(v.fase as string) || !jogadores(v.participantes)) return false
  const ids = v.participantes.map((j) => j.id)
  const conhecidos = (lista: unknown) => textos(lista) && lista.every((id) => ids.includes(id))
  const anulada = v.fase === 'anulada'
  const relogio = v.relogio
  return ['palavra', 'pista', 'categoria'].every((c) => typeof v[c] === 'string')
    && (anulada || (conhecidos(v.impostores) && (v.impostores as string[]).length > 0))
    && (anulada || (conhecidos(v.ordem) && conhecidos(v.fila) && (v.ordem as string[]).length === ids.length))
    && textos(v.votos) && (v.candidatos === null || conhecidos(v.candidatos))
    && inteiro(v.indice) && inteiro(v.volta) && inteiro(v.voltas)
    && Array.isArray(v.historico)
    && v.historico.every((h) => objeto(h) && textos(h.fila) && inteiro(h.indice) && inteiro(h.volta))
    && objeto(v.entrega) && inteiro(v.entrega.indice)
    && (v.fase !== 'entrega' || v.entrega.indice < ids.length)
    && (relogio === null || (objeto(relogio) && typeof relogio.restante === 'number'
      && (relogio.desde === null || typeof relogio.desde === 'number')))
}

function sessaoValida(v: unknown): v is Sessao {
  return objeto(v) && jogadores(v.jogadores) && jogadores(v.chegando) && opcoesValidas(v.opcoes)
    && objeto(v.placar) && Object.values(v.placar).every((n) => typeof n === 'number')
    && inteiro(v.numero) && (v.rodada === null || rodadaValida(v.rodada))
}

function ler<T>(armazem: Storage, nome: string, valida: (v: unknown) => v is T): T | null {
  try {
    const bruto = armazem.getItem(PREFIXO + nome)
    if (bruto === null) return null
    const valor: unknown = JSON.parse(bruto)
    if (valida(valor)) return valor
    armazem.removeItem(PREFIXO + nome)
  } catch { /* armazenamento bloqueado ou texto corrompido: segue com o padrão */ }
  return null
}

export function carregar(armazem: Storage, categorias: string[]): Guardado {
  const salvos = ler(armazem, 'jogadores', jogadores) ?? []
  const opcoes = ler(armazem, 'opcoes', opcoesValidas) ?? opcoesPadrao(categorias)
  const conhecidas = opcoes.categorias.filter((c) => categorias.includes(c))
  const sessao = ler(armazem, 'sessao', sessaoValida)
  // Ninguém volta para um cartão aberto.
  if (sessao?.rodada) sessao.rodada.entrega.etapa = 'passe'
  return {
    jogadores: salvos,
    opcoes: {
      ...opcoes,
      categorias: conhecidas.length ? conhecidas : categorias,
      impostores: Math.min(opcoes.impostores, limiteDeImpostores(salvos.length)),
    },
    preferencias: {
      ...PREFERENCIAS_PADRAO,
      ...ler(armazem, 'preferencias', (v): v is Preferencias =>
        objeto(v) && Object.values(v).every((x) => typeof x === 'boolean')),
    },
    usadas: ler(armazem, 'usadas', (v): v is Usadas => objeto(v) && Object.values(v).every(textos)) ?? {},
    sessao,
  }
}

export function guardar(armazem: Storage, antes: Guardado | null, agora: Guardado) {
  for (const nome of Object.keys(agora) as (keyof Guardado)[]) {
    if (antes && antes[nome] === agora[nome]) continue
    try {
      if (agora[nome] === null) armazem.removeItem(PREFIXO + nome)
      else armazem.setItem(PREFIXO + nome, JSON.stringify(agora[nome]))
    } catch { /* sem espaço ou bloqueado: a partida continua só na memória */ }
  }
}
