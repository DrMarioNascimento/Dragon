import { EMOJIS } from "../content/emojis.js";
// Aluno: entra pelo código (ou QR), recebe o estado publicado pelo Mestre e manda as ações como pedidos.
import { renderAluno, acaoAluno, novoLocal, temaFamilia } from "../views/aluno.js";
import { ico } from "../views/desenho.js";
import { montar, setPath } from "../ui.js";
import { ouvirEstado, entrarNaSala, enviarAcao, lerSala, normalizar, marcarPresencaAluno } from "./transporte.js";

const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const codigo = normalizar(new URLSearchParams(location.search).get("sala"));
const CH = "vila-aluno-" + codigo;

const FORMAS = [{ k: "m", l: "Bem-vindo" }, { k: "f", l: "Bem-vinda" }, { k: "n", l: "Tanto faz" }];
const FIGURAS = ["Raposa", "Coala", "Coruja", "Polvo", "Leão", "Panda", "Abelha", "Tigre", "Gato", "Coelho",
  "Urso", "Pinguim", "Borboleta", "Tartaruga", "Golfinho", "Tubarão", "Águia", "Elefante", "Girafa", "Macaco",
  "Unicórnio", "Joaninha", "Papagaio", "Baleia", "Microscópio", "DNA", "Osso", "Braço", "Raio", "Cérebro",
  "Coração", "Pulmões", "Tubo de ensaio", "Foguete", "Estrela", "Fogo", "Troféu", "Futebol", "Basquete", "Trevo"];

// Uma única parada de Tab por grupo. As setas pulam as opções ocupadas.
function grupo(container, aoEscolher) {
  const botoes = [...container.querySelectorAll('[role="radio"]')];
  function atualizar(selecionado) {
    const tab = selecionado || botoes.find(b => !b.disabled);
    for (const b of botoes) {
      b.tabIndex = b === tab ? 0 : -1;
      b.setAttribute("aria-checked", b === selecionado);
      b.classList.toggle("on", b === selecionado);
    }
  }
  for (const b of botoes) {
    b.onclick = () => { atualizar(b); aoEscolher(b); };
    b.onkeydown = e => {
      const livres = botoes.filter(o => !o.disabled);
      const i = livres.indexOf(b);
      const alvo = { Home: 0, End: livres.length - 1, ArrowLeft: i - 1, ArrowUp: i - 1, ArrowDown: i + 1, ArrowRight: i + 1 }[e.key];
      if (alvo == null || !livres.length) return;
      e.preventDefault();
      const proximo = livres[(alvo + livres.length) % livres.length];
      proximo.focus(); proximo.click();
    };
  }
  return { botoes, atualizar };
}

function telaEntrada(msg, confirmada = false) {
  const nomeSalvo = localStorage.getItem("vila-nome") || "";
  const salvo = localStorage.getItem("vila-forma");
  let forma = FORMAS.some(x => x.k === salvo) ? salvo : "n";
  const minhaFigura = cod => sessionStorage.getItem("vila-emoji-meu-" + cod);
  let preferida = minhaFigura(codigo) || localStorage.getItem("vila-emoji");
  let emoji = "";
  app.innerHTML = `<main class="identidade">
    <header>${ico("app-mosaico-vila", "g")}<h1>Mosaico Vila</h1><a href="../index.html" aria-label="Voltar à abertura">Voltar</a></header>
    <form id="entrada" novalidate>
      <fieldset id="identificacao">
        <div class="id-sala">
          <label for="cod">Código da sala</label>
          <input id="cod" maxlength="5" placeholder="CÓDIGO" value="${esc(codigo)}" autocomplete="off" autocapitalize="characters" spellcheck="false" ${confirmada ? "readonly" : ""}>
          <button id="trocar-sala" type="button" ${confirmada ? "" : "hidden"}>Trocar</button>
        </div>
        <label for="nome">Seu nome ou apelido</label>
        <input class="ent-nome" id="nome" maxlength="24" value="${esc(nomeSalvo)}" placeholder="Como vão chamar você?" autocomplete="nickname" aria-describedby="id-aviso">
        <p id="id-aviso">Seu nome e sua figurinha aparecem na sala.</p>
        <div id="formas" role="radiogroup" aria-labelledby="id-tratamento">
          <p id="id-tratamento">Como o jogo deve receber você?</p>
          <div class="id-opcoes">${FORMAS.map(x => `<button type="button" data-forma="${x.k}" role="radio">${x.l}</button>`).join("")}</div>
        </div>
        <div id="figs">
          <p id="id-figura">Escolha sua figurinha</p>
          <div class="figs-grade" role="radiogroup" aria-labelledby="id-figura">${EMOJIS.map((e,i) => `<button type="button" class="fig" data-emoji="${e}" role="radio" aria-label="${FIGURAS[i] || e}">${e}</button>`).join("")}</div>
        </div>
      </fieldset>
      <p class="ent-erro" id="erro" role="alert">${esc(msg || "")}</p>
      <button class="btn block" type="submit" id="ir">Entrar</button>
    </form></main>`;
  const c = document.getElementById("cod"), n = document.getElementById("nome"), ir = document.getElementById("ir");
  const erro = document.getElementById("erro"), trocar = document.getElementById("trocar-sala");
  const campos = document.getElementById("identificacao");
  const formas = grupo(document.getElementById("formas"), b => { forma = b.dataset.forma; });
  formas.atualizar(formas.botoes.find(b => b.dataset.forma === forma));
  const figuras = grupo(document.getElementById("figs"), b => {
    preferida = emoji = b.dataset.emoji;
    erro.textContent = "";
  });

  // Cada assinatura pertence apenas ao código atual, inclusive se o jogador trocar de sala antes de a leitura concluir.
  let assinatura;
  function marcarOcupadas(estado) {
    const usadas = new Set(Object.values(estado?.alunos || {}).filter(x => !x.auto && x.emoji).map(x => x.emoji));
    const minha = minhaFigura(assinatura.cod);
    for (const b of figuras.botoes) {
      b.disabled = usadas.size < EMOJIS.length && usadas.has(b.dataset.emoji) && b.dataset.emoji !== minha;
    }
    const atual = figuras.botoes.find(b => b.dataset.emoji === preferida && !b.disabled);
    if (emoji && !atual && !ir.disabled) erro.textContent = "Figurinha já escolhida. Selecione outra.";
    emoji = atual?.dataset.emoji || "";
    figuras.atualizar(atual);
  }
  async function ouvirOcupadas(cod) {
    if (assinatura?.cod === cod) return;
    assinatura?.desligar?.();
    const atual = assinatura = { cod };
    marcarOcupadas(null);
    if (cod.length !== 5) return;
    try {
      const desligar = await ouvirEstado(cod, st => { if (assinatura === atual) marcarOcupadas(st); }, () => {});
      if (assinatura === atual) atual.desligar = desligar;
      else desligar?.();
    } catch { /* Sem sinal, o Mestre ainda valida a escolha ao entrar. */ }
  }
  trocar.onclick = () => { trocar.hidden = true; c.readOnly = false; c.focus(); c.select(); };
  c.oninput = () => {
    c.value = normalizar(c.value);
    document.getElementById("eu-box")?.remove();
    erro.textContent = "";
    ouvirOcupadas(c.value);
  };
  ouvirOcupadas(c.value);
  const entrar = async reassumir => {
    if (ir.disabled) return;
    const cod = normalizar(c.value), nome = n.value.trim();
    if (cod.length < 5) { erro.textContent = "Digite o código de 5 letras ou números."; c.focus(); return; }
    if (!nome) { erro.textContent = "Digite seu nome."; n.focus(); return; }
    if (!emoji) { erro.textContent = "Escolha uma figurinha."; figuras.botoes.find(b => !b.disabled)?.focus(); return; }
    const emojiEscolhido = emoji;
    ir.disabled = campos.disabled = true;
    erro.textContent = "Entrando…";
    document.getElementById("eu-box")?.remove();
    try {
      const id = await entrarNaSala(cod, nome, !!reassumir, forma, emojiEscolhido);
      localStorage.setItem("vila-nome", nome);
      localStorage.setItem("vila-forma", forma);
      localStorage.setItem("vila-emoji", emojiEscolhido);
      sessionStorage.setItem("vila-emoji-meu-" + cod, emojiEscolhido);
      sessionStorage.setItem("vila-aluno-" + cod, id);
      assinatura?.desligar?.();
      assinatura = null;
      if (cod !== codigo) { location.search = "?sala=" + cod; return; }
      jogar(id);
    } catch (e) {
      ir.disabled = campos.disabled = false;
      if (e.cod === 412) {
        erro.textContent = "";
        erro.insertAdjacentHTML("afterend", `<div id="eu-box" class="ent-confirma"><p><b>Já existe “${esc(nome)}” na sala, mas ninguém está usando agora.</b></p><button type="button" class="btn block" id="eu">Sou eu, voltar</button><button type="button" class="btn sec block" id="outro">Não sou eu, mudar o nome</button></div>`);
        document.getElementById("eu").onclick = () => entrar(true);
        document.getElementById("outro").onclick = () => { document.getElementById("eu-box")?.remove(); n.focus(); n.select(); };
        document.getElementById("eu").focus();
      } else erro.textContent = e.message || "Não foi possível entrar.";
    }
  };
  document.getElementById("entrada").onsubmit = e => { e.preventDefault(); entrar(false); };
}

function jogar(id) {
  document.body.classList.add("so-aluno");
  app.innerHTML = `<div id="tela" class="ph-screen" style="min-height:100vh"></div>`;
  const root = document.getElementById("tela");
  let st = null; const loc = novoLocal();
  loc.manual = false;  // confirmação de ingresso vem antes do manual
  const dispatch = (a) => { enviarAcao(codigo, a).catch(() => {}); };
  const m = montar(root, () => (st ? (st.alunos[id] ? `<div class="phone"${temaFamilia(st, id)}>${renderAluno(st, id, loc)}</div>` : `<div class="phone"><div class="bd"><h2>Você saiu desta sala</h2><p class="muted">O Mestre tirou você da sala ou a sala foi reiniciada. Se foi engano, toque em “Entrar de novo” e use o mesmo nome.</p><button class="btn" data-a="sair-sala">Entrar de novo</button></div></div>`) : `<div class="phone"><div class="bd"><p class="muted">Conectando à sala…</p></div></div>`),
    (a, el) => { if (a === "sair-sala") { sessionStorage.removeItem(CH); location.reload(); return false; } return acaoAluno(a, el, { st, id, loc, dispatch }); },
    (path, v) => setPath(loc, path, v));
  ouvirEstado(codigo, (novo) => { st = novo; m.draw(); }, () => {});
  marcarPresencaAluno(codigo);   // R43: o Mestre vê quem está com a tela aberta
  m.draw(true);
  window.__aluno = { get st() { return st; }, id };
}

(async () => {
  if (codigo.length === 5) {
    const id = sessionStorage.getItem(CH);
    try {
      const info = await lerSala(codigo);
      if (id && info) { jogar(id); return; }
      telaEntrada(info ? "" : "Sala não encontrada. Confira o código.", !!info);
    } catch { telaEntrada("Não consegui verificar a sala. Confira a conexão e tente de novo."); }
  } else telaEntrada(codigo ? "Digite o código de 5 letras ou números." : "");
})();
