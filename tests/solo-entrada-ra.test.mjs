import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const KEY = 'mosaico_solo_costa_cloud';
const casa = p => ler('jogos/casa-da-costa/' + p);
const loader = casa('solo/index.html').match(/<script>([\s\S]*?)<\/script>/)[1];

// Exercitar o carregador publicado, os bancos da Casa e a ponte de gravação.
// Só a janela do navegador, a abertura em vídeo e o transporte são locais.
function ambiente(salvo) {
  const store = new Map();
  if (salvo) store.set(KEY, JSON.stringify(salvo));
  const location = new URL('https://exemplo.test/solo/index.html');
  const app = {}, scripts = [], erros = [], pulsos = [];
  const listeners = new Map();
  const appendChild = el => scripts.push(el);
  const ctx = createContext({
    location,
    localStorage: {
      getItem: k => store.get(k) ?? null,
      setItem: (k,v) => store.set(k,v),
      removeItem: k => store.delete(k)
    },
    sessionStorage: { removeItem() {}, getItem() { return null; }, setItem() {} },
    document: {
      readyState: 'loading',
      createElement: () => ({}),
      head: { appendChild }, body: { appendChild },
      getElementById: id => id === 'app' ? app : null,
      addEventListener() {}
    },
    async fetch(input) {
      const url = new URL(input, location);
      assert.equal(url.origin, location.origin);
      assert.match(url.pathname, /^\/a-mesa\/casos\/casa-da-costa(?:-variacoes)?\.json$/);
      return { ok: true, json: async () => JSON.parse(casa(url.pathname.slice(1))) };
    },
    scrollTo() {},
    console: { ...console, error: (...args) => erros.push(args.map(String).join(' ')) },
    setInterval(fn,ms) { pulsos.push({ fn,ms }); return pulsos.length; },
    addEventListener(tipo, fn, opcoes) {
      if (!listeners.has(tipo)) listeners.set(tipo, new Set());
      const grupo = listeners.get(tipo);
      const enviar = ev => { if (opcoes?.once) grupo.delete(enviar); fn(ev); };
      grupo.add(enviar);
    },
  });
  ctx.window = ctx;
  const emitir = (tipo, ev) => listeners.get(tipo)?.forEach(fn => fn(ev));
  const executar = p => runInContext(casa(p), ctx, { filename: p });
  executar('a-mesa/js/ac-ritmo.js');
  executar('a-mesa/js/criterios-casa.js');
  runInContext(loader, ctx);
  async function iniciar() {
    assert.equal(scripts.length, 0, 'aguardar o primeiro evento da conta');
    emitir('mosaico-cloud-ready');
    const abertura = scripts.shift();
    assert.match(abertura.src, /abertura-casa\.js/);
    let continuar;
    ctx.MosaicoAberturaCasa = { mostrar: fn => { continuar = fn; } };
    abertura.onload();
    assert.equal(scripts.length, 0, 'aguardar o fim da abertura');
    continuar();
    const [variacoes, jogo] = scripts.splice(0);
    const caminho = el => new URL(el.src, location).pathname.slice(1);
    assert.equal(caminho(variacoes), 'a-mesa/js/variacoes-casa.js');
    assert.equal(caminho(jogo), 'solo/mesa-solo.js');
    executar(caminho(variacoes));
    const pronto = executar(caminho(jogo));
    jogo.onload();
    const ponte = scripts.shift();
    assert.equal(caminho(ponte), 'solo/estado-solo.js');
    executar(caminho(ponte));
    await pronto;
    assert.deepEqual(erros, []);
    return runInContext('state', ctx);
  }
  return { ctx, iniciar, emitir, store, app, scripts, pulsos };
}

// As duas telas da Mesa são marcos informativos. A primeira tarefa jogável
// continua sendo a Janela, inclusive para um registro sem versão ou semente.
async function ateJanela(salvo) {
  const jogo = ambiente(salvo);
  const { ctx, app } = jogo;
  const state = await jogo.iniciar();
  assert.equal(state.phase, 'marco');
  assert.equal(state.marco, 'encenacao');
  assert.match(app.innerHTML, /A Encenação/);
  await ctx.seguirMarco();
  assert.equal(state.marco, 'votacao');
  assert.match(app.innerHTML, /A Votação de performance/);
  await ctx.seguirMarco();
  assert.equal(state.phase, 'percurso3d');
  assert.equal(state.percursoEtapa, 'janela');
  assert.equal(state.percursoPronto, false);
  assert.equal(state.atividades.length, 0);
  assert.match(app.innerHTML, /MOSAICO-26-a-janela-do-norte\.html\?embed=1/);
  assert.doesNotMatch(app.innerHTML, /AC-escrivaninha\.html|PERCURSO 3D E RA/);
  return { ...jogo, state };
}

test('checkpoint incompleto não salta a Janela e é substituído pelo novo progresso', async () => {
  const { state, store } = await ateJanela({ phase: 'percurso3d', key: 'sete', percursoEtapa: 'escrivaninha' });
  const atual = JSON.parse(store.get(KEY));
  assert.equal(atual.versao, 2);
  assert.equal(atual.percursoEtapa, 'janela');
  assert.ok(atual.ordemSemente && atual.variacaoId);
  assert.equal(atual.variacaoId, state.caso.variacao.id);
});

test('a gravação periódica não restaura a escrivaninha de uma versão antiga', async () => {
  const { state, store, pulsos } = await ateJanela({
    versao: 1, phase: 'percurso3d', key: 'sete', variacaoId: 'v01',
    ordemSemente: 'anterior', percursoEtapa: 'escrivaninha', percursoPronto: false
  });
  const tick = pulsos.find(p => p.ms === 800);
  assert.ok(tick);
  tick.fn();
  assert.equal(state.percursoEtapa, 'janela');
  assert.notEqual(JSON.parse(store.get(KEY)).ordemSemente, 'anterior');
});

test('storage vazio do Solo começa pelos marcos e pela Janela', async () => {
  const { state } = await ateJanela();
  assert.equal(state.key, 'sete');
});

test('snapshot sem percursoEtapa e sem semente começa na Janela', async () => {
  await ateJanela({ versao: 2, variacaoId: 'v01', phase: 'percurso3d', key: 'sete', percursoPronto: false });
});

test('registro antigo na sala sem atividades não abre a escrivaninha', async () => {
  await ateJanela({ phase: 'sensor', key: 'sete', percursoEtapa: 'escrivaninha', percursoPronto: false });
});

test('o carregador espera a primeira sincronização e recebe uma ocorrência completa', async () => {
  const { store } = await ateJanela();
  const salvo = JSON.parse(store.get(KEY));
  const jogo = ambiente();
  jogo.store.set(KEY, store.get(KEY));
  const state = await jogo.iniciar();
  assert.equal(state.phase, 'percurso3d');
  assert.equal(state.percursoEtapa, 'janela');
  assert.equal(state.variacaoId, salvo.variacaoId);
  assert.equal(state.ordemSemente, salvo.ordemSemente);
});

test('checkpoint em mosaico, puzzle, fato ou mercado sem ocorrência começa na Janela', async () => {
  for (const phase of ['mosaico', 'puzzle', 'fact', 'mercado']) {
    await ateJanela({ phase, key: 'sete', percursoPronto: false });
  }
});

test('percursoPronto do caminho antigo não abre a ordenação de fatos', async () => {
  await ateJanela({ phase: 'mosaico', key: 'sete', percursoPronto: true, atividades: ['janela', 'salaEscura'] });
});

test('um mosaico antigo sem ocorrência não reaparece na nova partida', async () => {
  const { state } = await ateJanela({
    phase: 'mosaico', key: 'sete', percursoPronto: true, percursoEtapa: 'escrivaninha',
    atividades: ['salaEscura'], mosaico: [{ id: 'F01' }]
  });
  assert.equal(state.mosaico.length, 0);
});

test('briefing antigo não abre a investigação fora da sequência da Mesa', async () => {
  await ateJanela({ versao: 2, phase: 'briefing', key: 'sete', variacaoId: 'v01', ordemSemente: 'antiga' });
});

test('outra notificação da nuvem não troca uma partida já iniciada', async () => {
  const { state, emitir, store, scripts } = await ateJanela();
  const antes = JSON.parse(store.get(KEY));
  store.set(KEY, JSON.stringify({ ...antes, phase: 'mosaico', ordemSemente: 'outra' }));
  const quantidade = scripts.length;
  emitir('mosaico-cloud-ready');
  assert.equal(scripts.length, quantidade);
  assert.equal(state.ordemSemente, antes.ordemSemente);
  assert.equal(state.phase, 'percurso3d');
  assert.equal(state.percursoEtapa, 'janela');
});

test('atividade antiga sem identificação não permite ir direto à Sala ou à escrivaninha', async () => {
  for (const [phase, percursoEtapa] of [['sensor', 'janela'], ['percurso3d', 'escrivaninha']]) {
    await ateJanela({ phase, key: 'sete', percursoEtapa, percursoPronto: false, atividades: ['salaEscura'], atividadeI: 0 });
  }
});

test('retomar uma ocorrência atual mantém a Sala, os pontos e a passagem à escrivaninha', async () => {
  const jogo = await ateJanela();
  const concluir = (mosaico, dados) => jogo.emitir('message', {
    origin: jogo.ctx.location.origin, data: { mosaico, ...dados }
  });
  concluir('tarefa-ok', { tempoMs: 18000 });
  assert.equal(jogo.state.phase, 'sensor');
  jogo.ctx.confirmarSensor();
  assert.equal(jogo.state.phase, 'sensor', 'a sala ainda está em andamento');
  concluir('tarefa-ok', { tempoMs: 27000, objetosEncontrados: 6 });
  const retomada = ambiente(JSON.parse(jogo.store.get(KEY)));
  const state = await retomada.iniciar();
  assert.equal(state.phase, 'sensor');
  assert.equal(state.variacaoId, jogo.state.variacaoId);
  assert.equal(state.ordemSemente, jogo.state.ordemSemente);
  assert.equal(state.sensorPronto, true);
  assert.equal(state.sensorTempos[0], 27000);
  assert.equal(state.pontosSolo.janela, 5);
  assert.equal(state.pontosSolo.sala, 6);
  retomada.ctx.confirmarSensor();
  assert.equal(state.phase, 'percurso3d');
  assert.equal(state.percursoEtapa, 'escrivaninha');
  assert.match(retomada.app.innerHTML, /AC-escrivaninha\.html\?demo=solo/);
});

test('a escolha do papel ocorre na passagem entre os dois marcos', async () => {
  const { ctx, iniciar, app } = ambiente();
  const escolhas = [];
  ctx.MosaicoPapelCamada = { mostrarSeletor: async ({ caso }) => escolhas.push(caso) };
  const state = await iniciar();
  assert.match(app.innerHTML, /Escolher meu papel/);
  assert.deepEqual(escolhas, []);
  await ctx.seguirMarco();
  assert.deepEqual(escolhas, ['casa-da-costa']);
  assert.equal(state.marco, 'votacao');
  await ctx.seguirMarco();
  assert.equal(state.percursoEtapa, 'janela');
  assert.equal(escolhas.length, 1);
});

test('o Mercado preserva três consultas por rodada e não conta a cópia como outra fonte', async () => {
  const { ctx, iniciar, store, app } = ambiente();
  const state = await iniciar();
  await ctx.nextRun(false);
  assert.equal(state.key, 'cinco');
  ctx.abrirMarco('cooperacao');
  await ctx.seguirMarco();
  assert.equal(state.phase, 'mercado');
  assert.match(app.innerHTML, /3 consultas restantes/);
  ctx.lerMercado(4);
  ctx.acaoMercado('F13');
  ctx.acaoMercado('F13');
  assert.equal(state.mercadoEscolhas.length, 1);
  ctx.acaoMercado('copia');
  assert.equal(ctx.pontosMercado(), 5);
  ctx.acaoMercado('F33');
  ctx.acaoMercado('F19');
  assert.deepEqual([...state.mercadoEscolhas], ['F13', 'copia', 'F33']);
  assert.match(app.innerHTML, /0 consultas restantes/);
  ctx.lerMercado(5);
  assert.equal(ctx.pontosMercado(), 20);

  ctx.gravarSolo(true);
  const retorno = ambiente(JSON.parse(store.get(KEY)));
  const retomado = await retorno.iniciar();
  assert.equal(retomado.phase, 'mercado');
  assert.equal(retomado.variacaoId, state.variacaoId);
  assert.equal(retomado.ordemSemente, state.ordemSemente);
  assert.equal(retomado.hipoteseInicial, 4);
  assert.equal(retomado.leituraFinal, 5);
  assert.equal(retomado.mercadoEtapa, 3);
  assert.equal(retomado.relogios.mercado.fim, state.relogios.mercado.fim);
  assert.equal(retorno.ctx.pontosMercado(), 20);
});

test('a escrivaninha não expõe RA de ensaio; a maquete abre RA de produção', () => {
  const html = ler('jogos/casa-da-costa/a-mesa/AC-escrivaninha.html');
  const maquete = ler('jogos/casa-da-costa/a-mesa/AC-maquete.html');
  const percurso = ler('jogos/casa-da-costa/a-mesa/AC-percurso.html');
  const desk = ler('jogos/casa-da-costa/a-mesa/js/ac-investigacao.js');
  const maqueteJs = ler('jogos/casa-da-costa/a-mesa/js/ac-maquete.js');

  /* A proibição original (15/09/2026) era contra os controles de ENSAIO que
     tinham vazado para as páginas publicadas — “Criar novo ensaio”, “Bônus
     experimental”, o atalho `teste=sala3d`. Ela continua valendo.

     O que mudou em 17/09/2026: a maquete passou a ser, por desenho, uma
     atividade DE RA — a casa é posta no ambiente e a investigação nasce dali.
     Proibir RA nesta página passaria a guardar o contrário do que o jogo faz.
     Em 18/09/2026 a escrivaninha voltou a ter RA (Mario). Só o percurso segue sem. */
  for (const [nome, src] of [['escrivaninha', html], ['maquete', maquete], ['percurso', percurso]]) {
    assert.doesNotMatch(src, /ENSAIO EM DUPLA/, nome);
    assert.doesNotMatch(src, /Bônus experimental/, nome);
    assert.doesNotMatch(src, /teste=sala3d/, nome);
    assert.doesNotMatch(src, /sem alterar a partida publicada/, nome);
    assert.doesNotMatch(src, /Criar novo ensaio/, nome);
  }
  for (const [nome, src] of [['percurso', percurso]]) {
    assert.doesNotMatch(src, /Colocar em RA/, nome);
    assert.doesNotMatch(src, /Ver em RA/, nome);
    assert.doesNotMatch(src, /Explorar em RA/, nome);
    assert.doesNotMatch(src, /id="ar"/, nome);
    assert.doesNotMatch(src, /id="ar-ios"/, nome);
  }
  assert.doesNotMatch(html, /href="MOSAICO-mesa\.html\?teste=/);
  assert.doesNotMatch(maquete, /pontos de ensaio/);
  assert.doesNotMatch(maqueteJs, /pontos de ensaio/);
  assert.doesNotMatch(ler('jogos/casa-da-costa/a-mesa/js/ac-percurso.js'), /Este ensaio foi aberto/);
  /* A escrivaninha oferece RA a quem tem — e a RA é a TAREFA INTEIRA (Mario,
     18/09/2026: "a escrivaninha em RA só coloca a escrivaninha e acabou").
     O Quick Look (que só posiciona um modelo parado) saiu; o motor comum
     (WebXR no Android, 8th Wall no iPhone) roda a vela, a luz e a etiqueta. */
  assert.match(html, /id="portal-ra"/);
  assert.match(html, /id="ra-entrar"[^>]*>Abrir a câmera</);
  assert.match(html, /id="ra-tela" hidden>/, 'a tela é o caminho de quem não tem RA — só aparece se ela falhar');
  assert.doesNotMatch(html, /rel="ar"/, 'o Quick Look estático voltou: nele a tarefa não acontece');
  assert.match(html, /js\/ac-ra\.js/);
  assert.match(desk, /ACRA\.criar/);
  assert.match(desk, /ra\.entrar\(\)/);

  /* A porta de RA da maquete: a RA, e a tela SÓ como saída de quem não tem
     RA ou de quem tentou e não deu. O modo câmera+giroscópio saiu. */
  assert.match(maquete, /id="portal-ra"/);
  assert.doesNotMatch(maquete, /id="portal-camera"/);
  assert.match(maquete, /id="portal-mesa" hidden/);
  assert.match(maquete, /id="sair-ra"/);
  assert.match(maqueteJs, /ACMaquetteRA\.criar/);

  const sala = ler('jogos/casa-da-costa/a-mesa/MOSAICO-26-a-sala-as-escuras.html');
  assert.match(sala, /id="b-entrar-ra" type="button" hidden>Entrar em RA</);
  assert.doesNotMatch(sala, />Alternar visual</);
});
