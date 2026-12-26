# Dragon Arena: o que muda do GDD 1.2 para a primeira pessoa

Documento de projeto. 25/12/2026. Decisão do autor: o jogo é de tiro em primeira pessoa, com o cenário usado como estratégia (parede, porta, móvel e canto de quarto para se esconder). As três missões, o placar e os personagens virtuais continuam os do GDD 1.2.

## Mudou

| Item | GDD 1.2 | Nesta versão |
|---|---|---|
| Câmera | Terceira pessoa, de cima e inclinada | Primeira pessoa, na altura dos olhos (1,55) |
| Botão 2 | Arrastar para mirar e soltar para disparar | Arrastar a metade direita para olhar; botão vermelho atira (dá para mirar arrastando em cima dele) |
| Ocultar coberturas | Telhado some para a câmera ver | Não se aplica: teto e telhado ficam no lugar |
| Mapa da equipe | Mostra o mapa de cima | Igual, agora separado em térreo e piso de cima |
| Cor do setor | A região toda assume a cor | Coluna de luz no centro do setor, grade de nove setores na tela e mapa |
| Fora da partida | Câmera mostra a base | Acompanha um aliado ativo, por trás |
| Equipes | Azul e Vermelha | Fogo, Gelo e Água; duas por confronto, alternando |

## Acrescentado

- Degrau: o personagem sobe sozinho desníveis de até 0,55 (alpendre, soleira, móvel baixo). Não há pulo.
- Ajuda de mira de até 4° ligada por padrão no toque (o GDD a permite em treino e sala personalizada). Pode ser desligada em Ajustes.
- O pulso é um projétil visível (34 unidades por segundo), não um acerto instantâneo. Alcance, dano, cargas e recarga são os do GDD.
- Fora da rodada (Rescue e Zero), o jogador vira o comando: acompanha um aliado, troca de aliado, dá três ordens (Reagrupar, Aguardem, Avancem) e pode acelerar para 4×. Sem aliados em jogo, o relógio corre a 6×. No GDD, quem sai só assiste.
- Zero: durante a preparação, quem vai desativar escolhe por onde começa a busca. Sem ninguém em jogo, a apuração do tempo zero é antecipada (o resultado é o mesmo).
- Zero: pulso de proximidade com 8,5 unidades (o GDD não dá o número).
- Aprendiz e Iniciante: o adversário virtual reage mais devagar e erra mais contra a pessoa (×2 e ×1,3). Entre virtuais vale a tabela do GDD.
- Domination (0.4.0, pedido do autor): bônus por cair menos com teto de 15% e retorno fixo de 3 s, dentro das faixas de sala do GDD. Com 30% e retorno progressivo, só caçar rendia o mesmo que conquistar setores. Ajuda de entrada de ×2,8 e ×1,4 nesta missão.
- Controles de toque (0.4.0, pedido do autor): o controle esquerdo anda e vira por padrão; "Anda de lado" é opção. Botão de meia-volta. Engrenagem de ajustes dentro da partida.
- Estrelas por missão e nível vencidos e resumo da última partida na capa (o progresso completo do GDD continua por fazer).

## Mantido sem mudança

Vida 100, deslocamento 4, esquiva de 2 unidades em 0,2 s com recarga de 4 s, 3 cargas, 25 de dano, alcance 8, intervalo de 0,4 s, uma carga a cada 1,5 s. Rescue, Zero e Domination com os tempos, interações, fatores e tabelas do GDD. Oito perfis e cinco níveis de personagens virtuais. Passo de simulação de 1/30 s.

## Ainda não feito

- Cooperativo, competitivo, sala por código e servidor de partida.
- Agência 0688, VestChip e Museu Mosaico (ver `ARENA-CASA-DA-COSTA.md` para o método).
- Votação, sorteio e rotação de cenário; Circuito Dragon.
- Rever um lance, progresso, emblemas e classificação.
- Distribuição de pistas do painel entre aliados no cooperativo.
- Aparência definitiva do personagem (hoje: vestimenta tática provisória, igual para as três equipes, com faixas na cor de cada uma).

## Pontos para o autor decidir

1. Os emblemas são três equipes e o GDD fala em duas. Aqui: duas por partida, com rodízio Fogo × Gelo, Gelo × Água, Água × Fogo.
2. A ajuda de mira ligada no toque vale também para o ranking clássico, quando houver?
3. Em Rescue, a contenção acampar no portal de extração deve ser permitido? Os virtuais não fazem isso; uma pessoa pode fazer.
4. Em Rescue, só caçar rende quase o mesmo que cumprir a missão (34 × 39% de vitórias). Mexer na pontuação do Rescue também, como foi feito em Domination?
5. Domination ficou com teto de 15% e retorno fixo de 3 s. Vale como o novo clássico ou só para o solo?
6. Quem sai da rodada pode comandar os aliados, como está, ou deve só assistir, como no GDD?
7. A ajuda contra a pessoa nos dois níveis de entrada vale também quando houver ranking?
