# Dragon Arena · andamento

Documento de projeto, não vai para o jogador.

| Versão | Data | O que entrou |
|---|---|---|
| 0.1.0 | 25/12/2026 | Primeira pessoa na Casa da Costa, três missões, solo, treino. **Saiu com erro:** os virtuais paravam nas três missões. |
| 0.1.1 | 25/12/2026 | Correção do erro e teste de fumaça antes de publicar. |
| 0.2.0 | 25/12/2026 | Zero equilibrada, comando para quem sai da rodada, plano de busca, ajuda nos níveis de entrada, botões de 46 px, menu de ordens corrigido. |
| 0.3.0 e 0.3.1 | 25/12/2026 | Rescue equilibrado, estrelas por missão e nível, letra mínima, vestimenta tática, relatório das escalas e simulação de ponta a ponta. |
| 0.4.0 | 25/12/2026 | Pontuação de Domination (teto de 15%, retorno de 3 s), controle que anda e vira, meia-volta, ajustes dentro da partida, atirar menor, arma à direita, som mais alto. |
| 0.5.0 | 25/12/2026 | Dois direcionais (o esquerdo anda, o direito gira; para trás dá 180° e as diagonais de trás 135°, uma vez só), cinco botões em anel em volta do direcional de girar, ícones novos (mão no Sinal, balão no Interagir, escudo na Esquiva), placar com volume e a equipe do jogador sempre à direita, painel de setores compacto com a dica no centro, planta da casa no botão Mapa (térreo e piso de cima lado a lado, só enquanto segura), ajustes em cinco abas e editor para arrastar cada controle. |
| 0.5.1 | 25/12/2026 | Arma nova (lançador dragão: corpo torneado e mais curto, núcleo de energia à vista, coroa de garras, cristais de carga, asas e cabo de couro) e planta em estilo de pergaminho, com paredes a tinta, títulos e rosa dos ventos. |
| 0.5.2 | 25/12/2026 | Planta: nomes dos cômodos em duas linhas, em plaquinhas. |
| 0.6.0 | 25/12/2026 | Quatro armas para escolher na tela de preparo (Fuzil de pulso, Compacta, Carabina de precisão e Lançador dragão), só de aparência; retrato de perfil de cada uma. |
| 0.6.1 | 25/12/2026 | Carregador, gatilho, punho e coronha das três armas táticas refeitos (vista de perfil); o Lançador dragão saiu e entrou o Pulsar estelar, de visual espacial. |
| 0.6.2 e 0.6.3 | 25/12/2026 | Pulsar estelar refeito duas vezes; ficou a pistola de raios em estilo retrô, na cor da equipe. |
| 0.7.0 | 25/12/2026 | Quatro armas aprovadas (Fuzil de pulso, Compacta, Carabina de precisão, Pulsar estelar). Aba Arma nos ajustes: troca de arma a qualquer momento, até no meio da partida; a cor dos detalhes é sempre a da equipe. |
| 0.8.0 | 26/12/2026 | Teste aberto. Depois da 3ª partida o jogo convida a pessoa a responder a escala (10 notas de 1 a 5, missão preferida e duas perguntas abertas); se ela adiar, convida só mais uma vez, 3 partidas depois. Botão "Dar opinião" fixo na tela inicial. Resposta anônima, gravada no banco do projeto Firebase dragon-arena-dg (Firestore, coleção arenaRespostas, só criação; ninguém lê por fora). Sem rede, a resposta fica guardada e segue na próxima abertura. Teste: tools/escala.mjs. |
| 0.8.1 | 26/12/2026 | A resposta da escala passa a levar o endereço de onde a pessoa jogou (LAB-RA ou Dragon Games). Jogo copiado inteiro para o repositório Dragon (pasta dragon-arena/), com card próprio na página da Dragon Games. |
| 0.8.2 | 26/12/2026 | O questionário do teste aberto volta a cada três partidas (3ª, 6ª, 9ª…), contando a partir da última resposta ou do último "Depois". A resposta leva o número de vezes que a pessoa já respondeu. |

## Feito

- Arena A Casa da Costa (térreo, piso de cima, jardins), malha de caminhos e colisão.
- Rescue, Zero e Domination com as regras do GDD 1.2; solo com cinco virtuais, oito perfis e cinco níveis.
- Equipes Fogo, Gelo e Água em rodízio, com o nome das duas na capa.
- Card no LAB-RA, em Dragon Games.
- Rodadas com as escalas: `AVALIACAO-ESCALAS.md`.
- Vestimenta tática provisória (textura por região do corpo e peças presas aos ossos).
- Controles com dois direcionais, planta da casa e ajustes completos (lugar, tamanho e transparência de cada controle, legenda, mira, planta, tela e som), no mesmo jeito do Fisio Arena.

## Falta

- Teste em iPhone e com pessoas; ouvir os sons.
- Agência 0688, VestChip e Museu Mosaico.
- Cooperativo, competitivo e sala por código.
- Arte definitiva: `MODELOS-E-ICONES.md`.
- Decisões do autor: `GDD-1.3-PRIMEIRA-PESSOA.md`, no fim.

## 1/jan/2027 · mãos na arma (0.8.3)

- Vista de fora: a arma deixou de flutuar. Ela acompanha o peito e os dois braços são levados até ela a cada quadro (punho e apoio da frente), andando, correndo e mirando para cima ou para baixo. O modelo não tem ossos de dedos: a mão rígida some no pulso e quem segura são luvas presas na arma.
- Visão do jogador: antebraço esquerdo com faixa da equipe e luva no apoio da frente; luva direita no punho. No Pulsar estelar as mãos ficam abaixo da borda da tela.
- Conferência: `node tools/maos.mjs` (fotos em `debug/`) e `node tools/fumaca.mjs`.

## 1/jan/2027 · destravamentos e braço na visão do jogador (0.8.4)

- O contador `presos` conta quantas vezes um personagem virtual ficou sem sair do lugar e foi recolocado no caminho. Em 90 partidas só de virtuais eram 27; ficaram 3.
- Causas achadas: no Domination o personagem reavaliava o setor a cada meio segundo e ia e voltava entre dois destinos de valor parecido; e o atalho do caminho conferia só a linha do centro do corpo, então cortava quinas.
- Correções em `src/bots.js`: compromisso com o destino (só troca de setor por outro 30 % melhor e não sorteia outro ponto do mesmo setor), espera de 0,45 s antes de refazer o caminho por troca de destino, atalho que confere as duas laterais do corpo, caminho nó a nó por 4 s depois de um travamento, e quem segura uma interação não conta como preso.
- A malha de caminhos foi conferida com o corpo do personagem (`node tools/arestas.mjs`): 1 ligação em 234.758 não passa.
- Equilíbrio com 80 partidas por missão, antes e depois: Rescue 30-34-16 e 27-38-15; Zero 24-38-18 e 35-32-13.
- Visão do jogador: o braço esquerdo agora sai de baixo, do próprio corpo, e vai para a frente até a arma (antes entrava pela lateral).
- Conferência: `node tools/presos2.mjs 20`, `node tools/stats.mjs n=80`, `node tools/fumaca.mjs`, `node tools/maos.mjs`.
