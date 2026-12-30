import { expect, it } from 'vitest'
import { BANCO } from '../src/palavras'

const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const partes = (t: string) => simples(t).split(/[^a-z0-9]+/).filter((p) => p.length >= 4)
const todas = BANCO.flatMap((c) => c.palavras.map((p) => ({ ...p, categoria: c.nome })))

it('tem 16 categorias com 40 palavras ou mais', () => {
  expect(BANCO).toHaveLength(16)
  for (const c of BANCO) expect(c.palavras.length, c.nome).toBeGreaterThanOrEqual(40)
})
it('não repete palavra em lugar nenhum', () => {
  const vistas = new Map<string, string>()
  const repetidas = todas.filter((p) => { const k = simples(p.palavra); const r = vistas.has(k); vistas.set(k, p.categoria); return r })
  expect(repetidas).toEqual([])
})
it('tem palavras e pistas curtas', () => {
  const longas = todas.filter((p) => p.palavra.split(' ').length > 4 || p.palavra.length > 26 || !p.pista.trim() || p.pista.split(' ').length > 4 || p.pista.length > 26)
  expect(longas.map((p) => `${p.palavra}: ${p.pista}`)).toEqual([])
})
it('nenhuma pista tem a raiz da palavra', () => {
  const entregam = todas.filter((p) => partes(p.pista).some((a) => partes(p.palavra).some((b) => a.slice(0, 4) === b.slice(0, 4))))
  expect(entregam.map((p) => `${p.palavra}: ${p.pista}`)).toEqual([])
})
it('nenhuma pista é outra palavra da mesma categoria', () => {
  const trocadas = BANCO.flatMap((c) => c.palavras.filter((p) => c.palavras.some((o) => simples(o.palavra) === simples(p.pista))).map((p) => p.palavra))
  expect(trocadas).toEqual([])
})
