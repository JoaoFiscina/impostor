/** Devolve um inteiro uniforme em [0, max). */
export type Sorteador = (max: number) => number

export const sortear: Sorteador = (max) => {
  const limite = Math.floor(0x1_0000_0000 / max) * max
  const buffer = new Uint32Array(1)
  do crypto.getRandomValues(buffer)
  while (buffer[0] >= limite) // rejeita a sobra para não favorecer os primeiros números
  return buffer[0] % max
}

export function embaralhar<T>(itens: readonly T[], rng: Sorteador): T[] {
  const copia = [...itens]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = rng(i + 1)
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}
