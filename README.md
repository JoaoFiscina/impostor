# Impostor

O jogo do impostor para jogar com os amigos usando **um celular só**. Todo mundo recebe a mesma palavra, menos um.

**Jogar:** https://joaofiscina.github.io/impostor/

## Instalar

- **Android:** abra o link no Chrome e toque em **Instalar no aparelho** (ou menu ⋮ > Adicionar à tela inicial).
- **iPhone:** abra o link no Safari e toque em **Compartilhar > Adicionar à Tela de Início**.

Depois da primeira abertura, funciona sem internet. Nomes, placar e partida ficam só no aparelho.

## Adicionar palavras

Cada categoria é um arquivo em `src/palavras/`. Acrescente uma linha:

```json
{ "palavra": "Pizza", "pista": "Dividir" }
```

A pista é o que o impostor recebe no modo com dica. Ela precisa ajudar sem entregar: deve combinar com várias outras palavras da categoria e não pode ser sinônimo, ingrediente nem definição. `npm test` acusa palavras repetidas, pistas longas e pistas com a raiz da palavra.

## Rodar no computador

```bash
npm install
npm run dev      # desenvolvimento
npm test         # lógica e banco de palavras
npm run build && npx playwright install chromium && npm run e2e   # partidas no navegador
```

Cada envio para a branch `main` roda os testes e publica no GitHub Pages. As regras e decisões estão em [PLANO.md](PLANO.md).
