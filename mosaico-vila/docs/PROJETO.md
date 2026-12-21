# Notas de projeto (não aparecem para o participante)

## De onde veio
O Mosaico Vila é a proposta P7 da biblioteca de GDDs "Fundo Comum" (núcleo de bens públicos com punição, mais módulos: Observador, Jogo da Mente, Mensagem Paga, Circuito do Dinheiro, Quem Defende?, Carteira de Valores e as combinações C1 a C8). Cada proposta passou por 15 partidas simuladas (turmas de 12 a 40), por uma rubrica automática de 34 critérios (Big Five, HEXACO, GAMS e o Padrão MOSAICO v2) e por avaliadores independentes, em rodadas de renovação até a nota mínima de 4,5 em todos os critérios. O GDD completo, com o histórico de renovações, está em `P7-mosaico-vila.md` na biblioteca.

## A regra em números (iguais em `regras.js` e no simulador em Python)
- 5 anos. Famílias: n ≥ 12 → entre 4 e 8 (uma a cada 4 pessoas). 24 lotes no mapa.
- Renda do ano: pessoas × (8 + 2 × nível do bem público), mais bônus (+2/pessoa com a mata em 50% ou mais) ou perda (−4/pessoa enquanto a mata estiver colapsada). Piso de renda: 6 por pessoa, depois de aluguel e imposto.
- Bem público: sobe um nível a cada 12 × número de famílias pontos; 5 níveis (praça, posto de saúde, academia ao ar livre, escola de esportes, centro comunitário).
- Mata: teto de 20 por família, começa em 70%, regenera 20% ao ano (logística). Carga de madeira: −2 na mata, +6 pontos. Replantio: cada 5 pontos devolvem 2. Abaixo de 30% do teto, colapsa; o colapso dura enquanto ela estiver abaixo dos 30% (R10): replantando, ela volta e o −4 acaba.
- Moradia (só a partir do ano 3, quando a regra entra): 1 lote a cada 3 pessoas. Quem não tem paga aluguel (8 no Monopólio, 2 na Prosperidade); o aluguel do ano é dividido entre as famílias com lotes sobrando, na proporção dos lotes que sobram a cada uma. Na Prosperidade, imposto de 1,5 por lote e contribuição de 1 por pessoa vão ao bem público.
- Mercado a partir do ano 4: até 3 lotes livres por ano, lance fechado, lance mínimo 6 + 2 × ano; empate, sorteio.
- Patrimônio = caixa + lotes × (10 + 2 × nível do bem público). É ele que aparece nas fileiras de casas do telão e conta nas metas.
- Herança desigual de propósito: uma família (a cor sai da semente, R19) começa com 50% a mais de caixa e 3 lotes; a última família começa sem lote.
- Decisão da família: mediana das propostas de quem está nela (ninguém decide sozinho; quem não envia mantém a proposta anterior).
- Metas coletivas das duas regras: Monopólio (eficiência) = patrimônio médio de 54 por pessoa e mata acima de 30%; Prosperidade (equidade) = a família mais pobre com pelo menos 70% do patrimônio médio e mata acima de 30%. Votação: maioria simples dos votos enviados; empate mantém a regra atual. A meta do Monopólio aparece desde o ano 1 (exemplo do ano 1 e barra no telão e no celular a cada "Como ficou a vila", `progressoMeta()` em `regras.js`); depois do voto, a barra mostra a meta da regra vigente. (R19: antes 50 e 75%; ver a seção R19.)
- Placar de cada pessoa (só no celular dela, no fechamento) = patrimônio da família ÷ pessoas da família + pontos pessoais (os das cartas). Os pontos pessoais nunca entram no caixa, no patrimônio, nas metas ou no telão.

## Cada regra nova
Nos anos 1 a 4, o telão mostra um exemplo resolvido (`EXEMPLO_DO_ANO` em `vila.js`) e o celular faz uma pergunta de controle; quem erra vê a explicação. Não vale ponto.

## Os acontecimentos
- Todo ano, o telão mostra a desigualdade da renda do ano (por pessoa, depois do aluguel) ao lado da do patrimônio, e a linha do tempo do fechamento tem as duas (R10): a do patrimônio quase não se mexe num ano, porque os lotes já contam; a da renda mostra a regra mordendo.
- Fim do ano 3: a votação da regra (Monopólio × Prosperidade), que vale para os anos 4 e 5, respondida por cada um no próprio lugar, longe da família. Antes, o telão mostra em moedas quanto as famílias sem lote pagaram e quanto as com lote sobrando receberam, e a desigualdade da renda do ano antes e depois do aluguel; na tela do voto, um exemplo resolvido das duas regras e, no celular, uma pergunta de controle (`EXEMPLO_VOTO`).
- R13: as situações de corrupção, honestidade e confiança vêm de um baralho (`js/content/cartas.js`), sorteado por partida pela semente (`sortearCartas()`, chamado no `sortear` do motor), como o impostor do MOSAICO: a mesma semente refaz as mesmas cartas. A proposta vem sempre do sistema. Quem conduz vê as cartas no painel.
- Ano 2, a proposta pequena (fase `pequena`): cada um decide por si; cada "aceito" vale +2 pontos pessoais para quem aceitou e tira 1/n do estrago grande (`estragar()` no motor). A turma inteira aceitando = o estrago da grande. Quatro cartas: fiscal da mata, carga do vizinho (mata), madeira sem nota, taxa da praça (bem público).
- Ano 4, a carta de honestidade ou de confiança (fase `mente`; ligada por padrão, o professor desliga no painel): honestidade = o dado da sorte (o dado do Jogo da Mente), o extrato a mais ou o achado da praça (+3 pessoais para quem fica); confiança = o pedido na estrada, a venda fiado, o sinal adiantado ou a carroça dividida (arrisca 2; cada um encontra uma pessoa diferente, com 1 em 4 de golpe em todas as cartas; quem confiou perde sempre os 2 que arriscou). Depois de responder, o celular pergunta quem mais dá golpe; o telão mostra o total e a chance igual para todos.
- Ano 5, a proposta grande (fase `alvara`, logo depois da abertura e antes das decisões; R14): cada pessoa responde, no próprio lugar, se aceitaria 8 pontos pessoais (método da estratégia); vale a resposta de uma pessoa sorteada, que nunca é revelada. Três cartas: o alvará e o contrato da escola (o bem público perde um nível) e a licença da madeireira (a mata perde 20%). Como os pontos são pessoais e decide uma pessoa só, nenhum caixa de família revela voto de ninguém.
- Microtarefas com retorno (`palpitePct`, `quem`, `prev5` e o palpite do lance): o telão mostra quantos acertaram, com 5 ou mais respostas; o celular mostra o acerto de cada um no lance.
- Saíram da Vila: o boato do corretor (o ano 3 ficava com três novidades) e o módulo "Quem Defende?" (em 2 minutos e sem tempo de acolhimento, o tema fica exposto; ele segue na combinação C4).

## A vila na outra regra
No fim do ano 3, o motor guarda a vila (`snap3`). No fechamento, `contrafactual()` em `regras.js` refaz os anos 4 e 5 na regra que a turma não escolheu, com as mesmas propostas, lances e proposta grande (no bem público ou na mata), e o telão mostra a desigualdade final e se a meta seria batida, avisando que é um "e se".

## Anonimato e cuidado
- Nenhuma escolha individual aparece no telão; agregados só com 5 respostas ou mais.
- O telão não mostra extrato, caixa ou lote com nome ou cor de família (as famílias têm de 3 a 5 pessoas): os lotes aparecem numa cor neutra e o patrimônio por pessoa em moedas de 10 pontos, sem nome; cada família vê o próprio extrato e a própria posição só no celular.
- Nada de engano: o celular diz que o personagem da carta é do jogo e que os pontos valem no placar; o dado é rolado pelo sistema.
- Personagens (fiscal, vizinho, serraria, construtora, madeireira, pessoa na estrada, comprador…) são fictícios e não representam ninguém da sala. Na confiança, a chance de golpe e a perda são iguais em todas as cartas, para nenhum tipo de pessoa parecer mais perigoso.

## O que os testes verificam (`node tests/partidas.mjs`)
15 partidas completas, turmas de 12 a 40, com os mesmos participantes simulados do `/simulador`: chega ao fechamento; 5 anos em sequência; proposta pequena no ano 2, voto no ano 3, carta do ano 4 (desligada numa das partidas) e proposta grande no ano 5 decidida por uma pessoa sorteada, com os 8 pontos pessoais; cartas reproduzíveis pela semente e variando entre partidas (pelo menos 8 diferentes em 15); pequena com os 2 pontos pessoais e o estrago aplicado, no máximo 20% da mata; a turma inteira aceitando a pequena = o estrago da grande; golpe perto de 1 em 4; pergunta de controle antes do voto; a vila na outra regra calculada; desigualdade da renda registrada todo ano e subindo quando o aluguel entra (em pelo menos 12 de 15); barra da meta calculada; mata que volta acima de 30% replantando, com o fim do colapso; sem boato; mercado só a partir do ano 4; aluguel só a partir do ano 3; perguntas de controle respondidas nos anos 1 a 4; lotes do mapa = lotes das famílias; caixa finito; mata entre 0 e o teto; todos numa família; nenhuma renda negativa (piso); progresso coerente em todas as fases. Os resultados variam de partida a partida (os participantes simulados sorteiam). Na simulação em Python (versão r61, com as cartas), com as mesmas regras: 35 a 37,5 min simulados; a desigualdade da renda do ano vai de 0,00 para 0,19 quando o aluguel entra (15 de 15) e, no ano 5, fica em 0,13 no Monopólio e 0,02 na Prosperidade; a do patrimônio fica em 0,11 e 0,10; a troca passa em 6 de 15; 40% aceitam a pequena e 47% aceitariam a grande; a mata colapsa em 7 de 15 (quase sempre no ano 5, com a licença da madeireira) e a vila bate a meta em 6 de 15 (sem o estrago das cartas na mata, seriam 3 colapsos e 9 metas).

## Limites do protótipo
- Os prédios do bem público e a moeda são SVG provisórios, e as cartas usam por ora cópias de ícones 3D do jogo (ver ICONES-PROMPTS.md).
- O som opcional da revelação, previsto no GDD, ainda não está no protótipo.
- Sala real com celulares depende do Firebase.
- Não testado em aparelho físico nem com turma real; a simulação não reproduz emoção, qualidade da conversa e cansaço além do modelo.
- Listado em `bancadas.html` como protótipo privado de ética; não testado com turma real.

## Telão para TV (R12, 13/11/2026)
- Letra base de 1,9% da largura do telão (cerca de 36 px numa TV Full HD); nada essencial abaixo disso. Textos curtos no telão (`telao` em `NOVIDADE_DO_ANO`, `EVENTOS` e `REGRAS_TXT`), texto inteiro no celular.
- Barra de ícones fixa (`barra()` em `telao.js`): ano, regra, mata, bem público, meta e lotes livres; no resultado, o que mudou pisca e mostra +/−. O celular tem a mesma barra, pequena (`miniBarra()` em `aluno.js`).
- "Como ficou a vila" em revelações seguidas (`sequencia()`), dentro dos 30 s da fase (75 s no ano 3): a vila, o aluguel (ano 3), acontecimentos, o dinheiro (fileiras de casas, `fileira()` em `desenho.js`) e a desigualdade.
- As animações partem do tempo já decorrido na fase (`decorrido()`): o telão se redesenha a cada envio sem recomeçar a sequência.
- Exemplo resolvido linha a linha; cronômetro de 45 s na conversa da família (contado pelo CSS); fechamento com uma pergunta por vez (ação `pergunta` no motor, botões no painel do professor).
- Simulador: "Ver do fundo da sala" mostra o telão no tamanho aparente de uma TV de 55" a uns 6 m; o professor automático espera as animações (`duracaoTelao()`).

## Cartas sorteadas e correções dos avaliadores (R13, 14/11/2026)
- Baralho em `js/content/cartas.js` (ver "Os acontecimentos"); etapas `pequena`, `mente` e `alvara` no motor; telão `telaoCarta()`; celular `cartaCelular()`, com dois botões iguais.
- "Como ficou a vila" (`paineisResultado()`): painel da carta do ano com tempo próprio (15 s no ano 2, 20 s no ano 4, 40 s no ano 5, em dois painéis), aluguel numa fileira de moedas, patrimônio por pessoa em moedas de 10 pontos com a marca da meta (`dinheiroPorPessoa()`), desigualdade sem casas, linha do tempo em dois gráficos (`linhaDoTempo()` em `desenho.js`). Quem conduz segura, volta e avança os painéis (ação `painel`); o celular mostra o extrato da família quando começa o último painel (`tempoResultado()`).
- Bônus da mata no exemplo do ano 1; mata em % (exemplo do ano 2 calculado com o teto da vila; celular); famílias sem etiqueta de herança no telão; resultado do voto na abertura do ano 4; palpite da desigualdade no ano 5; cores do mapa como as da barra (30% e 50%); quanto falta replantar no colapso.
- Tamanhos mínimos no telão: texto 1,9% da largura (inclusive as linhas apagadas do exemplo), rótulos 1,6%. Prévia do fundo da sala com 460 px.

## R14 (14/11/2026, após os avaliadores DK e DL)
- Proposta grande antes das decisões do ano 5 (`montarFases()`): o estrago entra antes, a renda do ano é refeita (`rendaDoAno()` no `alvara` do motor) e o telão das decisões abre com o que aconteceu e quanto falta replantar (`bannerGrande()`). O fechamento do ano conta o estrago dela (`s.alvara.antes`). O "e se" (`contrafactual()`) faz o mesmo.
- Meta da Prosperidade em 75% (`VITORIA.pobreSobreMedia`); desigualdade do patrimônio e posição da família por pessoa. Em 60 partidas do protótipo, a meta foi batida em 20 de 37 no Monopólio e 15 de 23 na Prosperidade.
- Lance com o efeito na hora (`efeitoLance()` em `aluno.js`), começando em 0%, e as regras do mercado à vista; painel Mercado com preço e valor do lote.
- Fechamento: perguntas encadeadas com o dado real, linha de apoio por pergunta (`apoioPergunta()`: o "e se" na 2, a carta do ano 4 na 4), um gráfico grande por pergunta (`linhaDoTempo(…, { so })`), "o que guiou" na última; cartas com a forma contraída (`de`), regra com artigo.

## R15 (14/11/2026, após os avaliadores DM e DN)
- Meta do Monopólio em 50 por pessoa (`VITORIA.patrimonioPorPessoa`): com 42, ela já estava batida no voto. Nas 60 partidas do protótipo, o patrimônio médio fica entre 41 e 48 por pessoa no voto e entre 46 e 58 no fim do Monopólio.
- Lance: quem não envia oferece 0% (só o mínimo) e o lance não é herdado do ano anterior (`propor` e `decidir` no motor); os participantes simulados reagem ao efeito mostrado (quem precisa de moradia oferece mais).
- Voltar de quem conduz restaura um retrato do estado guardado a cada avanço (`s.pilha`, até 6 passos): as contas nunca rodam duas vezes.
- `pctL()` em `desenho.js`: perto de 30%, 50% e 75%, uma casa decimal (29,6%).
- Fechamento: pergunta 4 conforme o dado, pergunta 3 com o estrago no bem público (`s.estragoPublico`), "De onde vem" (`teoria()`), gráfico e mapa sem invadir os nomes dos painéis; "prefiro não responder" no quem mais dá golpe.

## R16 (14/11/2026, após os avaliadores DO e DP)
- Estrago das cartas com os números da partida (`textoCarta()` em `content/cartas.js`, marcas `{efeito}` e `{feito}`): "a mata cai de 39% para 19%", "o bem público cai do nível 2 para o 1".
- Pequena e grande sobre a mesma base (quem respondeu); o estrago da pequena continua contado sobre a turma inteira. Pergunta 4 com faixa de "quase o mesmo" (diferença menor que 10 pontos) e duas barras ao lado (`barrasPropostas()`); "o que guiou a turma" ao lado da pergunta 5 (`guiouTurma()`), com Ostrom no "De onde vem".
- Mercado: botão "Não queremos lote este ano" (lance −1 vira `semLote`; vale a maioria da família), teto de moradia + 1 lote por família (`tetoLotes()` em `content/regras.js`) e efeito para até 3 lotes no celular. O painel *Mercado* diz quantas famílias ficaram de fora, sem nomes.
- "Como ficou a vila": cada painel fica pelo menos 10 s; `tempoResultado()` soma os painéis (anos 4 e 5: 40 s, mais a carta).
- Meta do Monopólio com uma casa decimal perto de 50 (`nL()` em `desenho.js`).
- Confiança: cada pessoa recebe uma das 4 situações (`distribuirSituacoes()` e `cartaAno4()`), com as mesmas contas (o pedinte honesto volta para trabalhar: +2); o telão mostra as quatro e, no fim do ano, os golpes de cada situação com os números da turma; "não arriscar não custa nada".
- Etapa nova "Conversa antes do voto" (fase `conversa`, 90 s de relógio, pergunta-guia, pergunta de controle no celular); o voto abre depois. Relógio de 1 min em dupla na pergunta 1 do fechamento.
- Testes novos: conversa logo antes do voto, teto de lotes, as 4 situações na turma, e uma partida com 8 de 20 celulares que nunca respondem (as telas não quebram e quem marca "não queremos lote" não compra).

## R17 (14/11/2026, após os avaliadores DQ e DR)
- Pergunta 4 do fechamento: com o dado, "X% disseram 'acertei'; por acaso, seriam cerca de 17%" (antes, "ficaram com o que não era seu", que contava como desonesto quem acertou por acaso).
- Confiança: porcentagem de golpe por situação só quando cada uma teve 5 ou mais pessoas confiando; senão, só o total da turma contra 1 em 4.
- `textoCarta()` com três tempos (`{efeito}` cai, `{feito}` caiu, `{seria}` cairia); mercado sem venda com o motivo real; rodapé do mercado curto (cabe na Prosperidade).
- Pergunta 3: o saldo da mata em pontos da mata cheia (de quanto a quanto, o que as cargas e as propostas tiraram, o que voltou).
- `vista()` no motor: na carta e no mercado, barra, mapa e celular mostram a vila de antes das decisões (`s.antes`).
- Celular: "só para você" numa tela à parte (`loc.verPessoal`); aviso de tema na entrada (telão e celular).
- Conversa antes do voto com o exemplo resolvido das duas regras; "Conversas curtas" no painel (`s.curto`: 60 s antes do voto, 30 s na família nos anos 4 e 5).
- "Reduzir movimento": a sequência continua sem deslizar (as regras no fim de `style.css`); rótulos do mapa em 24 (cerca de 1,6% da TV).

## R18 (14/11/2026, após os avaliadores DS e DT)
- O mercado vem logo depois da abertura dos anos 4 e 5 (no ano 5, depois da proposta grande), antes das decisões (`montarFases`). Os lances ficam à parte (`s.lances`), para não contarem como proposta; o contrafactual faz o leilão antes de fechar o ano. Simulação: versão 44 (`mercado_antes`), r65.
- Proposta pequena com o estrago sem a mata e o nível de agora (`textoCarta(..., { rel: true })`): "a mata perde 20 pontos (de 100 da mata cheia)".
- Painel *A vila*: a variação é a diferença dos números da barra, e a natureza é o resto (as etiquetas fecham).
- Mapa: nome do nível em até duas linhas (`quebra()`), rótulos em 26.
- "De onde vem" da pergunta 4 conforme a carta (Jiang no dado, Cohn e colegas no achado e no extrato, Berg e colegas na confiança).
- Relógio da dupla começa depois dos 90 s da síntese; "quem conduz abre o voto"; no celular, os controles da proposta aparecem quando acaba a conversa da família (`.surge.trava`), com "Já conversamos" para abrir antes.

## R19 (14/11/2026, após os avaliadores DU e DV)
- Metas recalibradas (`VITORIA`): Monopólio 54 por pessoa, Prosperidade 70%. Com 50 e 75% e o mercado antes das decisões, o Monopólio passava quase sempre e a Prosperidade quase nunca. Em 64 partidas do protótipo: meta inteira do Monopólio em 20 de 34, da Prosperidade em 13 de 30; no voto, o patrimônio médio fica entre 42 e 47 e a mais pobre entre 70% e 90% da média. Simulação: versão 45, r66 (Monopólio 4 de 8, Prosperidade 4 de 7).
- Conversa e voto mostram as duas metas com os números de hoje (`duasMetas()`, `metaHoje()` no telão; o mesmo no celular).
- `fecharAno()`: as cargas nunca tiram mais do que a mata tem (acima disso, cada carga rende e tira a sua parte), e a "natureza" do painel deixa de ser um resto impossível.
- Nomes e cores das famílias embaralhados pela semente (a herança muda de cor); cabeçalho do celular com o caixa de antes das decisões nas cartas; o celular diz o que a família levou no mercado; deixas "voltem às famílias"; "1 família recebeu o piso".
- Telão: referências curtas no "De onde vem", confiança e conversa sem passar da TV, rótulos dos gráficos em F − 1 e do mapa em 26 a 27.

## R20 (14/11/2026, após os avaliadores DW e DX)
- Voto pela vila que a turma quer: pergunta-guia de valores ("a que faz o patrimônio médio crescer ou a que não deixa a família mais pobre para trás?"), as duas metas lado a lado sem o número de hoje (`duasMetas()` no telão, `duasMetasCel()` no celular, na conversa e no voto), barra com "duas metas" nessas duas etapas e a frase "nos testes, cada meta saiu em cerca de metade das partidas". O número de hoje inclinava o voto: no fim do ano 3, a meta de equidade estava batida em quase todas as partidas e a de eficiência em nenhuma.
- `contrafactual()` devolve também o patrimônio médio e a razão da mais pobre.
- "aceitariam" na barra da grande; escala da desigualdade a partir de 0,3; "6 + 2 × o ano"; "metade do que se oferece além do mínimo"; cartões das famílias em ordem alfabética; mata em 0% sem "cai de 0% para 0%"; nome do nível em 27.

## R21 (14/11/2026, após os avaliadores DY e DZ)
- Fechamento no celular: a parte da pessoa no patrimônio da família à vista; os pontos pessoais e o placar só depois de um toque (`loc.verPessoal = "fim"`).
- Rodapé do mercado curto (cabe em 1920×1080 também na Prosperidade, anos 4 e 5), com "Voltem às famílias" no começo no ano 5; as sub-regras ficam no celular.
- Resultado do voto: "X% quiseram trocar; não passou: o Monopólio continua" (ou "a Prosperidade vale").
- Conversa e voto sem a taxa das metas nos testes (ela muda com o tamanho da turma); ano 3 sem a meta em número na barra, no *O dinheiro* e no celular.
- Painel *A vila*: "desceu 21 pontos: de 41% para 20%", etiquetas em pontos; no bem público, contribuições e proposta lado a lado quando uma proposta mexeu nele. No ano 5, "o lote conta só no patrimônio".
- Teste da barra de antes das decisões lendo só o número da mata (antes, falhava às vezes quando outro número da barra coincidia).

## R22 (14/11/2026, após os avaliadores EA e EB)
- Pergunta-guia neutra: "Qual meta vocês querem: patrimônio médio alto ou ninguém muito atrás? Qual regra ajuda mais nisso, e quem ganha e quem paga em cada uma?". A da R20 dizia que o Monopólio "faz o patrimônio médio crescer"; em 96 partidas refeitas na outra regra com as mesmas decisões, a Prosperidade deu patrimônio médio maior em 95 (58,0 contra 54,4), e a meta dela saiu em 55 contra 41.
- "E se" do fechamento com o patrimônio médio na outra regra (`contrafactual()` devolve `pp`).
- Ano 3 inteiro com "duas metas" na barra do telão e do celular.
- Mata em pontos também na pequena e no colapso ("faltam 22 pontos de mata, cerca de 68 pontos do caixa em replantio"); "faltam 2 lotes"; "30% ou mais" em todos os textos.
- Pergunta 5 do fechamento em barras com porcentagem; painel da honestidade do ano 4 com a proposta pequena ao lado; "A situação é do jogo" nas cartas do ano 4.
- Relógio da aula no painel de quem conduz, com o plano (anos fecham perto de 8, 15, 24, 31 e 37 min) e o aviso de atraso.
- Participantes simulados no teto de lotes não dão lance (como o celular real).

## R23 (14/11/2026, após os avaliadores EC e ED)
- Telão das decisões do ano 5: com o aviso da proposta grande, o mapa (46% da largura) e o relógio (11%) ficam menores, e a frase do mercado vira "A meta já desconta os lances do mercado." Antes, com a grande aceita, a frase passava da TV (até 1.138 px em 1.080). O aviso da mata diz "faltam N pontos (cerca de M de replantio)".
- Lance da família pela mediana de **todos** os membros (`lanceDaFamilia()` em `content/regras.js`): quem não envia conta 0% e "quer lote", como na simulação. Antes, só quem enviou contava (uma pessoa com 60% fazia a família pagar 74 por um lote de 12). O celular e o telão do mercado dizem isso; teste novo em `tests/partidas.mjs`.
- Voto, fechamento e regras sem os rótulos "eficiência" e "equidade" (diziam que só o Monopólio é eficiente, e a Prosperidade dá patrimônio médio maior em 95 de 96 partidas pareadas).
- Ano 3: o painel *O dinheiro* mostra só as moedas, sem o número de cada família (dava para fazer a conta da meta de equidade antes do voto).
- Confiança: o palpite "em qual situação vai haver mais golpe?" tem as quatro situações como opções (antes, tipos de gente, como "quem pede ajuda na rua").
- Pergunta de controle do ano 4 sobre o preço pago (14 + 10 = 24; na Prosperidade, 19).
- Celular nas decisões dos anos 4 e 5: "ficou fora do mercado" (no teto ou por escolha) separado de "não levou lote"; o cartão da meta diz "Média da vila por pessoa".
- Relógio da aula: o fechamento vai dos 37 aos 45 min; a aula acaba perto dos 47.

## R24 (14/11/2026, após os avaliadores EE e EF)
- "E se" da pergunta 2 com uma casa decimal perto da meta (`nL`), como a barra e o painel: "53,6", não "54" com "meta não batida".
- Mapa menor do ano 5 (`mapaVila(st, { menor: true })`): rótulos em 29 unidades, 1,62% da TV (a R23 os deixara em 1,51%).
- Plano de tempo: o fechamento vai dos 37 aos 47 min (síntese de 1,5 min + 8,5 min de perguntas); sobram cerca de 3 min.
- Pergunta 4: "quase o mesmo" só com menos de 5 pontos de diferença (antes, 10).
- Roteiro do cenário profissional (Complexo Esportivo do Bairro) no painel de quem conduz, na entrada e na pergunta 5.
- Textos: "1 lote"/"N lotes" em vez de "lote(s)"; "Imposto ao bem público (lotes e pessoas)" no extrato; relógio da dupla com rótulo próprio.
- Painel *A vila*: com cinco linhas ou mais (colapso, previsão, proposta no bem público), o mapa fica menor e o texto ganha largura (antes, a última linha era cortada).
- "E se" diz "não batida (mata abaixo de 30%)" quando é a mata que derruba a meta na outra regra.
- Rodapé das barras (pergunta 4 e honestidade do ano 4) em 1,9% da TV.
- Plano de tempo medido na simulação (× 1,25): anos fecham perto de 9, 14, 22, 28 e 34 min; fechamento dos 34 aos 47. Desligar a carta do ano 4 economiza cerca de 1 min (0,85 simulado).
- O Avançar de quem conduz acende quando todos enviaram ("Todos enviaram: avançar"); a simulação supõe o avanço uns 5 s depois do último envio.
- Confiança no celular: "Cada pessoa recebeu uma das 4 situações do telão, sorteada."

## R25 (14/11/2026, após os avaliadores EG e EH)
- `estragar()` (engine) conta só os pontos que existiam no bem público: no nível 0, com 20 pontos juntos, a proposta tira 20, não 60. O `contrafactual()` e a simulação (`vila_regras.py`) fazem o mesmo na proposta grande. Teste novo.
- A mata não passa do teto (`fecharAno()` e simulação). A simulação r67 dá os mesmos números da r66 (os participantes simulados nunca passam de 70%). Teste novo.
- Painel *A vila* e pergunta 3: mata com uma casa decimal perto de 30%, 50% e 70% (como a barra); a variação é a diferença dos números mostrados.
- "Falta 1 ponto" no singular (aviso do ano 5 e painel *A vila*).
- "E se": o motivo de cada meta não batida (mata, a família mais pobre abaixo de 70% ou o patrimônio abaixo de 54).
- Pergunta 3: o bem público em pontos de contribuição, com o tamanho de um nível; "colapsou e voltou" só quando o gráfico mostra o colapso (senão, "uma proposta a derrubou abaixo de 30% no meio do ano").
- Resultado do voto do ano 4 numa linha ("Não passou: fica o Monopólio."), e o exemplo do ano 4 cabe no cartão.
- Ícone do toco provisório novo (o anterior parecia um sino), guardado o anterior como `toco_SUBSTITUIDO_2026-11-14.webp`.

## R26 (14/11/2026, após os avaliadores EI e EJ)
- Previsão da mata do ano 5 conferida contra a mata que a turma via ao prever (já depois da proposta grande), não contra a de antes dela (`fx.mataPrev`).
- Proposta pequena com menos de 5 respostas: o estrago somado também fica guardado (o painel da carta, as etiquetas do painel *A vila* e a pergunta 3 não o mostram separado, porque entregaria quantos aceitaram).
- "Se a turma inteira aceitasse" no texto da carta, em pontos da mata cheia (antes, "de 60% para 40%", uma mata que nenhuma tela mostrava).
- Mata cheia: a etiqueta diz "mata cheia: o que passou de 100% não conta" no lugar de uma natureza negativa; o celular avisa no replantio quando a mata passa de 90%.
- Extrato da família começa pelo caixa de antes das decisões, e as linhas fecham com o caixa mostrado.
- Simulação: o estrago real no bem público também no ramo da proposta grande antes das decisões (o que a r67 usa); a r67 refeita dá os mesmos números.
- Carta da pequena no bem público: sem nível, "perde tudo o que juntou para o primeiro nível"; sem o nível conhecido (a carta vem antes da revelação), o texto diz os dois casos. O "% do estrago de uma grande" some quando o estrago foi só o que a vila juntava.
- Aviso do ano 5: com a grande no bem público no nível 0, "a renda deste ano não muda" (antes, "já conta na renda").
- Etiquetas do bem público na mesma unidade (níveis ou pontos) e com plural.
- Perto de 30%, 50%, 70% e da meta, um número que não chegou ao limiar aparece com uma casa decimal para baixo (29,96% → "29,9%"; 53,97 → "53,9").
- Confiança: a chance de golpe só aparece no fim do ano (a tela de antes não diz mais "1 em 4").

## R27 (14/11/2026, após os avaliadores EK e EL)
- Tela da confiança: "no fim do ano, o telão mostra quantos golpes a turma sofreu e, se cada situação tiver 5 ou mais pessoas confiando, quantos houve em cada uma" (antes, prometia o número por situação sem a condição, que se cumpre em cerca de 7% das partidas).
- `efeitoCarta()` com `perdido`: a grande no nível 0 sem nada juntado diz "ainda não tinha pontos juntados, e nada se perdeu"; o aviso do ano 5 diz só "a renda deste ano não muda".
- Palpite do lance vencedor conferido pelo número arredondado que o telão mostra (20,3 aparece como 20 e conta como "até 20").
- Pergunta 4: "quase o mesmo" com menos de 5 pontos ou até uma pessoa de diferença na base menor; com 100% de aceite, "(todos: o estrago inteiro de uma grande)".
- Mercado: "Quem já levou um lote oferece, no próximo, metade da porcentagem, sobre o caixa que sobrou" (como o motor e a simulação fazem).
- Projeção das cargas no celular limitada à madeira que existe, com aviso quando a mata está quase no fim.
- Extrato: `linhasExtrato()` mantém o caixa de antes e a renda como já apareceram e põe o arredondamento nas outras linhas; a soma sempre fecha.

## R28 (14/11/2026, pedido do professor; a R27 passou na 72ª rodada, com mínima 4,5)
- Proposta pequena em duas falas: `distribuirFalas()` e `cartaPequena()` em `content/cartas.js` (metade da turma lê "presente em troca de", metade às claras; mesmos pontos, estrago e título). Cada carta pequena tem `presente: { texto, sim, nao }`.
- O telão da proposta pequena mostra só o título e a regra (o texto fica no celular, para não entregar a fala).
- Revelação: painel da carta com a explicação das duas falas, o carimbo vermelho "Corrupção" (`.carimbo`, com animação e versão sem movimento) e as barras de cada fala quando cada uma teve 5 ou mais respostas. Carimbo também na grande (ano 5) e na pergunta 4 ("As duas eram corrupção"); as duas falas entram na linha de apoio da pergunta 4.
- Celular: quanto falta para o próximo nível do bem público, e aviso no nível máximo; por que a renda do ano 5 mudou depois da proposta grande.
- Confiança: "com 5 ou mais pessoas confiando, o telão mostra quantos golpes a turma sofreu; com 5 ou mais em cada situação, também por situação".
- Pergunta 1: "a desigualdade subiu pouco" para subidas pequenas; extrato sem "−-0"; aviso da grande no nível 0 sem repetir a carta.

## R29 (14/11/2026, após a 73ª rodada, aprovada; ajustes pedidos pelo professor)
- Fala "presente" nas cartas em que você paga: quem propõe continua pedindo ("o fiscal da mata pede um presente de 1 ponto seu, em troca de fazer vista grossa"), como no "cobra"; a comparação das falas não mistura mais a palavra com a iniciativa.
- `carimbo: "Sonegação"` em *A madeira sem nota* (venda sem nota é sonegação); na pergunta 4, o carimbo vira "Sonegação e corrupção" quando a pequena foi essa.
- Painel da pequena: "o carimbo vai na proposta, não em quem aceitou"; aviso de acaso com até uma pessoa de diferença entre as falas (`falasPequena().acaso`); 25 s.
- Pergunta 4: "A grande veio depois do carimbo do ano 2: a turma já sabia o nome." Com as falas, a linha de apoio fica com dois assuntos (sai a carta do ano 4, que teve o seu painel).
- Mercado do ano 5 com a grande aceita: cartão compacto e o aviso "a barra já conta o estrago".
- Palpites "de quem responder"; queda de nível pela pequena explicada; tela da confiança mais curta; barra de ícones em 2,15% e exemplos compactos em 1,95%.

## R30 (14/11/2026, após os avaliadores EQ e ER; a 74ª rodada não passou, mínima 4,25)
- `fecharAno`: no nível máximo do bem público, o acumulado zera (o que entra além não fica guardado; o celular diz "não sobe mais o bem público nem fica guardado"). Assim, a proposta grande no bem público derruba mesmo o nível 5 para o 4, como a carta e a revelação dizem; antes, a sobra guardada absorvia o estrago. Na simulação, `vila_sobra_some` (versão 46, r68).
- `falasPequena`: a diferença entre as falas só vira pista de efeito da palavra quando passa de duas vezes o erro do sorteio (proporção conjunta); abaixo disso, "com tão poucas pessoas, diferença assim é comum por acaso"; com o mesmo resultado, "mesmo resultado nas duas falas" (`igual`).
- Botões das duas falas com o mesmo ato: *A madeira sem nota* "Aceitar os 2 e vender sem nota" / "Aceitar o presente e vender sem nota"; *A taxa da praça* "Dar o presente ao funcionário".
- Painel da pequena: carimbo `.md` (2,8%), coluna com `justify-content: safe center` (o alto nunca sai cortado), colunas .85/1,15, textos mais curtos; "Com a turma inteira…" sem repetir "o estrago de uma grande". `carimbo(txt, cls)` recebe a classe (a pergunta 4 usa `pq`).
- Pergunta 4: o aviso do carimbo do ano 2 aparece em todos os casos; o "De onde vem" só cita a teoria do ano 4 quando a carta aparece na linha de apoio.
- Confiança: "No fim do ano, o telão mostra os golpes onde houver 5 ou mais confiando" (a tela termina com folga).
- Mercado de lotes: mapa menor (`lado compacto`), lotes e lance mínimo num cartão só e as regras numa lista (`.regras-lote`).
- Medição: os scripts conferem também o que sai por cima ou por baixo de uma caixa que recorta (o carimbo cortado não aparecia na varredura da R29).

## R31 (14/11/2026, após os avaliadores ES e ET; a 75ª rodada não passou, mínima 4,25)
- Botões das cartas em `.escolha` (grade de duas colunas, `align-items: stretch`): as duas respostas com a mesma largura e a mesma altura em qualquer celular (antes, `.row` centrava na vertical, e o botão com texto maior ficava mais alto). Vale também para "Acertei / Não acertei" do dado.
- Proposta grande: "sem resposta, vale não" no telão e no celular (o motor já fazia assim).
- Pequena e grande no celular: "o telão mostra só o total da turma (se todos fizerem o mesmo, o total diz isso)".
- Pergunta 4: `acasoPG` compara, entre quem respondeu as duas, quem aceitou a pequena e recusaria a grande e quem fez o contrário; diferença até duas vezes a raiz da soma é "do tamanho que o acaso dá". Resultado igual: "o mesmo. Por que o tamanho da proposta não mudou a resposta?".
- "E se" (`motivosMeta`): todos os motivos de a meta não ser batida. Pergunta 2: "pela meta de cada regra".
- `efeitoCarta(…, { juntado })`: no nível 0 sem pontos juntados, a carta diz que o bem público "não tem o que perder agora".
- Confiança: "No fim do ano: os golpes da turma (com 5 ou mais confiando) e, se cada situação tiver 5 ou mais, os de cada uma."

## R32 (14/11/2026, ícones novos da pasta Cell, escolhidos pelo professor)
- `moeda.webp` (moeda dourada) no lugar de `moeda.svg`; `mercado-lotes.webp` (barraca e lotes) no lugar de `lote-sobrado.webp`; `lote-alfinete.webp` (piso de lotes com alfinete) no lugar de `lote-venda.webp`, no mapa, na barra de cima, no painel do mercado e na página inicial. Os anteriores ficaram com o sufixo `_SUBSTITUIDO_2026-11-14`.
- Mapa: `PREDIO_3D` põe a escola (nível 4) e a casa com sino (nível 5) nas vagas do bem público, com as paredes em creme; os níveis 1 a 3 seguem desenhados até os ícones chegarem (prompts em `ICONES-PROMPTS.md`).
- `moradiaDe(f)` e `iconeFamilia(f, tam, { moradia: true })`: só no cabeçalho do celular da família, a casa mostra a moradia de agora (cabana, casa, sobrado, geminadas térreas, sobrado com anexo, geminadas). O telão, a tela de achar a família e o painel de quem conduz seguem com a mesma casa para todas.

## R33 (14/11/2026, após os avaliadores EW e EX; a 77ª rodada não passou, mínima 4,0)
- `falasPequena`: as falas só aparecem com 10 ou mais respostas em cada uma e as duas entre 10% e 90% (sem incluir); sem faixas (R32 punha os extremos em faixa, mas o total exato da turma e o número da outra fala refaziam a conta). Escondida, a comparação diz só que aparece "com 10 ou mais respostas em cada uma e nenhuma perto de todos ou de ninguém".
- Moradia (`iconeFamilia(f, 48, { moradia: true })`) só nas telas do mercado de lotes, que a família olha junta; o cabeçalho volta à casa igual para todas.
- Voto: `.opcoes-iguais` põe "Manter" e "Trocar" lado a lado, com a mesma largura e altura, logo depois da regra; a conferência vem embaixo.
- Avisos do celular mais curtos (pequena, grande e honestidade).
- Ícones: `meta.webp` (alvo com dardo, do professor), `sobrado.webp` no cinza da casa neutra, `cedula.webp` no achado da praça, moeda na taxa da praça; os anteriores com `_SUBSTITUIDO_2026-11-14`. Recortes refeitos (lotes à venda, mercado, cabana, sobrado e geminadas térreas) com a caixa medida só no que é opaco.
- Textos de casos raros: "a barra já conta o estrago" só com estrago (`estragoReal`); "Quem pagou a conta?" só quando a mata caiu, colapsou ou perdeu pontos para propostas; mercado: "a família ganha ou perde a diferença".
- Simulação: versão 47 (`vila_leitura`), com tempo de leitura nas cartas do celular (r69).

## R34 (14/11/2026, pedido do professor depois da 78ª rodada, aprovada: "faça tudo")
- Proposta grande em duas falas: `GRANDES[].presente` (texto e botões), `cartaComFala(st, id, cid)` (a pequena usa a mesma função) e a mesma fala sorteada no ano 2 para cada pessoa. O telão da grande (fase `alvara`) não mostra mais o texto: título, regra e o estrago com os números da partida. `falasGrande()`/`linhaFalasGrande()`: no painel da grande do ano 5, quantos aceitariam em cada fala, pelas regras da pequena (`falasDe`).
- Botões da grande com o mesmo ato nas duas falas ("Aceitaria os 8 e assinaria" / "Aceitaria o presente e assinaria").
- `doisBotoes()`: a ordem dos dois botões de cada carta (e do dado) é sorteada por pessoa, fixa para ela.
- Cabeçalho do celular sem o caixa no voto e na proposta grande.
- Com menos de 5 respostas na pequena, "natureza e proposta" (painel *A vila*) e a frase da pergunta 3 não dependem de alguém ter aceitado; o que a pequena tirou do bem público fica guardado.
- `carimbo(txt, cls, chave)`: bate uma vez em cada lugar (`.parado` nos redesenhos); na pergunta 4, `.pq` numa linha só e `.longo` para "Sonegação e corrupção".
- Relógio de quem conduz (`PLANO_FIM_ANO` 9, 14, 22, 29, 35; fechamento dos 35 aos 47,5) e página inicial ("cerca de 46 a 48 minutos") pela simulação r69.
- Carta do dado: "O dado da sorte" (antes "O troco do mercado"). Confiança: *O pedido na estrada* com a moeda e *A venda fiado* com a cédula.
- Carta da pequena no bem público: "perde um nível inteiro (12 pontos por família) ou, se ainda não tiver nível, o que juntou".

## R35 (14/11/2026, pedido do professor depois da 79ª rodada, aprovada: o lixo, como carta, com os ajustes dos avaliadores FA e FB)
- Cartas de lixo, sem mecânica nova: *O entulho na beira da mata* (`PEQUENAS`, id `entulho`, alvo mata) e *O aterro sem licença* (`GRANDES`, id `aterro`, alvo mata), as duas com as duas falas. O sorteio passa a 5 pequenas (3 na mata) e 4 grandes (2 e 2). Ícones provisórios (`toco` e `alvara`), com prompts em `ICONES-PROMPTS.md` (itens 35 e 36).
- Grandes às claras falando com "você" (como o "presente"): "para você aprovar/assinar", "te oferece".
- Ícones provisórios das grandes distintos: madeireira com `toco`, escola com `publico-4-escola`.
- Com menos de 5 respostas, a pequena não vale para ninguém (`s.pequena.valeu`; nem +2, nem estrago): o telão diz isso, e o celular avisa antes. Nada no telão depende das respostas.
- Voto: a ordem das duas opções também é sorteada por pessoa (`trocaOrdem("voto")`).
- Contador da grande no painel de quem conduz: "responderam" (é resposta secreta, não voto).
- Relógio de quem conduz: conta desde a entrada do primeiro aluno (como o plano), aparece também na entrada e no fechamento, e a sobra diz o pior caso ("de 1,5 a 2,5 min").
- Testes da R35 em `tests/partidas.mjs` (pequena com 4 e 5 respostas, cartas de lixo no sorteio, "você" nas grandes, ordem do voto).

## R36 (14/11/2026, após os avaliadores FC e FD; a 80ª rodada não passou, mínima 4,0)
- Celular: com a pequena sem valer (menos de 5 respostas), a tela "Só para você" diz que a proposta não valeu, sem o "+2" (`st.pequena.valeu`).
- Pergunta de controle do ano 4 na regra que vale (`EXEMPLO_DO_ANO[4].prosperidade`).
- Painel da pequena: o estrago "conta quem não respondeu como recusa" quando faltou resposta; pergunta 4: "quase o mesmo" só com menos de 5 pontos de diferença.
- Mercado: `progresso()` conta só quem pode dar lance (sem as famílias no teto de lotes); no celular, as regras ficam atrás do botão "Ver as regras do mercado" (`loc.regrasMerc`, `.regras-cel`).
- Painel de quem conduz: rodapé por etapa (`RODAPE_ETAPA`); plano do relógio 9, 14, 22, 29, 35,5 e fechamento até 48 (simulação r71, 315 partidas); com 30 ou mais na entrada, sugere as conversas curtas.
- Sorteio: com o entulho na pequena, o aterro não sai na grande. Carta do entulho: "cada pessoa que aceita deixa mais entulho na mata de todos".
- Página inicial e README: "cerca de 47 a 49 minutos".
- Testes da R36 em `tests/partidas.mjs`.

## R37 (14/11/2026, após os avaliadores FE e FF; a 81ª rodada não passou, mínima 4,0)
- Painel da pequena: a base do estrago ("o estrago conta como recusa quem não respondeu") num rodapé, colunas iguais (1fr 1fr) e letra de 1,95cqw no texto longo; medido com 10% e 20% sem responder (cerca de 4.800 telas, nenhum corte; a versão R36 cortava 13 em 912).
- Extrato do celular: `linhasAbertura(r)` faz as linhas da abertura somarem a renda do ano (linha "Renda do ano"); `linhasExtrato` só arredonda as linhas com fração (as cargas inteiras ficam inteiras); `sinal()` sem "−0".
- Botões pequenos do celular com 44 px (`.phone .btn.sm`).
- Relógio: fechamento explicado (10 min de roteiro, uns 12,5 de sala) e sugestão das conversas curtas na entrada com 20 ou mais.
- Pergunta 4: "a diferença é de uma pessoa ou menos, o que não conta como mudança" (sem "com tão poucas respostas").
- Testes da R37 (linhas da abertura e do fim do ano).

## R38 (14/11/2026, pedido do professor: começar com 2 jogadores; modo de teste, ainda sem rodada de avaliação)
- Modo vizinhos: de 2 a 11 pessoas, a vila se completa com vizinhos automáticos até ter pelo menos 4 famílias e 12 participantes (`planoVila(n)`, `MIN_PESSOAS = 2`; com 12 ou mais, nada muda).
- Até 8 pessoas, cada uma chefia uma família diferente, com 2 parentes automáticos (`alunos[id].auto`, `.parente`). O motor copia para os parentes a proposta, o lance e o voto de quem chefia (`ACOES_DA_FAMILIA`); nas cartas, nos palpites e nas perguntas de controle, cada automático responde por si. As famílias que faltam são inteiras automáticas (`fams[id].automatica`) e jogam como os participantes simulados (`passoAuto` em `js/bots.js`).
- De 9 a 11, as pessoas formam famílias de 3 ou 4, como antes, e uma família automática completa a vila.
- As famílias com gente saem em posições sorteadas: a herança e a família sem lote podem cair em gente ou em automáticas.
- Telas: o telão diz "com vizinhos automáticos" no topo; com uma pessoa por família, "Pensem na proposta" (decisões) e "Conversem entre vocês" (antes do voto). No celular: "você chefia esta família", "Já pensei: abrir minha proposta", "os parentes votam como você" e, nos avisos das cartas, que os totais somam pessoas e vizinhos automáticos.
- /simulador: a turma vai de 2 a 40; os automáticos não têm celular na tela e jogam sempre (na sala real, quem os roda é o aparelho de quem conduz). O painel de quem conduz mostra quantos vizinhos automáticos completam a vila e marca as famílias automáticas.
- Testes da R38: 2, 3, 5, 8, 9 e 11 pessoas (famílias, participantes, partida até o fechamento, parentes copiando proposta e voto, aviso no telão).
- Ainda não medido: o tempo de uma partida de 2 (as etapas seguem os relógios da aula) e o efeito de os automáticos dominarem os totais e o voto.

## Toque e profundidade (14/11/2026)
- Auditoria de todos os elementos clicáveis (celular, professor, simulador e página inicial): botões, opções, cartas e verbetes já tinham volume e afundam no clique.
- **Slider** (bem público, replantio e lance): o redesenho do celular recriava o slider no meio do arrasto, e o arrasto parava depois do primeiro passo (no PC e no toque). Agora o redesenho espera o dedo sair e só o número ao lado acompanha (`js/ui.js`, `data-eco`). O slider ganhou trilho afundado, parte preenchida e botão 3D que afunda ao arrastar, com 32 px no celular.
- **iPhone**: o Safari só aplica o `:active` com um ouvinte de toque na página; sem ele, nenhum botão afundava ao toque. Entrou o ouvinte em `js/ui.js` e `ontouchstart` na página inicial; o realce cinza do toque saiu e o brilho de hover ficou só para mouse (no iPhone ele grudava depois do toque).


## Teoria dos jogos (implementado 08/12)
No fechamento do telão:
- Tragédia dos comuns (mata).
- Free-rider no bem público.
- Votação como escolha de regra (Monopólio vs. Prosperidade).
- Honestidade como jogo de informação (cartas).
- Equilíbrio contrafactual.

## Revisão para a Dragon Games (21/12/2026)
Objetivo: a Vila passa a ser jogo (não aula de ética). Regras da economia inalteradas.
- **Fim de partida** (celular e telão): título da vila, 8 selos coletivos, estilo de jogo e selos pessoais (só no celular da pessoa), placar da família ano a ano, bloco "Na vida real" (3 frases do dia a dia, sem nome de teoria). Código: `js/content/selos.js`.
- **Conversa final** (as 5 perguntas) virou opção do Mestre (`st.conversaFinal`, padrão desligada). A teoria (Gini, Nash, autores) saiu da tela do aluno; segue só nesta documentação e em `js/views/telao.js` (função `teoria`, hoje sem uso na tela).
- **Vocabulário**: "corrupção", "sonegação" e "honestidade" viraram "atalho" na tela do aluno e do telão.
- **Missão do ano** (`NOVIDADE_DO_ANO[ano].missao`) e **marca na vila** (escolha de identidade nos anos 1 e 2, sem efeito em regra; selo "Palavra cumprida").
- **Sem telão** (`st.semTelao`, botão no painel do Mestre): o celular traz o exemplo do ano, a vila e o exemplo do voto; as frases de "olhe o telão" são trocadas em `renderAluno`.
- **Criador da sala joga** (botão flutuante "Mestre", como no Mosaico Card).
- **Figurinha**: 40 emojis sem 🐸 (`js/content/emojis.js`), escolha na entrada, apagada para quem já foi escolhido; o estado público traz `alunos[id].emoji`.
- **Escalas** (ESCALAS_AVALIACAO_JOGOS.md): conferência técnica passa (15 partidas, varredura de 420 telas sem jargão, entrada no navegador, partida completa no simulador nos três modos). GAMS do conteúdo 4,5 (autoavaliação; falta turma real).
- **Não coberto**: Firebase e Google reais, iPhone, modo "só telão" da entrada padrão, expulsão sem volta.
