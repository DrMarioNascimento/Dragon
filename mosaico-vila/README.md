> Mosaico Vila dentro do site Dragon Games (https://dragongames.dev.br/mosaico-vila/), pasta independente. A sala Firebase (projeto `mosaico-vila`) é a mesma de antes. Testes: `node tests/partidas.mjs`.

# Mosaico Vila · Uma vila, cinco anos, uma regra para votar

## Salas e inatividade

Cada edição guarda as novas partidas em uma coleção própria do projeto Firebase `mosaico-vila`. A Vila usa `salas-vila` e a Vila Ética usa `salas-vila-etica`. As duas consultam `config/mestres.emails`. Um código da coleção anterior `salas` continua válido apenas para o jogo de origem.

Ao entrar como mestre, o aplicativo verifica as salas da sua conta nesta edição. Só remove a sala e os registros vinculados se passarem mais de 60 minutos sem atividade. O painel aberto envia um sinal a cada cinco minutos. A verificação também considera as ações e os sinais dos participantes e do telão. Se o processo for interrompido, o próximo acesso retoma a limpeza. Não há tarefa agendada.

## Identidade editorial — 14/12/2026

**Studio Dragon Games · Universo MOSAICO** · Ética Interativa. Criação e Desenvolvimento: Prof. Mário César Nascimento, PhD. Identidade de família; esta identificação não altera a autoria ou as permissões previamente registradas.

Protótipo de teste no LAB-RA. A turma vira uma vila: cada grupo é uma família com caixa, lotes e uma parte da renda para decidir. A cada ano entra uma novidade (bem público, mata comum, moradia, mercado de lotes), cada uma com exemplo resolvido no telão e pergunta de controle no celular; a honestidade entra em cartas sorteadas a cada partida (como o impostor do MOSAICO), sempre propostas pelo sistema: uma proposta pequena no ano 2, em que cada um decide por si (somada, faz o estrago de uma grande), uma carta de honestidade ou de confiança no ano 4 (na confiança, cada pessoa recebe uma de quatro situações, e a chance de golpe é a mesma em todas) e uma proposta grande no ano 5, em que vale a resposta de uma pessoa sorteada. Segmento, lado e tamanho mudam de partida para partida. No fim do ano 3, depois de 90 s de conversa, a turma vota se a vila continua no Monopólio (aluguel alto; meta de eficiência: patrimônio médio alto) ou passa à Prosperidade (aluguel baixo, imposto da terra e contribuição por pessoa ao bem público; meta de equidade: ninguém muito atrás). A ideia vem do Landlord's Game de Elizabeth Magie (1904), com mata comum (Ostrom) e jogos de honestidade da economia comportamental.

Cinco anos e fechamento, cerca de 47 a 49 minutos em sala (37,4 a 39,1 simulados, simulação r71; com as conversas curtas, até 48), de 12 a 40 participantes (4 a 8 famílias). R38: de 2 a 11, em teste, com vizinhos automáticos completando a vila (até 8 pessoas, cada uma chefia uma família; ver docs/PROJETO.md).

- `simulador/`: aula simulada no PC (telão em cima, turma embaixo, celulares em piloto automático, professor automático opcional, tela cheia).
- `js/content/regras.js`: números e contas do jogo (renda, mata, aluguel, imposto, leilão, vitória coletiva). Espelho de `vila_regras.py` usado nas simulações.
- `js/content/vila.js`: famílias, níveis do bem público, textos e missão de cada ano, acontecimentos e perguntas do fechamento (opcional). `js/content/selos.js`: título da vila, selos, estilo de jogo e "Na vida real".
- `js/engine.js`: motor da sala (redutor puro). `js/bots.js`: participantes simulados.
- `js/views/`: telas do telão, do celular e do professor; `desenho.js` traz o mapa da vila, os ícones provisórios das famílias e a linha do tempo.
- `tests/partidas.mjs`: 15 partidas sem tela, turmas de 12 a 40 (`node tests/partidas.mjs`).
- `docs/`: notas de projeto (não aparecem para o participante).

A versão definitiva vai para repositório próprio com Firebase.

## Abertura e ensaio no Lab-RA

Quem participa entra pelo código ou pelo link/QR do professor. Quem conduz
precisa do Google autorizado e escolhe **Criar sala** ou **Retomar minha sala**
no próprio painel. O telão tem seu endereço independente, com o mesmo convite de
participante durante a entrada. Fechar novas entradas não bloqueia o retorno de
participantes já associados; expulsar remove a associação. Formar as famílias
continua uma etapa explícita, e começar não faz um novo sorteio.

`/simulador/` continua sendo o ensaio local do Lab-RA, separado da sala ao vivo.
Sua rota permanece funcional, mas não é anunciada na abertura da atividade.
Não foram ativados, reconfigurados nem migrados serviços do Firebase para esta
versão. As regras e o motor são os existentes.

Para verificar sem criar salas reais, sirva a raiz do repositório com
`python3 -m http.server 8765 --bind 127.0.0.1` e execute
`node mosaico-vila/tests/entrada-local.mjs` com Playwright e Chromium instalados.
O roteiro bloqueia origens externas e usa apenas o banco local simulado.
