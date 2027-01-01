/* Guarda: partida sequencial + pontuação após unificação (Celular · Telão · Solo).
 * =========================================================================
 * PR #6 rewireou o Carro-Forte para mosaico-noite, mas a pauta da Mesa Celular
 * ficou apontando para mosaico-game / dragon-mesa. Sem este teste, a regressão
 * volta calada: sala num projeto, placar/fecho no outro.
 */
import { carregarMesa } from './carro-forte-ensaio.mjs';
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const ler = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const PAUTA = ler("jogos/a-manha-do-carro-forte/a-mesa/pauta-da-mesa.js");
const CELULAR = ler("jogos/a-manha-do-carro-forte/a-mesa/celular.html");
const CASA = ler("jogos/casa-da-costa/a-mesa/MOSAICO-mesa.html");
const CASA_V2 = ler("jogos/casa-da-costa/a-mesa/js/casa-da-costa-v2.js");
const MOSAICO_V5 = ler("jogos/casa-da-costa/a-mesa/js/mosaico-v5.js");
const PAUTA_CF = ler("jogos/a-manha-do-carro-forte/a-mesa/pauta-da-mesa.js");
const GAME_CF = ler("jogos/a-manha-do-carro-forte/a-mesa/game.js");
const LANDING_CASA = ler("casa-da-costa/index.html");
const LANDING_CARRO = ler("jogos/a-manha-do-carro-forte/a-mesa/index.html");
const HUB = ler("index.html");
const TELAO = ler("telao.html");
const REDIRECT_MESA = ler("carro-forte-mesa/index.html");
const REDIRECT_NOITE = ler("carro-forte-noite/index.html");
const ROOT_MESA = ler("MOSAICO-mesa.html");

test("a pauta do Carro-Forte Celular fala com mosaico-noite, não com mosaico-game", () => {
  assert.match(PAUTA, /projectId:\s*'mosaico-noite'/, "CFG da pauta não é mosaico-noite");
  assert.match(PAUTA, /dragon-noite/, "a pauta não reaproveita o app dragon-noite");
  assert.ok(
    !/projectId:\s*'mosaico-game'/.test(PAUTA),
    "a pauta voltou a apontar para mosaico-game — placar e fecho saem do projeto da sala",
  );
  assert.ok(
    !/dragon-mesa/.test(PAUTA),
    "a pauta voltou a procurar dragon-mesa — cria app paralelo no Firebase errado",
  );
});

test("o celular do Carro-Forte carrega firebase-room no projeto noite", () => {
  assert.match(CELULAR, /data-project="noite"/, "celular.html perdeu data-project=noite");
  assert.match(CELULAR, /data-root="mosaico"/, "celular.html perdeu a coleção mosaico");
  assert.match(CELULAR, /data-telao="\.\.\/telao\.html\?jogo=carro-forte"/);
});

test("finalizarPartida aplica o placar no STATE local antes da fase resultado", () => {
  const trecho = CASA.slice(CASA.indexOf("async function finalizarPartida"));
  const calc = trecho.indexOf("MosaicoV5.calcular(");
  const local = trecho.indexOf("j.total=l.total");
  const fase = trecho.indexOf("fase:'resultado'");
  assert.ok(calc > 0 && local > calc, "o placar local não é aplicado depois do cálculo");
  assert.ok(fase > local, "a fase resultado sobe antes dos totais locais — telão anuncia zeros");
  assert.match(trecho, /codigoSala/, "finalizarPartida voltou a depender só de STATE.mesa.codigo");
});

test("o override v2 de finalizarPartida também aplica totais locais antes do resultado", () => {
  const trecho = CASA_V2.slice(CASA_V2.indexOf("global.finalizarPartida"));
  const calc = trecho.indexOf("MosaicoV5.calcular(");
  const local = trecho.indexOf("j.total=l.total");
  const fase = trecho.indexOf("fase:'resultado'");
  assert.ok(calc > 0, "casa-da-costa-v2.js perdeu MosaicoV5.calcular em finalizarPartida");
  assert.ok(local > calc, "o override v2 publica sem aplicar j.total — telão/pódio zerados no 1º paint");
  assert.ok(fase > local, "o override v2 sobe fase resultado antes dos totais locais");
  assert.match(trecho, /codigoSala/, "o override v2 voltou a depender só de STATE.mesa.codigo");
  // Exercitar o carregador em vez de congelar uma data de lançamento.
  const versao = CASA.match(/js\/mosaico-v5\.js\?v=([^"]+)"/)?.[1];
  assert.ok(versao);
  for (const valor of [versao, 'proxima-edicao']) {
    const scripts = [];
    const documento = {
      querySelector: () => null, addEventListener() {},
      createElement: () => ({ dataset: {} }),
      head: { appendChild: el => scripts.push(el.src) }
    };
    new Function("window", "document", "setTimeout", MOSAICO_V5)(
      {MOSAICO_VERSAO: valor}, documento, fn => fn()
    );
    assert.deepEqual(scripts, ['js/casa-da-costa-v2.js?v=' + valor]);
  }
});

test("o rodízio do Carro-Forte sobe para o documento da sala em multiplayer", async () => {
  assert.match(PAUTA_CF, /partida\.rodizio/, "a pauta não grava partida.rodizio na sala");
  assert.match(PAUTA_CF, /marcarFechadaSala/, "a pauta não expõe marcarFechadaSala");
  assert.match(PAUTA_CF, /avancar/, "escolher não aceita o avançador de saco compartilhado");
  assert.match(
    PAUTA_CF,
    /congelada|!novaRodada/,
    "mestre redesenha mesmo com pergunta já congelada na sala",
  );
  assert.ok(
    !/O RODÍZIO NÃO SOBE JUNTO/.test(PAUTA_CF),
    "o comentário ainda diz que o rodízio não sobe — o contrato mudou",
  );
  assert.match(GAME_CF, /escolher\(local,anterior\|\|null,meu,avancarSalaELocal,reabrir\)/);
  assert.match(GAME_CF, /avancarSalaELocal=r=>\{[^}]*avancarRodizio\(/);
  assert.match(GAME_CF, /salvarRodizio\(t\.rodizio\)/);
  assert.match(GAME_CF, /marcarFechadaSala/);
  assert.match(GAME_CF, /MosaicoPauta\?\.rodizio/);

  const partida = {
    pergunta: 'peso', variacao: 'v02',
    rodizio: { ultima: 'peso', saco: ['janela','quem'], fechadas: [] },
  };
  const gravacoes = [];
  const { window } = carregarMesa('pauta-da-mesa.js', {
    doc: (_, grupo, codigo) => grupo + '/' + codigo,
    getDoc: async ref => {
      assert.equal(ref, 'mosaico/AB23CD');
      return { exists: () => true, data: () => ({ partida: structuredClone(partida) }) };
    },
    updateDoc: async (ref, patch) => {
      assert.equal(ref, 'mosaico/AB23CD');
      gravacoes.push(structuredClone(patch));
      for (const [campo, valor] of Object.entries(patch)) partida[campo.split('.')[1]] = structuredClone(valor);
    },
  });
  const pauta = window.MosaicoPauta;
  const sorteioLocal = () => assert.fail('o rodízio da sala deve prevalecer sobre o sorteio local');
  const avancar = new Function('PARTIDAS',
    GAME_CF.match(/function avancarRodizio\(r\)\{[\s\S]*?\n\}/)[0] + ';return avancarRodizio;')(
      { peso: {}, janela: {}, quem: {} });
  assert.equal((await pauta.escolher(sorteioLocal, null, {}, avancar)).pergunta, 'peso');
  assert.equal(gravacoes.length, 0, 'a recarga não deve sortear de novo');
  await pauta.marcarFechadaSala('peso');
  const nova = await pauta.escolher(sorteioLocal, 'peso', {}, avancar, true);
  assert.equal(nova.variacao, 'v02', 'reabrir preserva a ocorrência da mesa');
  assert.equal(nova.pergunta, 'janela');
  assert.equal(gravacoes.at(-1)['partida.pergunta'], 'janela');
  assert.deepEqual(gravacoes.at(-1)['partida.rodizio'], {
    ultima: 'janela', saco: ['quem'], fechadas: ['peso'],
  });
});

test("landings e redirects chegam a fluxos que existem", () => {
  assert.match(LANDING_CASA, /\.\.\/jogos\/casa-da-costa\/a-mesa\/MOSAICO-mesa\.html/);
  assert.equal(/data-mode-ctas/.test(LANDING_CASA), false);
  assert.match(LANDING_CARRO, /celular\.html/);
  assert.equal(/data-mode-ctas/.test(LANDING_CARRO), false);
  assert.ok(HUB.includes('href="https://casa-da-costa.dragongames.dev.br/a-mesa/"')); /* 14/10/2026: Casa no endereço próprio */
  assert.ok(HUB.includes('href="https://carro-forte.dragongames.dev.br/a-mesa/"')); /* 14/10/2026: Carro-Forte no endereço próprio */
  assert.doesNotMatch(HUB, /href="jogos\/casa-da-costa\/jogos\/casa-da-costa\/solo\/"|soloLab=1/);
  assert.match(REDIRECT_MESA, /jogos\/a-manha-do-carro-forte\/a-mesa\/celular\.html/);
  assert.match(REDIRECT_NOITE, /jogos\/a-manha-do-carro-forte\/a-noite\//);
  assert.match(ROOT_MESA, /id="app"/);
  /* A raiz é só a porta: leva à Mesa de verdade com o código da sala. A cópia
     velha que morava aqui carregava o modo de teste 3D inteiro. */
  assert.match(ROOT_MESA, /location\.replace\("jogos\/casa-da-costa\/a-mesa\/MOSAICO-mesa\.html" \+ location\.search \+ location\.hash\)/);
  assert.doesNotMatch(ROOT_MESA, /Teste3D|<script type="module">/);
  assert.ok(existsSync(new URL("../jogos/a-manha-do-carro-forte/a-mesa/celular.html", import.meta.url)));
  assert.ok(existsSync(new URL("../jogos/a-manha-do-carro-forte/a-noite/index.html", import.meta.url)));
  assert.ok(existsSync(new URL("../jogos/casa-da-costa/a-mesa/MOSAICO-mesa.html", import.meta.url)));
  assert.ok(existsSync(new URL("../jogos/casa-da-costa/solo/index.html", import.meta.url)));
});

test("o telão isola Casa em mosaico-game e Carro em mosaico-noite", () => {
  assert.match(TELAO, /'casa-da-costa':\{fb:FB_MESA,colecao:'mosaico'/);
  assert.match(TELAO, /'carro-forte':\{fb:FB_NOITE,colecao:'mosaico'/);
  assert.match(TELAO, /'carro-forte-noite':\{fb:FB_NOITE,colecao:'noite'/);
});
