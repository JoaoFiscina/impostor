# Plano do jogo Impostor

## Telas

```
Início ─┬─ Como jogar
        ├─ Configurações
        ├─ Continuar partida ───────────────┐
        └─ Jogadores ─ Opções ─ Entrega ─ Dicas ─ Discussão ─ Votação ─ Revelação
                          ▲        ▲                                       │
                          │        └── Nova rodada ── Resultado ◄── Última chance
                          └────────── Mudar opções ────┘
```

O menu "Algo deu errado?" existe em todas as telas da partida e sempre permite encerrar.

## Estados e transições da rodada

| Fase | Sai para | Quando |
|---|---|---|
| entrega | dicas | a última pessoa viu o papel |
| dicas | discussao | fim das voltas e alguém toca em "Ir para a discussão" |
| discussao | votacao | alguém encerra a conversa (o tempo acabar só avisa) |
| votacao | revelacao | suspeitos confirmados ou segundo empate |
| revelacao | ultimaChance / resultado | todos os impostores foram pegos / escapou alguém |
| ultimaChance | resultado | o grupo marca "Acertou" ou "Errou" |
| qualquer uma antes do resultado | anulada | saiu um impostor ou sobrou gente de menos |

Uma ação que não vale na fase atual é ignorada: um toque duplo nunca corrompe a partida.

## Dados

- `Sessao`: jogadores, quem entra na próxima rodada, opções, placar e a rodada atual.
- `Rodada`: fase, palavra, pista, impostores, ordem base, fila da volta, histórico (para "Voltar"), relógio, votos e desfecho.
- Salvos no aparelho, cada um em sua chave com versão: jogadores, opções, preferências, palavras usadas e sessão.
- O relógio guarda o instante em que começou, e não um contador. Assim, recarregar não ganha nem perde tempo.

## Sorteio

- `crypto.getRandomValues` com rejeição (sem viés de módulo) e Fisher-Yates.
- Categoria primeiro, palavra depois. Uma palavra só volta quando a categoria se esgota.
- Impostores e quem começa são sorteados separadamente, com chances iguais.

## Decisões

- **Recarregar** volta direto à partida. **Abrir de novo** mostra o início com "Continuar partida".
- **Empate:** marcam-se todos os que seguem na disputa (mais do que o número de impostores) e vota-se de novo só entre eles.
- **Pular** vale só para a volta atual; a seguinte usa a ordem base.
- **Alguém saiu:** também anula se os impostores deixarem de ser minoria.
- **Placar desligado:** os pontos não acumulam.

## Riscos de vazamento e respostas

| Risco | Resposta |
|---|---|
| Olhar de longe | os dois cartões têm a mesma cor, tamanho, estrutura e vibração |
| Tela esquecida aberta | o papel só existe na página enquanto está à mostra; some ao soltar ou sair do aplicativo |
| Recarregar com o cartão aberto | volta para "Passe o celular para..." |
| Rever o papel | passa pela mesma tela neutra |
| O primeiro da fila | não há compensação nem aviso, porque isso inocentaria alguém |

## Visual

Papel recortado sobre uma mesa à noite: cantos irregulares, sombras duras e um mascote de papel que pisca. Uma ação principal por tela, embaixo. O único momento elaborado é a revelação.

## Ordem

Lógica e testes → fluxo → banco de palavras → visual → instalação e offline → publicação.
