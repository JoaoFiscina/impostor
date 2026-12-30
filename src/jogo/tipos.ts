export interface Jogador { id: string; nome: string }

export interface Palavra { palavra: string; pista: string }
export interface Categoria { id: string; nome: string; palavras: Palavra[] }

export interface Opcoes {
  impostores: number
  comDica: boolean
  verCategoria: boolean
  seConhecem: boolean
  voltas: 1 | 2 | 3
  ordem: 'mesa' | 'sorteada'
  minutos: 0 | 1 | 2 | 3 | 5
  comPlacar: boolean
  categorias: string[]
}

export type Fase =
  | 'entrega' | 'dicas' | 'discussao' | 'votacao'
  | 'revelacao' | 'ultimaChance' | 'resultado' | 'anulada'

export type Desfecho = 'grupo' | 'escaparam' | 'virada'

interface PontoDaFila { fila: string[]; indice: number; volta: number }

export interface Rodada {
  fase: Fase
  palavra: string
  pista: string
  categoria: string
  participantes: Jogador[]
  impostores: string[]
  entrega: { indice: number; etapa: 'passe' | 'cartao' }
  /** Ordem de fala da rodada; cada volta recomeça por ela. */
  ordem: string[]
  /** Ordem da volta atual, que muda quando alguém é pulado. */
  fila: string[]
  /** Igual a fila.length quando todas as voltas acabaram. */
  indice: number
  volta: number
  voltas: number
  historico: PontoDaFila[]
  /** `desde` é nulo quando o relógio está pausado. */
  relogio: { restante: number; desde: number | null } | null
  /** Só quem está no desempate; nulo quando todos podem ser votados. */
  candidatos: string[] | null
  votos: string[]
  desfecho: Desfecho | null
}

export interface Sessao {
  jogadores: Jogador[]
  chegando: Jogador[]
  opcoes: Opcoes
  placar: Record<string, number>
  numero: number
  rodada: Rodada | null
}

export type Usadas = Record<string, string[]>

export type Acao =
  | { tipo: 'mostrarCartao' }
  | { tipo: 'passarAdiante' }
  | { tipo: 'proximo' }
  | { tipo: 'voltar' }
  | { tipo: 'pular' }
  | { tipo: 'maisUmaVolta' }
  | { tipo: 'discutir'; agora: number }
  | { tipo: 'pausar'; agora: number }
  | { tipo: 'retomar'; agora: number }
  | { tipo: 'maisTempo'; agora: number }
  | { tipo: 'votar' }
  | { tipo: 'desempatar'; candidatos: string[] }
  | { tipo: 'empatouDeNovo' }
  | { tipo: 'confirmarVotos'; votos: string[] }
  | { tipo: 'revelar' }
  | { tipo: 'ultimaChance'; acertou: boolean }
  | { tipo: 'recomecarDicas' }
  | { tipo: 'saiu'; id: string }
  | { tipo: 'chegou'; jogador: Jogador }
