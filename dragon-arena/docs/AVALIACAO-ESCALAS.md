# Dragon Arena · rodadas com as escalas (solo, A Casa da Costa)

Documento de projeto, não vai para o jogador. 25/12/2026. Versões 0.1.1 (diagnóstico) a 0.4.0 (pontuação de Domination e controles).
Régua: guia "Réguas, fichas e escalas de avaliação" (versão 1.0 encontrada no Drive; a 1.1 não foi achada) e a ficha F dos jogos solo, como aplicada em Fisio Arena, Osso em Ação e Fisiologia na Mira. Cortes: mais de 4 em 5, mais de 9 em 10.

**Tudo aqui é simulado. Quem avaliou é quem fez o jogo. Não houve pessoas jogando nem iPhone físico, e o som não foi ouvido.**

## O que foi definido antes das baterias

- **Funções:** o jogo é solo, então a função é uma só (jogador). Cada bateria tem dez sessões por perfil e por missão.
- **Perfis simulados (suposição):** iniciante (reage em 1,1 s, erra até 13°, hesita em 28% das decisões, não dá ordens), mediano (0,6 s, 7°, 10%), experiente (0,34 s, 3,5°, 2%). Na confirmação entram lento, apressado e cauteloso. Cada perfil joga no nível que lhe cabe: iniciante e lento no Aprendiz, mediano, apressado e cauteloso no Normal, experiente no Especialista.
- **Etapa:** janela de 15 s de relógio de parede.
- **Jogabilidade (C1, 0 a 5), um ponto por componente:** (1) etapas em que o jogador fez uma ação própria; (2) na mesma partida, jogar deixou a equipe melhor do que ficar parado; (3) etapas em que a ação teve efeito no estado (acerto, setor, vítima, núcleo, plano, ordem aceita); (4) tipos de ação diferentes ÷ 4; (5) tipos de ação com retorno visível na tela (9 de 9, conferido pela interface).
- **Técnica (C2, 0 a 10):** os dez itens do guia, conferidos pela interface em dez combinações de tela e missão (568×320, 667×375, 844×390, 932×430 com toque; 1280×720 com mouse).
- **Ficha F:** cinco itens verificáveis por dimensão, dois pontos cada; item cumprido em parte das missões vale a fração; resultado a menos de 3 pontos do limite vale metade. F7 (ganho de conhecimento) não se aplica: o jogo não é de conteúdo. F11 (som) fica pendente.
- **Alvos de dificuldade:** iniciante vence 60% ou mais no Aprendiz; mediano entre 35 e 65% no Normal; experiente entre 30 e 70% no Especialista; ficar parado vence no máximo 10%; os dois papéis de Zero e de Rescue ficam com 35 a 65% dos pontos; no máximo 15% do tempo sem ação possível.
- **Bloqueadores:** partida que não termina, erro de tela, ação principal inacessível, placar incoerente.

## Rodada 1 · diagnóstico (0.1.1)

| Missão | Vence (ini / med / exp) | Tempo sem ação | Etapas com ação | Etapas com efeito |
|---|---|---|---|---|
| Domination | 40 / 40 / 60% | 9 a 16% | 100% | 83 a 89% |
| Zero | 20 / 45 / 30% | 32 a 49% | 40 a 49% | 16 a 24% |
| Rescue | 40 / 30 / 35% | 18 a 34% | 67 a 80% | 27 a 40% |

O que falhou:

1. **Bloqueador na 0.1.0:** uma linha quebrada parava os personagens virtuais nas três missões. Corrigido na 0.1.1; agora um teste joga as três missões inteiras antes de cada publicação.
2. **Zero desequilibrada:** a ativação fazia 144 pontos por rodada e a desativação 28. Os três defensores ficavam juntos e quem entrava caía um a um (36 quedas contra 5).
3. **Zero e Rescue com espera:** fora da rodada, o jogador só assistia (até 49% do tempo).
4. **Nível de entrada difícil:** o iniciante vencia 20 a 40% no Aprendiz.
5. **Técnica:** botões com 35 a 43 px, topo espremido e resultado cortado em tela estreita, menu de ordens que fechava ao soltar o dedo num toque demorado, nenhuma lembrança da partida depois de sair do resultado. C2 na primeira passada: 3 de 10 (parte por falha do próprio roteiro de teste).
6. **Virtuais presos** no alpendre oeste (8 de 13 destravamentos).

## Rodada 2 · correções

| Onde | O que mudou |
|---|---|
| Zero, virtuais | Defesa em papéis (guarda perto, vigia longe, um sai cedo quando não há pessoa na equipe). Desativação espera em acessos diferentes e entra ao mesmo tempo. Só abre o painel quem não vê adversário. Pulso de proximidade de 6 para 8,5. |
| Zero, regras do GDD que faltavam | Quem é da desativação e não entra não conta no multiplicador. Sem ninguém em jogo, a apuração do tempo zero vem já. Sem adversário de pé, os ativadores virtuais saem. |
| Zero, preparação | Quem vai desativar escolhe por onde começa a busca; os aliados dividem as outras bases. |
| Rescue e Zero, fora da rodada | O jogador vira o comando: acompanha um aliado, troca de aliado, dá ordens (Reagrupar, Aguardem, Avancem) e pode acelerar. Sem aliados, o relógio corre a 6×. |
| Rescue, virtuais | Contenção em dupla com um vigia (os três separados caíam um a um; os três juntos fechavam a casa). |
| Níveis de entrada | No Aprendiz e no Iniciante, o adversário virtual demora mais para reagir à pessoa e erra mais contra ela (×2 e ×1,3). Aliados e adversários continuam iguais entre si. Primeira partida já abre no Aprendiz. |
| Caminhos | Corte das ligações da malha sobre a grade do alpendre oeste. |
| Tela | Botões com 46 px ou mais; topo e resultado ajustados para tela estreita; letra mínima de 10,5 px; menu de ordens corrigido; dois toques em Começar valem um; resumo da última partida na capa; estrelas por missão e nível vencidos. |

## Rodada 3 · reteste (mesmas sementes) e confirmação (outras sementes e perfis), 0.3.0

Notas C1: média das dez sessões (menor sessão entre parênteses).

| Missão | Perfil · nível | Reteste | Confirmação | Vence | Sem ação | Comandando |
|---|---|---|---|---|---|---|
| Domination | iniciante · Aprendiz | 4,97 (4,83) | 4,98 (4,92) | 60 / 70% | 4 / 5% | 0 |
| Domination | mediano · Normal | 4,99 (4,92) | 4,99 (4,92) | 40 / 50% | 16 / 14% | 0 |
| Domination | experiente · Especialista | 5,00 (5,00) | 5,00 (5,00) | 60 / 40% | 14 / 16% | 0 |
| Domination | lento · apressado · cauteloso | | 4,92 · 5,00 · 4,98 | 80 · 0 · 40% | 3 · 18 · 11% | 0 |
| Zero | iniciante · Aprendiz | 4,45 (4,06) | 4,19 (3,43) | 75 / 80% | 9 / 9% | 1 / 0% |
| Zero | mediano · Normal | 4,49 (4,10) | 4,39 (3,83) | 60 / 80% | 11 / 12% | 11 / 5% |
| Zero | experiente · Especialista | 4,33 (3,80) | 4,29 (3,57) | 45 / 50% | 13 / 12% | 15 / 10% |
| Zero | lento · apressado · cauteloso | | 4,21 · 4,33 · 4,13 | 75 · 30 · 55% | 7 · 15 · 12% | 0 · 12 · 5% |
| Rescue | iniciante · Aprendiz | 4,16 (2,50) | 4,41 (4,00) | 80 / 65% | 0 / 0% | 4 / 0% |
| Rescue | mediano · Normal | 4,17 (3,70) | 4,04 (3,25) | 50 / 25% | 5 / 3% | 26 / 16% |
| Rescue | experiente · Especialista | 4,12 (2,50) | 4,44 (3,33) | 50 / 45% | 5 / 2% | 29 / 10% |
| Rescue | lento · apressado · cauteloso | | 4,20 · 4,36 · 4,28 | 60 · 80 · 70% | 0 · 4 · 3% | 0 · 11 · 7% |

**C1: as 27 médias passam de 4** (a menor é 4,04). Há sessões isoladas abaixo de 4 em Zero e Rescue: são partidas em que o jogador cai cedo ou passa muito tempo andando sem contato.

**C2: 10 de 10 nas dez combinações de tela e missão.** Média 10,00. Nenhum erro de console. Menor letra: 10,5 px.

**Alvos de dificuldade** (40 partidas por perfil e missão; entre parênteses, somando as 20 sessões das baterias):

| Alvo | Domination | Zero | Rescue |
|---|---|---|---|
| Iniciante no Aprendiz ≥ 60% | 70% | 70% | 56% (61%) |
| Mediano no Normal, 35 a 65% | 33% (37%) | 53% | 44% |
| Experiente no Especialista, 30 a 70% | 48% | 44% | 48% |
| Ficar parado ≤ 10% | 0% | 7 a 10% | 3 a 5% |
| Papéis com 35 a 65% dos pontos | não se aplica | 48 / 52% | 39 a 46% para o resgate |
| Iniciante no Normal (deve cair) | 10% | 33% | 32% |

Dois alvos ficaram no limite: iniciante no Rescue e mediano em Domination. O "apressado" (erra muito e avança sempre) perdeu as dez partidas de Domination no Normal.

## Ficha F (0.3.0)

| F1 | F2 | F3 | F4 | F5 | F6 | F7 | F8 | F9 | F10 | F11 | F12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 9,4 | 10 | 10* | 9,3 | 9,3 | 9,5* | não se aplica | 9,5 | 9,8 | 10 | pendente | 9,5 |

- **F1 Concentração 9,4:** aviso central junto com três linhas ou mais do registro lateral em 0 a 3,7% do tempo em quatro partidas e 6% numa (alvo 5%); nenhuma caixa cobre outra. Perde também no tempo sem ação de Domination (3 de 9 células acima de 15%, por causa da espera de retorno do GDD).
- **F2 Clareza da meta 10:** frase da missão na capa, aviso de papel a cada rodada, painel de objetivo sempre visível, conta do placar no resultado, manual na entrada e no "i".
- **F3 Retorno 10\*:** nove tipos de ação com retorno visível; vida e placar da tela iguais aos do motor; ordem com resposta. \*Os sons não foram ouvidos.
- **F4 Desafio 9,3:** cinco níveis; alvos cumpridos, dois deles no limite.
- **F5 Autonomia 9,3:** missão, equipe, nível, plano, ordens, defender ou sair. Jogar foi melhor que ficar parado em 100% das sessões de Domination, 86% de Zero e 85% de Rescue (alvo 90%).
- **F6 Imersão (condições) 9,5\*:** primeira pessoa na casa inteira, tela cheia em todas as telas. Os virtuais ainda precisam de um destravamento a cada partida, em média (0,9). \*Som não ouvido.
- **F8 Facilidade 9,5:** C2 completo, botões de 46 px, treino, ajustes, Aprendiz como padrão, toques reais testados (andar, olhar, atirar, esquiva, pausa, sinal). Falta o iPhone físico.
- **F9 Diversão (condições) 9,8:** três missões com regras diferentes, rodízio de equipes, papéis equilibrados, revanche a um toque. Mesmo desconto de F1.
- **F10 Gratificação (condições) 10:** conta do placar, quem fez o quê, estrelas por missão e nível, resumo da última partida, motivo de cada rodada.
- **F12 Visual 9,5:** sem corte nem sobreposição em cinco tamanhos de tela; cor da equipe igual na tela, no placar e na roupa. Arma, bases, portais e ícones ainda são provisórios (lista em `MODELOS-E-ICONES.md`).

Diversão, imersão e gratificação avaliam só as condições; o sentimento de quem joga não se simula.

## Rodada 4 · pontuação de Domination e controles (0.4.0)

Pedido do professor depois de jogar: atualizar a pontuação e melhorar as notas.

| Onde | O que mudou |
|---|---|
| Domination, pontuação | Bônus por cair menos com teto de 15% (era 30%) e retorno fixo de 3 s (era 2 + quedas, até 10 s). Os dois valores estão nas faixas de sala do GDD. |
| Domination, entrada | Ajuda contra a pessoa de ×2,8 no Aprendiz e ×1,4 no Iniciante (nas outras missões segue ×2 e ×1,3). |
| Tela | Com aviso central, o registro lateral mostra no máximo duas linhas. |
| Som | Volume geral ×2,4 com limitador. Os picos ficavam entre 0,04 e 0,17 de 1. |
| Controles (pedido do professor) | Controle esquerdo sempre à vista; por padrão anda para a frente e para trás e vira para os lados ("Anda de lado" fica nos ajustes). Botão de meia-volta. Engrenagem no topo abre os ajustes no meio da partida. Atirar de 92 para 76 px. Arma mais à direita. |

Domination refeita (dez sessões por perfil; reteste / confirmação):

| Perfil · nível | C1 | Vence | Sem ação |
|---|---|---|---|
| iniciante · Aprendiz | 4,99 / 4,97 | 50 / 90% | 2 / 3% |
| mediano · Normal | 4,99 / 5,00 | 60 / 20% | 10 / 10% |
| experiente · Especialista | 4,98 / 4,98 | 30 / 40% | 9 / 10% |
| lento · apressado · cauteloso | 4,98 · 5,00 · 4,88 | 80 · 30 · 40% | 1 · 11 · 8% |

| Alvo em Domination | Antes (0.3.0) | Agora (0.4.0) |
|---|---|---|
| Iniciante no Aprendiz ≥ 60% | 70% | 75% em 40 partidas (73% somando as baterias) |
| Mediano no Normal, 35 a 65% | 33% (37%) | 50% (47%) |
| Experiente no Especialista, 30 a 70% | 48% | 38% (37%) |
| Só caçar × cumprir a missão (mediano) | 33 × 33% | 35 × 50% |
| Ficar parado | 0% | 0% |
| Tempo sem ação possível | 4 a 18% | 1 a 11% |

Zero e Rescue não mudaram nesta rodada. Em Rescue, medindo de novo com as mesmas sementes, cumprir a missão rendeu 34% de vitórias e só caçar 23%; somando com a medida anterior (44 × 48%), fica 39 × 34%.

C2 repetida com os controles novos: 10 de 10 nas dez combinações. Toque real: para a frente anda 3,6 unidades por segundo sem virar; para os lados vira 2,4 rad por segundo sem andar; para trás dá ré; na diagonal anda e vira; meia-volta gira 3,14; arrastar 80 px na metade direita gira 0,46.

Sons, medidos sem ouvir: os 17 sons saem audíveis, três sons fortes juntos no volume máximo chegam a 0,61 de 1 (sem estouro) e volume zero dá silêncio.

**Ficha F na 0.4.0**

| F1 | F2 | F3 | F4 | F5 | F6 | F7 | F8 | F9 | F10 | F11 | F12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 10 | 10 | 10* | 9,7 | 9,3 | 9,5* | não se aplica | 9,5 | 10 | 10 | pendente | 9,5 |

- F1 e F9 subiram porque o tempo sem ação ficou em 15% ou menos nas três missões e o aviso não divide mais a tela com três linhas.
- F4 subiu porque o mediano saiu do limite em Domination. O iniciante no Rescue segue no limite (61%).
- F5, F6, F8 e F12 não mudaram: dependem de aparelho de verdade, de arte definitiva e de menos destravamentos.
- F11 segue pendente: a medida mostra que os sons existem e não estouram, não que soam bem.

## Régua de produção (0 a 100)

| Eixo | Peso | Nota | Pontos |
|---|---|---|---|
| Motor e confiabilidade | 22 | 9,5 | 20,9 |
| Jogabilidade | 22 | 9,3 | 20,5 |
| Ergonomia e acessibilidade | 18 | 9,0 | 16,2 |
| Estética e resposta | 12 | 9,0 | 10,8 |
| Regras e coerência com o GDD | 10 | 9,5 | 9,5 |
| Engajamento | 12 | pendente | sem pontos |
| Publicação e manutenção | 4 | 9,0 | 3,6 |

81,5 de 88 pontos avaliados (92,6%). O eixo Engajamento pede sessões com pessoas, então **a régua de produção não está aprovada** e a meta de 95 não foi atingida.

## Simulação de ponta a ponta (interface, 844×390)

Toques reais em: Entendi, missão, nível, Começar, pausa, Continuar, Sinal e ordem, plano de busca, Comandar, Avancem, Acelerar, painel (desafio, cilindros, Confirmar), Próximo confronto, Revanche, Sair e Treino. Durante a ação, um jogador simulado comandou o personagem; o passo de jogo é o mesmo do laço real.

| Partida (na versão publicada 0.3.0) | Resultado | Rodadas |
|---|---|---|
| Domination, Fogo × Gelo, Normal | Gelo 6.403 × 2.480 | uma, 187 s |
| Zero, Gelo × Água, Normal | Gelo 300 × 0 | evacuação com três; painel concluído por um aliado |
| Rescue, Água × Fogo, Normal | Água 150 × 0 | contenção sem jogadores (0 × 0, ninguém extraído); resgate sem jogadores |
| Zero, Fogo × Gelo, Aprendiz | Fogo 200 × 100 | evacuação nas duas |
| Zero, Gelo × Água, Aprendiz | Gelo 250 × 0 | evacuação; painel resolvido pela tela (Memória, código 4 3 6) |

Repetida na 0.4.0 publicada: quatro partidas (Domination 6.864 × 5.461; Zero 350 × 0 e 250 × 0, com o painel resolvido pela tela nas duas, em Sincronia e em Memória; Rescue 150 × 100), nenhum toque falhou, nenhum erro, e o aviso central nunca dividiu a tela com três linhas.

O rodízio das equipes andou a cada confronto, a capa mostrou o resumo da última partida, a tabela "Quem fez o quê" bateu com o motor nas cinco partidas e não houve erro de console.

## Limites e pendências

- **Pessoas e aparelho:** nada foi jogado por pessoas, nem em iPhone físico. O desempenho no aparelho é desconhecido.
- **Som:** nunca ouvido. F11 fica pendente.
- **Jogadores simulados:** são os mesmos virtuais com outros números. Não usam cobertura como uma pessoa usaria.
- **Caçar × cumprir a missão:** resolvido em Domination na 0.4.0 (35 × 50%). Em Rescue a diferença é pequena (34 × 39%) e a pontuação do GDD não foi mexida. Em Zero a missão rende bem mais (53 × 20%).
- **Destravamentos:** 13 em 15 partidas de virtuais, espalhados pela casa.
- **Partida em andamento** não sobrevive a recarregar a página; ajustes, escolha, rodízio, estrelas e última partida sobrevivem.

## Como repetir

```
cd dragon-arena/fonte && npm install
node tools/fumaca.mjs                                  # três missões inteiras
node tools/ficha.mjs par=1 out=a.json                  # bateria de dez sessões por perfil e missão
node tools/taxa.mjs mediano 2 40                       # alvo de dificuldade
node tools/c2.mjs 844 390 zero 1                       # conferência técnica pela interface
node tools/e2e.mjs                                     # ponta a ponta
```
