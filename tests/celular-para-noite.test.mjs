/* Ponte Celular (Manhã) → Noite (Captura): contrato, handoff rico e economia v1. */
import { prepararPonte } from './carro-forte-ensaio.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  PERGUNTAS_VALIDAS,
  FROM_CELULAR,
  COLECAO_CELULAR,
  COLECAO_NOITE,
  HANDOFF_VERSION,
  ECONOMIA_STANDALONE,
  ECONOMIA_PONTE_SEM_FECHO,
  normalizeSala,
  normalizePergunta,
  parseHandoffSearch,
  buildNoiteHandoffUrl,
  noiteSeedPartida,
  celularPonteFields,
  buildHandoffPayload,
  normalizeHandoff,
  normalizeFecho,
  deriveNoiteEconomy,
  continuityBannerText,
  handoffStorageKey,
  MANHA_PARA_CAPTURA,
  CAPTURA_ROTULOS,
  CUSTOS_CAPTURA,
  mapFragmentosManhaParaCaptura,
  seedCapturaDeck,
} from '../jogos/a-manha-do-carro-forte/a-mesa/celular-para-noite-contrato.mjs';

const ler = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('normaliza sala e pergunta do contrato', () => {
  assert.equal(normalizeSala('ab23cd'), 'AB23CD');
  assert.equal(normalizeSala('curto'), '');
  assert.equal(normalizeSala('ABCDEFG'), '');
  assert.equal(normalizePergunta('Peso'), 'peso');
  assert.equal(normalizePergunta('nope'), '');
  assert.deepEqual([...PERGUNTAS_VALIDAS], ['peso', 'janela', 'roubo', 'antes', 'quem', 'proteger']);
});

test('parseHandoffSearch lê from=celular, sala e pergunta', () => {
  const a = parseHandoffSearch('?from=celular&sala=4CHRML&pergunta=janela');
  assert.equal(a.fromCelular, true);
  assert.equal(a.sala, '4CHRML');
  assert.equal(a.pergunta, 'janela');
  const b = parseHandoffSearch('sala=xx&from=outro');
  assert.equal(b.fromCelular, false);
  assert.equal(b.sala, '');
});

test('buildNoiteHandoffUrl monta deep link estável (sem payload rico na URL)', () => {
  assert.equal(
    buildNoiteHandoffUrl({ sala: '4chrml', pergunta: 'peso' }),
    '../a-noite/?from=celular&sala=4CHRML&pergunta=peso',
  );
  assert.equal(
    buildNoiteHandoffUrl({ fromCelular: true, pergunta: 'roubo' }),
    '../a-noite/?from=celular&pergunta=roubo',
  );
  assert.equal(FROM_CELULAR, 'celular');
  assert.ok(!buildNoiteHandoffUrl({ sala: '4CHRML', pergunta: 'peso' }).includes('fecho'));
});

test('schema do handoff v1: fecho, hipótese, fragmentos e nomes', () => {
  const h = buildHandoffPayload({
    pergunta: 'peso',
    sala: '4chrml',
    jogadores: 4,
    nomes: ['Ana', '', 'Bruno'],
    fecho: { total: 72, campos: 36, hipotese: 15, relacoes: 10, leitura: 6, sensorial: 5, revisao: 0, acertos: 4 },
    hipoteseFinal: 'h10',
    hipoteseProv: 'H3',
    fragmentosRevelados: ['f01', 'F01', 'F12', 'xx', 'F99'],
  });
  assert.equal(h.v, HANDOFF_VERSION);
  assert.equal(h.from, 'celular');
  assert.equal(h.sala, '4CHRML');
  assert.equal(h.pergunta, 'peso');
  assert.equal(h.jogadores, 4);
  assert.deepEqual(h.nomes, ['Ana', 'Bruno']);
  assert.equal(h.hipoteseFinal, 'H10');
  assert.equal(h.hipoteseProv, 'H3');
  assert.deepEqual(h.fragmentosRevelados, ['F01', 'F12', 'F99']);
  assert.equal(h.fecho.total, 72);
  assert.equal(normalizeFecho(null), null);
  assert.equal(normalizeFecho({ total: 'x' }), null);
  assert.equal(normalizeHandoff({ pergunta: 'nope' }), null);
  assert.throws(() => buildHandoffPayload({ pergunta: 'x' }));
});

test('normalizeFecho aceita total no teto 100', () => {
  assert.equal(normalizeFecho({ total: 100 }).total, 100);
  assert.equal(normalizeFecho({ total: 0 }).total, 0);
  assert.equal(normalizeFecho({ total: 150 }).total, 100);
});

test('economia v1.1: herda do fecho quando from=celular; standalone intacto', () => {
  assert.deepEqual(deriveNoiteEconomy(null), {
    coins: 12,
    handSize: 3,
    source: 'standalone',
    rule: 'standalone-experimental-12/3',
  });
  assert.equal(ECONOMIA_STANDALONE.coins, 12);
  assert.equal(ECONOMIA_PONTE_SEM_FECHO.coins, 10);
  assert.equal(CUSTOS_CAPTURA.arriscar, 3);
  assert.equal(CUSTOS_CAPTURA.capturar, 2);
  assert.equal(CUSTOS_CAPTURA.comprar, 4);
  /* Piso 9 = falha(3)+compra(4)+captura(2); Arriscar devolve no acerto. */
  assert.equal(CUSTOS_CAPTURA.arriscar + CUSTOS_CAPTURA.comprar + CUSTOS_CAPTURA.capturar, 9);

  const semFecho = deriveNoiteEconomy(
    buildHandoffPayload({ pergunta: 'janela', sala: 'ABCDEF' }),
    { fromCelular: true },
  );
  assert.equal(semFecho.coins, 10);
  assert.equal(semFecho.handSize, 3);
  assert.equal(semFecho.source, 'celular-sem-fecho');

  const baixo = deriveNoiteEconomy(
    buildHandoffPayload({ pergunta: 'peso', fecho: { total: 20 } }),
  );
  assert.equal(baixo.coins, 9); // 9 + floor(20/25)=9
  assert.equal(baixo.handSize, 2);

  const medio = deriveNoiteEconomy(
    buildHandoffPayload({ pergunta: 'peso', fecho: { total: 50 } }),
  );
  assert.equal(medio.coins, 11); // 9+2
  assert.equal(medio.handSize, 3);

  const alto = deriveNoiteEconomy(
    buildHandoffPayload({ pergunta: 'peso', fecho: { total: 100 } }),
  );
  assert.equal(alto.coins, 13); // 9+4
  assert.equal(alto.handSize, 3);
  assert.equal(alto.source, 'celular-fecho');
  assert.match(alto.rule, /v1\.1/);
});

test('noiteSeedPartida e marcador da Manhã incluem handoff', () => {
  const seed = noiteSeedPartida({
    pergunta: 'antes',
    jogadores: 5,
    handoff: {
      pergunta: 'antes',
      fecho: { total: 60 },
      hipoteseFinal: 'H9',
      fragmentosRevelados: ['F03'],
    },
  });
  assert.equal(seed.pergunta, 'antes');
  assert.equal(seed.origem, 'celular');
  assert.equal(seed.continuidade.from, 'celular');
  assert.equal(seed.continuidade.fechoTotal, 60);
  assert.equal(seed.continuidade.hipoteseFinal, 'H9');
  assert.equal(seed.handoff.fecho.total, 60);
  assert.equal(seed.jogadores, 5);

  assert.throws(() => noiteSeedPartida({ pergunta: 'x' }));
  const marcador = celularPonteFields({
    pergunta: 'quem',
    handoff: { pergunta: 'quem', fecho: { total: 40 } },
  });
  assert.equal(marcador.pergunta, 'quem');
  assert.equal(marcador.alvo, COLECAO_NOITE);
  assert.equal(marcador.fechoTotal, 40);
  assert.equal(marcador.handoffV, 1);
  assert.equal(COLECAO_CELULAR, 'mosaico');
  assert.equal(COLECAO_NOITE, 'noite');
});

test('banner de continuidade resume pergunta + fecho + economia', () => {
  const h = buildHandoffPayload({
    pergunta: 'roubo',
    sala: 'ZZZZZZ',
    fecho: { total: 55 },
    hipoteseFinal: 'H10',
  });
  const txt = continuityBannerText(h);
  assert.match(txt, /Continuação da manhã/);
  assert.match(txt, /ZZZZZZ/);
  assert.match(txt, /roubo/);
  assert.match(txt, /55\/100/);
  assert.match(txt, /H10/);
  assert.match(txt, /moedas/);
  const comFrag = continuityBannerText(
    buildHandoffPayload({
      pergunta: 'peso',
      fragmentosRevelados: ['F09', 'F01'],
      fecho: { total: 40 },
    }),
  );
  assert.match(comFrag, /prioriza/);
  assert.match(comFrag, /Zona cega|Antecipação/);
  assert.equal(handoffStorageKey({ sala: 'zzzzzz', pergunta: 'peso' }), 'mosaico-carro-handoff:ZZZZZZ:peso');
});

test('o Celular expõe CTA e carrega a ponte com handoff', () => {
  const html = ler('jogos/a-manha-do-carro-forte/a-mesa/celular.html');
  const game = ler('jogos/a-manha-do-carro-forte/a-mesa/game.js');
  const ponte = ler('jogos/a-manha-do-carro-forte/a-mesa/celular-para-noite.js');
  assert.ok(existsSync(new URL('../jogos/a-manha-do-carro-forte/a-mesa/celular-para-noite.js', import.meta.url)));
  assert.ok(existsSync(new URL('../jogos/a-manha-do-carro-forte/a-mesa/celular-para-noite-contrato.mjs', import.meta.url)));
  assert.match(html, /id="toNoite"/, 'faltou o botão Ir para a Noite');
  assert.match(html, /celular-para-noite\.js\?v=/, 'celular.html não carrega a ponte');
  assert.match(game, /toNoite/, 'game.js não liga o CTA');
  assert.match(game, /MosaicoCelularParaNoite|goToNoite/, 'game.js não chama a ponte');
  assert.match(game, /handoff/, 'game.js não monta o handoff no CTA');
  assert.match(game, /fragmentosRevelados|hipoteseFinal/, 'CTA sem campos de decisão/fragmentos');
  assert.match(ponte, /seedNoiteRoom/, 'a ponte não semeia noite/{sala}');
  assert.match(ponte, /ponteNoite/, 'a ponte não marca mosaico/{sala}');
  assert.match(ponte, /partida\.handoff|handoff:/, 'seed deve gravar partida.handoff');
  assert.match(ponte, /deriveNoiteEconomy/, 'ponte sem regra de economia');
  assert.match(ponte, /seedCapturaDeck/, 'ponte sem semente de baralho');
  assert.match(ponte, /MANHA_PARA_CAPTURA/, 'ponte sem mapa Manhã→Captura');
  assert.match(ponte, /['"]noite['"]/, 'seed deve gravar na coleção noite');
  assert.match(ponte, /['"]mosaico['"]/, 'marcador deve gravar na coleção mosaico');
});

test('a ponte abre a Noite no lobby e deixa o início a cargo do Mestre', async () => {
  const { ponte, docs, storage, gravacoes } = prepararPonte();
  const codigo = 'AB23CD';
  const destino = 'noite/' + codigo;
  const entrada = { sala: codigo, pergunta: 'peso', jogadores: 4, handoff: { variacao: 'v01' } };
  assert.match(ler('jogos/a-manha-do-carro-forte/firestore-mosaico-noite.rules'), /fase == 'sala'/);
  assert.equal((await ponte.seedNoiteRoom(entrada)).ok, true);
  assert.deepEqual(gravacoes.map(g => [g.tipo, g.caminho]), [
    ['criar', destino], ['marcar', 'mosaico/' + codigo],
  ]);
  const nova = docs.get(destino);
  assert.equal(nova.fase, 'sala');
  assert.equal(nova.mestreUid, 'mestre');
  assert.equal(nova.partida.handoff.pergunta, 'peso');
  assert.equal(nova.partida.handoff.variacao, 'v01');
  assert.ok(storage.has(handoffStorageKey(entrada)));
  assert.match(ponte.buildNoiteHandoffUrl(entrada), /from=celular&sala=AB23CD&pergunta=peso/);

  // A retomada da mesma manhã não altera o jogo em andamento. Uma outra
  // manhã só pode ocupar o mesmo código depois do encerramento.
  nova.fase = 'jogo';
  assert.equal((await ponte.seedNoiteRoom(entrada)).ok, true);
  assert.equal((await ponte.seedNoiteRoom({ ...entrada, pergunta: 'antes' })).reason, 'andamento');
  assert.equal(gravacoes.filter(g => g.caminho === destino).length, 1);
  assert.equal(docs.get(destino).fase, 'jogo');
  nova.ativa = false;
  assert.equal((await ponte.seedNoiteRoom({ ...entrada, pergunta: 'antes' })).ok, true);
  assert.equal(docs.get(destino).fase, 'sala');
  assert.equal(docs.get(destino).partida.pergunta, 'antes');
});

test('a Noite aceita deep link from=celular, herda pergunta e economia do handoff', () => {
  const index = ler('jogos/a-manha-do-carro-forte/a-noite/index.html');
  const sala = ler('jogos/a-manha-do-carro-forte/a-noite/sala-partida.js');
  const nucleo = ler('jogos/a-manha-do-carro-forte/a-noite/game-fixed.js');
  assert.match(index, /fromCelular|continuidadeCelular/, 'Noite sem UI de continuidade');
  assert.match(index, /continuidadeCelular|Continuação da manhã|continuityBannerText/, 'lobby sem continuação da manhã');
  assert.match(index, /noiteStandaloneHint|PARTIDA SÓ DE FECHAMENTO|fechamento/, 'standalone sem marcação');
  assert.match(index, /celular-para-noite\.js/, 'Noite não carrega o helper da ponte');
  assert.match(sala, /get\('from'\)/, 'sala-partida ignora from=celular');
  assert.match(sala, /partida\.origem|continuidade/, 'sala-partida não grava origem da ponte');
  assert.match(sala, /handoff/, 'sala-partida não preserva handoff');
  assert.match(nucleo, /fromCelular|from['"]?\s*===\s*['"]celular['"]/, 'núcleo não herda pergunta da URL no solo');
  assert.match(nucleo, /economiaInicial|deriveNoiteEconomy/, 'núcleo não aplica economia do handoff');
  assert.match(nucleo, /handSize|handN/, 'núcleo não varia o tamanho da mão');
  assert.match(nucleo, /seedCapturaDeck/, 'núcleo não semeia baralho a partir do handoff');
  assert.match(nucleo, /preferredIds|capturaSeed|handoff-fragmentos/, 'núcleo não passa semente à mesa');
});


test('mapa Manhã→Captura e seedCapturaDeck priorizam fragmentos do handoff', () => {
  assert.equal(MANHA_PARA_CAPTURA.F01, 'F1');
  assert.equal(MANHA_PARA_CAPTURA.F09, 'F5');
  assert.equal(MANHA_PARA_CAPTURA.F12, 'F7');
  assert.equal(CAPTURA_ROTULOS.F5, 'Zona cega');
  assert.deepEqual(mapFragmentosManhaParaCaptura(['F01', 'F01', 'F09', 'F99', 'xx']), ['F1', 'F5']);

  const allIds = Object.keys(CAPTURA_ROTULOS);
  let n = 0;
  const rnd = () => {
    n += 1;
    return (n % 10) / 10;
  };

  const handoff = buildHandoffPayload({
    pergunta: 'peso',
    fecho: { total: 55 },
    fragmentosRevelados: ['F01', 'F09', 'F13'],
  });
  const seeded = seedCapturaDeck({
    allIds,
    handoff,
    fromCelular: true,
    rnd,
  });
  assert.equal(seeded.source, 'handoff-fragmentos');
  assert.deepEqual(seeded.seededIds, ['F1', 'F5', 'F8']);
  assert.ok(seeded.seededLabels.includes('Zona cega'));
  assert.deepEqual(new Set(seeded.deck), new Set(allIds));
  assert.equal(seeded.deck.length, allIds.length);
  /* Preferidos ocupam o prefixo do baralho (ordem interna pode embaralhar). */
  const prefix = new Set(seeded.deck.slice(0, seeded.seededIds.length));
  assert.deepEqual(prefix, new Set(seeded.seededIds));

  const semFrag = seedCapturaDeck({
    allIds,
    handoff: buildHandoffPayload({ pergunta: 'janela' }),
    fromCelular: true,
    rnd,
  });
  assert.equal(semFrag.source, 'celular-sem-fragmentos');
  assert.deepEqual(semFrag.seededIds, []);
});

test('standalone Noite usa baralho padrão sem semente de handoff', () => {
  const allIds = Object.keys(CAPTURA_ROTULOS);
  let n = 0;
  const rnd = () => {
    n += 1;
    return (n % 7) / 7;
  };
  const alone = seedCapturaDeck({ allIds, fromCelular: false, rnd });
  assert.equal(alone.source, 'standalone-default');
  assert.deepEqual(alone.seededIds, []);
  assert.deepEqual(alone.seededLabels, []);
  assert.deepEqual(new Set(alone.deck), new Set(allIds));

  const eco = deriveNoiteEconomy(null);
  assert.equal(eco.coins, 12);
  assert.equal(eco.handSize, 3);
  assert.equal(eco.source, 'standalone');
});

test('firebase-room preserva Mestre Google ao reassumir a própria sala', () => {
  const sala = ler('firebase-room.js');
  const inicio = sala.indexOf('async function entrar');
  const fim = sala.indexOf('function ', inicio + 30);
  const corpo = sala.slice(inicio, fim > inicio ? fim : undefined);
  assert.match(corpo, /mestreUid/, 'entrar() não confere mestreUid na reassunção');
  assert.match(corpo, /isAnonymous/, 'entrar() não distingue sessão Google de anônimo');
  const autentica = corpo.indexOf('signInAnonymously');
  const le = corpo.indexOf('getDoc(roomRef(code))');
  assert.ok(autentica >= 0 && le >= 0 && autentica < le, 'convidado precisa autenticar antes de ler');
});

test('standalone da Noite e solo do Celular não quebram sem params', () => {
  const index = ler('jogos/a-manha-do-carro-forte/a-noite/index.html');
  assert.match(index, /root:'noite'|root:"noite"/, 'Noite saiu da coleção noite');
  const cel = ler('jogos/a-manha-do-carro-forte/a-mesa/celular.html');
  assert.match(cel, /data-root="mosaico"/, 'Celular saiu da coleção mosaico');
  assert.match(cel, /data-project="noite"/, 'Celular saiu do projeto mosaico-noite');
  const nucleo = ler('jogos/a-manha-do-carro-forte/a-noite/game-fixed.js');
  assert.match(nucleo, /coins:\s*12|ECONOMIA_STANDALONE|source:\s*['"]standalone['"]/, 'standalone perdeu default 12');
});
