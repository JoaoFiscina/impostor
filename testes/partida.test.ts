import { describe, expect, it } from 'vitest'
import { agir, erroNoNome, escolherPalavra, filaTerminou, limiteDeImpostores, novaRodada, tempoRestante } from '../src/jogo/partida'
import { carregar, guardar, opcoesPadrao } from '../src/jogo/memoria'
import { embaralhar, sortear } from '../src/jogo/sorteio'
import type { Acao, Categoria, Opcoes, Rodada, Sessao } from '../src/jogo/tipos'

const banco: Categoria[] = ['a', 'b'].map((id) => ({
  id, nome: id.toUpperCase(), palavras: [1, 2, 3].map((n) => ({ palavra: `${id}${n}`, pista: `pista ${id}${n}` })),
}))

function comecar(n: number, opcoes: Partial<Opcoes> = {}) {
  const jogadores = Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nome: `Jogador ${i}` }))
  const base: Sessao = {
    jogadores, chegando: [], placar: {}, numero: 0, rodada: null, opcoes: { ...opcoesPadrao(['a', 'b']), ...opcoes },
  }
  return novaRodada(base, banco, {}, sortear).sessao
}
const fazer = (s: Sessao, ...acoes: Acao[]) => acoes.reduce(agir, s)
const rodada = (s: Sessao): Rodada => s.rodada!
const comuns = (s: Sessao) => s.jogadores.map((j) => j.id).filter((id) => !rodada(s).impostores.includes(id))
function entregar(s: Sessao) {
  while (rodada(s).fase === 'entrega') s = fazer(s, { tipo: 'mostrarCartao' }, { tipo: 'passarAdiante' })
  return s
}
function falarTudo(s: Sessao) {
  while (!filaTerminou(rodada(s))) s = fazer(s, { tipo: 'proximo' })
  return s
}
const ateVotar = (s: Sessao) => fazer(falarTudo(entregar(s)), { tipo: 'discutir', agora: 0 }, { tipo: 'votar' })

describe('sorteio', () => {
  it('distribui os impostores por igual', () => {
    const vezes: Record<string, number> = {}
    for (let i = 0; i < 6000; i++) for (const id of rodada(comecar(6, { impostores: 2 })).impostores) vezes[id] = (vezes[id] ?? 0) + 1
    expect(Object.keys(vezes)).toHaveLength(6)
    for (const n of Object.values(vezes)) expect(Math.abs(n - 2000)).toBeLessThan(220)
  })
  it('deixa o impostor começar tanto quanto os outros', () => {
    let primeiro = 0
    for (let i = 0; i < 6000; i++) { const r = rodada(comecar(4)); if (r.impostores.includes(r.fila[0])) primeiro++ }
    expect(Math.abs(primeiro - 1500)).toBeLessThan(200)
  })
  it('embaralha sem perder ninguém', () => {
    expect(embaralhar([1, 2, 3, 4], sortear).sort()).toEqual([1, 2, 3, 4])
  })
  it('só repete palavra quando a categoria acaba', () => {
    let usadas = {}
    const saiu: string[] = []
    for (let i = 0; i < 6; i++) { const e = escolherPalavra(banco, ['a'], usadas, sortear); usadas = e.usadas; saiu.push(e.palavra.palavra) }
    expect(new Set(saiu.slice(0, 3)).size).toBe(3)
    expect(new Set(saiu.slice(3)).size).toBe(3)
  })
})

describe('limites', () => {
  it.each([[3, 1], [5, 1], [6, 2], [9, 2], [10, 3], [20, 3]])('%i jogadores: até %i impostores', (n, max) => {
    expect(limiteDeImpostores(n)).toBe(max)
    expect(rodada(comecar(n, { impostores: 3 })).impostores).toHaveLength(max)
  })
  it('recusa começar com menos de três', () => expect(() => comecar(2)).toThrow())
  it('recusa nome vazio ou repetido', () => {
    const ana = [{ id: '1', nome: 'Ana' }]
    expect(erroNoNome('  ', ana)).toBeTruthy()
    expect(erroNoNome(' ANA ', ana)).toBeTruthy()
    expect(erroNoNome('Anna', ana)).toBeNull()
  })
})

describe('entrega', () => {
  it('só passa adiante depois do cartão', () => {
    const s = comecar(3)
    expect(fazer(s, { tipo: 'passarAdiante' })).toBe(s)
    expect(rodada(entregar(s)).fase).toBe('dicas')
  })
})

describe('fila', () => {
  it('na ordem da mesa, segue a mesa a partir de alguém', () => {
    const { fila } = rodada(comecar(5))
    const inicio = Number(fila[0].slice(1))
    expect(fila).toEqual([0, 1, 2, 3, 4].map((i) => `j${(inicio + i) % 5}`))
  })
  it('avança, volta e muda de volta', () => {
    let s = entregar(comecar(3))
    s = fazer(s, { tipo: 'proximo' }, { tipo: 'proximo' }, { tipo: 'proximo' })
    expect(rodada(s)).toMatchObject({ volta: 2, indice: 0 })
    s = fazer(s, { tipo: 'voltar' })
    expect(rodada(s)).toMatchObject({ volta: 1, indice: 2 })
  })
  it('pular manda para o fim só naquela volta', () => {
    let s = entregar(comecar(3))
    const [a, b, c] = rodada(s).fila
    s = fazer(s, { tipo: 'pular' })
    expect(rodada(s).fila).toEqual([b, c, a])
    expect(rodada(fazer(s, { tipo: 'voltar' })).fila).toEqual([a, b, c])
    s = fazer(s, { tipo: 'proximo' }, { tipo: 'proximo' })
    expect(fazer(s, { tipo: 'pular' })).toBe(s)
    expect(rodada(fazer(s, { tipo: 'proximo' })).fila).toEqual([a, b, c])
  })
  it('aceita mais uma volta e só então discute', () => {
    let s = entregar(comecar(3, { voltas: 1 }))
    expect(fazer(s, { tipo: 'discutir', agora: 0 })).toBe(s)
    s = fazer(falarTudo(s), { tipo: 'maisUmaVolta' })
    expect(rodada(s)).toMatchObject({ volta: 2, voltas: 2, indice: 0 })
    expect(rodada(fazer(falarTudo(s), { tipo: 'discutir', agora: 0 })).fase).toBe('discussao')
  })
})

describe('relógio', () => {
  it('pausa, retoma e ganha tempo', () => {
    let s = fazer(falarTudo(entregar(comecar(3))), { tipo: 'discutir', agora: 1000 })
    expect(tempoRestante(rodada(s), 11_000)).toBe(110_000)
    s = fazer(s, { tipo: 'pausar', agora: 11_000 })
    expect(tempoRestante(rodada(s), 99_000)).toBe(110_000)
    s = fazer(s, { tipo: 'maisTempo', agora: 99_000 }, { tipo: 'retomar', agora: 100_000 })
    expect(tempoRestante(rodada(s), 101_000)).toBe(139_000)
    expect(tempoRestante(rodada(s), 999_000)).toBe(0)
  })
})

describe('votação e placar', () => {
  it('grupo vence', () => {
    let s = ateVotar(comecar(4))
    s = fazer(s, { tipo: 'confirmarVotos', votos: rodada(s).impostores }, { tipo: 'revelar' })
    expect(rodada(s).fase).toBe('ultimaChance')
    s = fazer(s, { tipo: 'ultimaChance', acertou: false })
    expect(rodada(s).desfecho).toBe('grupo')
    for (const id of comuns(s)) expect(s.placar[id]).toBe(1)
    expect(s.placar[rodada(s).impostores[0]]).toBe(0)
  })
  it('impostor escapa', () => {
    let s = ateVotar(comecar(4))
    s = fazer(s, { tipo: 'confirmarVotos', votos: [comuns(s)[0]] }, { tipo: 'revelar' })
    expect(rodada(s)).toMatchObject({ fase: 'resultado', desfecho: 'escaparam' })
    expect(s.placar[rodada(s).impostores[0]]).toBe(2)
  })
  it('impostor pego acerta a palavra', () => {
    let s = ateVotar(comecar(4))
    s = fazer(s, { tipo: 'confirmarVotos', votos: rodada(s).impostores }, { tipo: 'revelar' }, { tipo: 'ultimaChance', acertou: true })
    expect(s.placar[rodada(s).impostores[0]]).toBe(1)
    for (const id of comuns(s)) expect(s.placar[id]).toBe(0)
  })
  it('com dois impostores, pegar um só não basta', () => {
    let s = ateVotar(comecar(7, { impostores: 2 }))
    expect(fazer(s, { tipo: 'confirmarVotos', votos: [comuns(s)[0]] })).toBe(s)
    s = fazer(s, { tipo: 'confirmarVotos', votos: [rodada(s).impostores[0], comuns(s)[0]] }, { tipo: 'revelar' })
    expect(rodada(s).desfecho).toBe('escaparam')
  })
  it('desempata uma vez e depois os impostores escapam', () => {
    let s = ateVotar(comecar(4))
    expect(fazer(s, { tipo: 'empatouDeNovo' })).toBe(s)
    expect(fazer(s, { tipo: 'desempatar', candidatos: ['j0'] })).toBe(s)
    s = fazer(s, { tipo: 'desempatar', candidatos: ['j0', 'j1'] })
    expect(fazer(s, { tipo: 'confirmarVotos', votos: ['j2'] })).toBe(s)
    s = fazer(s, { tipo: 'empatouDeNovo' }, { tipo: 'revelar' })
    expect(rodada(s).desfecho).toBe('escaparam')
  })
  it('sem placar, não acumula pontos', () => {
    let s = ateVotar(comecar(4, { comPlacar: false }))
    s = fazer(s, { tipo: 'confirmarVotos', votos: [comuns(s)[0]] }, { tipo: 'revelar' })
    expect(s.placar).toEqual({})
  })
})

describe('quando algo dá errado', () => {
  const fases: [string, (s: Sessao) => Sessao][] = [
    ['entrega', (s) => s],
    ['dicas', entregar],
    ['discussao', (s) => fazer(falarTudo(entregar(s)), { tipo: 'discutir', agora: 0 })],
    ['votacao', ateVotar],
  ]
  it.each(fases)('sai um jogador comum durante %s: segue', (fase, levar) => {
    let s = levar(comecar(5))
    const quem = comuns(s)[0]
    s = fazer(s, { tipo: 'saiu', id: quem })
    expect(rodada(s).fase).toBe(fase)
    expect(rodada(s).participantes).toHaveLength(4)
    expect(rodada(s).fila).not.toContain(quem)
    s = fase === 'entrega' ? ateVotar(s) : s
    if (fase === 'dicas') expect(rodada(ateVotar(s)).fase).toBe('votacao')
  })
  it.each(fases)('sai o impostor durante %s: anula sem pontuar', (_, levar) => {
    let s = levar(comecar(5))
    s = fazer(s, { tipo: 'saiu', id: rodada(s).impostores[0] })
    expect(rodada(s).fase).toBe('anulada')
    expect(s.placar).toEqual({})
  })
  it('anula se sobrarem menos de três', () => {
    const s = entregar(comecar(3))
    expect(rodada(fazer(s, { tipo: 'saiu', id: comuns(s)[0] })).fase).toBe('anulada')
  })
  it('mantém a vez certa quando sai quem já falou, quem fala ou o último', () => {
    for (const posicao of [0, 1, 4]) for (let t = 0; t < 40; t++) {
      let s = fazer(entregar(comecar(5)), { tipo: 'proximo' })
      const { fila, impostores } = rodada(s)
      if (impostores.includes(fila[posicao])) continue
      s = fazer(s, { tipo: 'saiu', id: fila[posicao] })
      expect(rodada(s).fila[rodada(s).indice]).toBe(fila[posicao === 1 ? 2 : 1])
    }
  })
  it('se sai o último a ver o papel, começam as dicas', () => {
    let s = comecar(5)
    while (rodada(s).impostores.includes('j4')) s = comecar(5)
    for (let i = 0; i < 4; i++) s = fazer(s, { tipo: 'mostrarCartao' }, { tipo: 'passarAdiante' })
    expect(rodada(fazer(s, { tipo: 'saiu', id: 'j4' })).fase).toBe('dicas')
  })
  it('recomeça as dicas com os mesmos papéis', () => {
    const antes = ateVotar(comecar(4))
    const s = fazer(antes, { tipo: 'recomecarDicas' })
    expect(rodada(s)).toMatchObject({ fase: 'dicas', indice: 0, volta: 1, impostores: rodada(antes).impostores, palavra: rodada(antes).palavra })
  })
  it('sortear de novo troca a palavra, mantém o placar e inclui quem chegou', () => {
    let s: Sessao = { ...comecar(3), placar: { j0: 2 } }
    s = fazer(s, { tipo: 'chegou', jogador: { id: 'n', nome: 'Nova' } })
    expect(rodada(s).participantes).toHaveLength(3)
    expect(fazer(s, { tipo: 'chegou', jogador: { id: 'x', nome: 'nova' } })).toBe(s)
    const nova = novaRodada(s, banco, { a: ['a1', 'a2'], b: ['b1', 'b2'] }, sortear).sessao
    expect(['a3', 'b3']).toContain(rodada(nova).palavra)
    expect(rodada(nova).participantes).toHaveLength(4)
    expect(nova.placar).toEqual({ j0: 2 })
  })
})

describe('memória', () => {
  const armazem = (inicial: Record<string, string> = {}): Storage => {
    const m = new Map(Object.entries(inicial))
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 }
  }
  it('guarda, recupera e nunca reabre um cartão', () => {
    const a = armazem()
    const s = fazer(comecar(4), { tipo: 'mostrarCartao' })
    guardar(a, null, { ...carregar(a, ['a', 'b']), jogadores: s.jogadores, sessao: s })
    const lido = carregar(a, ['a', 'b']).sessao!
    expect(lido.rodada!.palavra).toBe(rodada(s).palavra)
    expect(lido.rodada!.entrega.etapa).toBe('passe')
  })
  it.each(['{', 'null', '[]', '{"rodada":{}}', '{"jogadores":[1]}'])('descarta sessão inválida: %s', (texto) => {
    expect(carregar(armazem({ 'impostor:v1:sessao': texto }), ['a']).sessao).toBeNull()
  })
  it('recupera uma rodada anulada pela saída do impostor', () => {
    const a = armazem()
    let s = comecar(5)
    s = fazer(s, { tipo: 'saiu', id: rodada(s).impostores[0] })
    guardar(a, null, { ...carregar(a, ['a']), sessao: s })
    expect(carregar(a, ['a']).sessao?.rodada?.fase).toBe('anulada')
  })
})
