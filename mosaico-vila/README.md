# Mosaico Vila · Uma vila, cinco anos, uma regra para votar

## Salas e inatividade

Cada edição guarda as novas partidas em uma coleção própria do projeto Firebase `mosaico-vila`. A Vila usa `salas-vila` e a Vila Ética usa `salas-vila-etica`. As duas consultam `config/mestres.emails`. Um código da coleção anterior `salas` continua válido apenas para o jogo de origem.

Ao entrar como mestre, o aplicativo verifica as salas da sua conta nesta edição. Só remove a sala e os registros vinculados se passarem mais de 60 minutos sem atividade. O painel aberto envia um sinal a cada cinco minutos. A verificação também considera as ações e os sinais dos participantes e do telão. Se o processo for interrompido, o próximo acesso retoma a limpeza. Não há tarefa agendada.

## Identidade editorial — 14/12/2026

**Studio Dragon Games · Universo MOSAICO** · Ética Interativa. Criação e Desenvolvimento: Prof. Mário César Nascimento, PhD. Identidade de família; esta identificação não altera a autoria ou as permissões previamente registradas.

A turma vira uma vila em que cada grupo é uma família com caixa, lotes e uma parte da renda para decidir. A cada ano entra uma novidade (bem público, mata comum, moradia, mercado de lotes), cada uma com exemplo resolvido no telão ou no celular e pergunta de controle no celular. A honestidade entra em cartas sorteadas a cada partida (como o impostor do MOSAICO), sempre propostas pelo sistema: uma proposta pequena no ano 2, em que cada um decide por si (somada, faz o estrago de uma grande), uma carta de honestidade ou de confiança no ano 4 (na confiança, cada pessoa recebe uma de quatro situações, e a chance de golpe é a mesma em todas) e uma proposta grande no ano 5, em que vale a resposta de uma pessoa sorteada. Segmento, lado e tamanho mudam de partida para partida. No fim do ano 3, depois de 90 s de conversa, a turma vota se a vila continua no Monopólio (aluguel alto; meta de eficiência: patrimônio médio alto) ou passa à Prosperidade (aluguel baixo, imposto da terra e contribuição por pessoa ao bem público; meta de equidade: ninguém muito atrás). A ideia vem do Landlord's Game de Elizabeth Magie (1904), com mata comum (Ostrom) e jogos de honestidade da economia comportamental.

Cinco anos e fechamento, cerca de 47 a 49 minutos em sala (37,4 a 39,1 simulados, simulação r71; com as conversas curtas, até 48), de 12 a 40 participantes (4 a 8 famílias). R38: de 2 a 11, em teste, com vizinhos automáticos completando a vila (até 8 pessoas, cada uma chefia uma família; ver docs/PROJETO.md).

- `simulador/`: aula simulada no PC (telão em cima, turma embaixo, celulares em piloto automático, professor automático opcional, tela cheia).
- `js/content/regras.js`: números e contas do jogo (renda, mata, aluguel, imposto, leilão, vitória coletiva). Espelho de `vila_regras.py` usado nas simulações.
- `js/content/vila.js`: famílias, níveis do bem público, textos e missão de cada ano, acontecimentos e perguntas do fechamento (opcional). `js/content/selos.js`: título da vila, selos, estilo de jogo e "Na vida real".
- `js/engine.js`: motor da sala (redutor puro). `js/bots.js`: participantes simulados.
- `js/views/`: telas do telão, do celular e do professor; `desenho.js` traz o mapa da vila, os ícones provisórios das famílias e a linha do tempo.
- `tests/partidas.mjs`: 15 partidas sem tela, turmas de 12 a 40 (`node tests/partidas.mjs`).
- `docs/`: notas de projeto (não aparecem para o participante).

## Entrada no Dragon Games

A [abertura do Mosaico Vila](https://dragongames.dev.br/mosaico-vila/) segue o padrão de entrada 2.1 para jogos sociais. A modalidade com mestre jogador é da categoria C. O mestre também pode apenas conduzir pelo painel privado. O simulador local continua separado da partida em sala e fora da abertura pública.

- **Quem joga** usa o código de cinco caracteres ou o convite via QR ou link. Cada pessoa entra com nome ou apelido, uma figurinha e tratamento opcional, com “Tanto faz” pré-selecionado. Não precisa de conta.
- **Quem cria** escolhe “Criar uma sala” e usa uma conta Google autorizada. A preparação permite informar a quantidade prevista de pessoas, participar do jogo e configurar as conversas curtas e a carta do ano 4. “Criar sala e continuar” gera o código e o QR. Retomar é uma ação separada no aparelho do mestre.
- **Só celular** é a opção inicial. A entrada já vem aberta e os exemplos e resultados aparecem nos aparelhos dos participantes. Em **Celular + telão**, o mestre abre a projeção da própria sala e toca em “Liberar entrada” no painel. O painel fica sempre no aparelho de quem conduz.
- **Na espera**, o mestre pode copiar o link, fechar e reabrir o ingresso de novas pessoas. Quem já entrou pode voltar. A expulsão desfaz o vínculo. As famílias usam a presença real, independentemente da previsão. Antes de iniciar, o mestre pode ajustar a composição ou sortear de novo. O novo sorteio redistribui apenas jogadores entre vagas existentes, preservando vizinhos automáticos, cartas e recursos.
- **Durante a partida**, o mestre que joga alterna entre “Sala” e “Meu jogo”. O painel desse mestre omite a prévia das cartas futuras.

### Verificação local

Para verificar sem criar salas reais, sirva a raiz do repositório com
`python3 -m http.server 8765 --bind 127.0.0.1` e execute
`node mosaico-vila/tests/entrada-local.mjs` com Playwright e Chromium instalados.
O roteiro bloqueia origens externas e usa apenas o banco local simulado.

O roteiro local verifica o acesso autorizado e recusado, a configuração antes da criação, o convite no painel e na tela de projeção, o ingresso e o retorno, as famílias e a troca de função do mestre. O teste usa páginas separadas do Chromium. A conferência de rede real com dois aparelhos e a do Safari em iPhone físico ficam fora desse ensaio. Para conferir coleções, partidas e controles do mestre, rode também `node tests/colecoes.mjs`, `node tests/partidas.mjs` e `node tests/poderes.mjs` dentro de `mosaico-vila/`.
