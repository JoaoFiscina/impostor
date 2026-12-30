import { expect, type Page } from '@playwright/test'
import type { Sessao } from '../src/jogo/tipos'

export const botao = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' })
export const sessao = (p: Page) =>
  p.evaluate(() => JSON.parse(localStorage.getItem('impostor:v1:sessao')!)) as Promise<Sessao>
export const rodada = async (p: Page) => (await sessao(p)).rodada!
export const nomes = (n: number) => Array.from({ length: n }, (_, i) => `Pessoa ${i + 1}`)

export async function preparar(p: Page, lista: string[]) {
  await p.goto('./')
  await botao(p, 'Jogar').click()
  for (const nome of lista) {
    await p.getByPlaceholder('Nome do jogador').fill(nome)
    await p.keyboard.press('Enter')
  }
  await botao(p, `Continuar com ${lista.length}`).click()
}
export const comecar = (p: Page) => botao(p, 'Sortear e começar').click()

export async function verCartao(p: Page) {
  const cartao = p.locator('.cartao')
  await cartao.hover()
  await p.mouse.down()
  await expect(cartao).toHaveClass(/aberto/)
  const texto = await cartao.innerText()
  await p.mouse.up()
  await expect(cartao).not.toHaveClass(/aberto/)
  return texto
}
export async function entregar(p: Page, quantos: number) {
  const papeis: string[] = []
  for (let i = 0; i < quantos; i++) {
    await botao(p, 'Sou eu').click()
    papeis.push(await verCartao(p))
    await botao(p, 'Já vi, passar adiante').click()
  }
  return papeis
}
export async function falar(p: Page, vezes: number) {
  for (let i = 0; i < vezes; i++) await botao(p, 'Próximo').click()
}
export async function ateVotar(p: Page, n: number, voltas = 2) {
  await entregar(p, n)
  await falar(p, n * voltas)
  await botao(p, 'Ir para a conversa').click()
  await botao(p, 'Ir para a votação').click()
}
export async function apontar(p: Page, ids: string[]) {
  const r = await rodada(p)
  for (const id of ids) {
    await p.locator('.suspeitos').getByText(r.participantes.find((j) => j.id === id)!.nome, { exact: true }).click()
  }
}
export const menu = (p: Page) => botao(p, 'Menu da partida').click()
