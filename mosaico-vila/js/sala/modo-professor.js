import { EMOJIS } from "../content/emojis.js";
// Professor: o "cérebro" do jogo roda neste aparelho. Entra com Google (lista de mestres), abre a sala, publica o estado
// para o telão e para os celulares e processa os pedidos da turma. O desenho é o mesmo do Comitê de Ética.
import { estadoInicial, reduzir, progresso } from "../engine.js";
import { renderProfessor, acaoProfessor, ligarSinal, SEM_SINAL_S } from "../views/professor.js";
import { novoLocal, renderAluno, acaoAluno, temaFamilia } from "../views/aluno.js";
import { passoAuto, perfilBot, papelBully } from "../bots.js";
import { ico } from "../views/desenho.js";
import { montar, setPath } from "../ui.js";
import { conectar, abrirSala, retomarSala, lerSala } from "./transporte.js?v=20261228";

import { JOGO, linkAluno, linkTelao } from "./entrada.js";
const CHAVE = "vila-prof-sala";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const app = document.getElementById("app");
let st = estadoInicial(), sala = null, liberada = true;
let hostId = null;   // quem criou a sala pode ou não jogar: o id dele entre os participantes, se jogar
const subs = new Set(); let agendado = false;
function dispatch(a) {
  if (a.t === "remover" && st.alunos[a.id] && !st.alunos[a.id].auto && a.id !== hostId) sala?.removerVinculo(a.id);
  if (a.t === "remover" && a.id === hostId) { hostId = null; try { localStorage.removeItem(CHAVE + ":host:" + sala?.codigo); } catch {} }
  st = reduzir(st, a);
  if (!agendado) { agendado = true; requestAnimationFrame(() => { agendado = false; subs.forEach((f) => f()); }); }
}
const topo = (sub) => `<div class="ent-topo">${ico("app-mosaico-vila")}<div><div class="ent-kicker">Sala de jogo · Mestre</div><div class="ent-titulo">Mosaico Vila</div></div></div>${sub || ""}`;
const lacre = `<img class="cadeado" src="../assets/icones/cadeado-fechado.png" width="36" height="36" alt="" aria-hidden="true">`;

async function telaLogin(msg) {
  app.innerHTML = topo() + `<div class="ent-wrap"><div class="ent-card escuro" style="max-width:460px;margin:0 auto;width:100%"><p class="ent-rot">Conduzir</p><h2>Entrar como Mestre</h2>
    <p class="ent-aviso">Entre com a conta Google que está na lista de Mestres autorizados. A turma entra pelo código ou pelo QR, sem cadastro.</p>
    <button class="btn professor block" id="google"><span class="entrada-prof">${lacre}Entrar com Google</span><small>Só o Mestre tem a chave</small></button>
    <p class="ent-erro" id="erro" role="alert">${esc(msg || "")}</p><a class="ent-link" href="../index.html">Voltar</a></div></div>`;
  const b = await conectar();
  document.getElementById("google").onclick = () => {
    // sem await antes do signInWithPopup: o Safari do iPhone bloqueia a janela do Google se houver
    b.entrarGoogleNoToque().then(async (u) => {
      if (!(await b.ehMestre(u.email))) { await b.sair(); telaLogin("Esta conta não está na lista de Mestres autorizados."); return; }
      preparar();
    }).catch((e) => { document.getElementById("erro").textContent = e && e.code === "auth/popup-closed-by-user" ? "A janela do Google foi fechada." : "Não consegui entrar. Tente de novo."; });
  };
}

function preparar(msg) {
  const guardado = sessionStorage.getItem(CHAVE) || localStorage.getItem(CHAVE);
  app.innerHTML = topo() + `<main class="ent-wrap"><section class="ent-card escuro"><p class="ent-rot">Conduzir</p><h2>Preparar sala</h2>
    <p class="ent-aviso">Crie uma sala para mostrar o código e o QR. A partida começa só depois de formar as famílias.</p>
    ${guardado ? '<button class="btn block" id="retomar">Retomar minha sala</button>' : ""}
    <button class="btn block" id="criar">Criar sala</button>
    <p class="ent-erro" role="alert">${esc(msg || "")}</p><a class="ent-link" href="../index.html">Voltar à abertura</a></section></main>`;
  document.getElementById("criar").onclick = () => abrir();
  const retomar = document.getElementById("retomar");
  if (retomar) retomar.onclick = () => abrir(guardado);
}
async function abrir(codigo) {
  app.innerHTML = topo() + `<div class="ent-wrap"><p class="ent-aviso" role="status">Abrindo a sala…</p></div>`;
  try {
    if (codigo) {
      const sv = localStorage.getItem(CHAVE + ":" + codigo);
      const info = await lerSala(codigo);
      if (!sv || !info) throw new Error("Não encontrei o estado salvo da sua sala. Você pode criar uma nova.");
      st = JSON.parse(sv);
      sala = await retomarSala(codigo, aoEntrar, aoAcao, () => st);
      if (sala.recuperado) st = sala.recuperado;
      liberada = info.liberada;
    } else {
      st = estadoInicial(); sala = await abrirSala(JOGO, aoEntrar, aoAcao, () => st); liberada = true;
    }
    seq = Number(localStorage.getItem(CHAVE + ":seq:" + sala.codigo)) || 0;
    st.codigo = sala.codigo;
    localStorage.setItem(CHAVE, sala.codigo);
    localStorage.setItem(CHAVE + ":" + sala.codigo, JSON.stringify(st));
    hostId = localStorage.getItem(CHAVE + ":host:" + sala.codigo); if (hostId && !st.alunos[hostId]) hostId = null;
    ligarSinal((id) => (st.alunos[id]?.auto || id === hostId ? null : sala.sinalDe(id)));
    painel();
  } catch (e) { preparar(e.message || "Não consegui abrir a sala."); }
}

let seq = 0;
function aoEntrar(nome, uid, reassumir, atual, forma, emoji) {
  if (st.encerrada) return { ok: false, erro: "Esta aula foi encerrada pelo Mestre." };
  if (atual && st.alunos[atual]) return { ok: true, id: atual };   // o mesmo celular de volta
  if (!nome) return { ok: false, erro: "Digite seu nome." };
  const chave = (x) => String(x || "").trim().toLowerCase();
  const ex = st.ordem.find((i) => !st.alunos[i]?.auto && chave(st.alunos[i]?.nome) === chave(nome));
  if (ex) {   // R43: o mesmo nome. Com sinal: ocupado. Sem sinal: pode ser a mesma pessoa voltando de outro aparelho
    const sem = sala ? sala.sinalDe(ex) : Infinity;
    if (sem <= SEM_SINAL_S) return { ok: false, erro: "Esse nome já está na sala. Use outro nome (por exemplo, com o sobrenome)." };
    if (!reassumir) return { ok: false, cod: 412, erro: "Esse nome já está na sala, mas ninguém está usando agora. Se for você, toque em “Sou eu, voltar”." };
    return { ok: true, id: ex };
  }
  if (!liberada) return { ok: false, erro: "Novas entradas estão fechadas. Fale com o Mestre." };
  if (!EMOJIS.includes(emoji)) return { ok: false, erro: "Escolha uma figurinha." };
  const humanosN = st.ordem.filter((i) => !st.alunos[i]?.auto).length;
  if (humanosN < EMOJIS.length && st.ordem.some((i) => !st.alunos[i]?.auto && st.alunos[i]?.emoji === emoji)) return { ok: false, erro: "Essa figurinha já foi escolhida. Escolha outra." };
  if (st.fase !== "entrada") return { ok: false, erro: "As famílias já foram formadas. Fale com o Mestre." };
  seq = Math.max(seq, ...st.ordem.map((i) => (/^a\d+$/.test(i) ? +i.slice(1) : 0))) + 1;   // ids nunca se repetem, mesmo depois de expulsões
  const id = `a${seq}`;
  localStorage.setItem(CHAVE + ":seq:" + sala.codigo, String(seq));
  dispatch({ t: "entrar", id, nome, forma, emoji });
  return { ok: true, id };
}
function aoAcao(a, id) { if (!st.encerrada && st.alunos[id]) dispatch(a); }

function painel() {
  const raiz = new URL("../", location.href);
  const link = linkAluno(raiz, sala.codigo);
  const telaoLink = linkTelao(raiz, sala.codigo);
  let qr = ""; try { qr = window.MosaicoQR ? window.MosaicoQR.svg(link, { rotulo: "Código QR para entrar na sala " + sala.codigo }) : ""; } catch {}
  app.innerHTML = topo() + `<div class="ent-wrap"><div class="ent-card escuro"><div class="pro-faixa"><div class="pro-qr">${qr}</div>
      <div><p class="ent-rot">Código da sala</p><div class="pro-cod">${sala.codigo}</div><p class="ent-aviso">A turma entra por este código ou pelo QR, sem cadastro.</p></div></div>
      <div class="row pro-convite-acoes"><button class="btn sm sec" id="copiar">Copiar link de entrada</button><a class="btn contorno" href="${telaoLink}" target="_blank" rel="noopener">Abrir telão</a>
      <button class="btn sm sec" id="lib"></button></div><p id="convite-status" class="ent-aviso" role="status"></p><input class="ent-nome" hidden readonly aria-label="Link de entrada" id="link-copiavel" value="${esc(link)}"></div>
    <div id="jogo-host" class="card" style="margin-top:10px"></div>
    <button type="button" id="mestre-float" class="mestre-float" hidden></button>
    <div id="prof" class="card"></div><div id="meu" hidden></div></div>
    <div class="pro-barra"><button class="btn sm red" id="encerrar">Encerrar a aula</button><button class="btn sm sec" id="sair2">Sair do painel</button></div>`;
  const prof = montar(document.getElementById("prof"), () => renderProfessor(st), (a, el) => acaoProfessor(a, el, dispatch), () => {});
  subs.add(() => prof.draw()); prof.draw(true);
  // O criador da sala pode ou não jogar. Se jogar, entra como participante e ganha a aba "Meu jogo" dentro do painel
  // (o painel não sai de cena, então o cérebro da sala continua rodando neste aparelho).
  const locHost = novoLocal();
  const meu = montar(document.getElementById("meu"),
    () => (hostId && st.alunos[hostId] ? `<div class="phone"${temaFamilia(st, hostId)}>${renderAluno(st, hostId, locHost)}</div>` : ""),
    (a, el) => acaoAluno(a, el, { st, id: hostId, loc: locHost, dispatch }),
    (path, v) => setPath(locHost, path, v));
  subs.add(() => meu.draw()); setInterval(() => meu.draw(), 5000);
  let aba = "painel", formAberto = false, assinatura = "";
  const FORMAS = [{ k: "m", l: "Bem-vindo" }, { k: "f", l: "Bem-vinda" }, { k: "n", l: "Tanto faz" }];
  let formaHost = localStorage.getItem("vila-forma") || "";
      let emojiHost = localStorage.getItem("vila-emoji") || "";
  const mostrarAba = (forcar) => {
    const tem = !!hostId;
    if (!tem) aba = "painel";
    document.getElementById("prof").hidden = aba !== "painel";
    document.getElementById("meu").hidden = aba !== "meu";
    document.getElementById("jogo-host").hidden = aba !== "painel";
    const conv = document.querySelector(".ent-wrap > .ent-card"); if (conv) conv.style.display = aba === "meu" ? "none" : "";
    const fl = document.getElementById("mestre-float");
    fl.hidden = !tem; fl.textContent = aba === "meu" ? "Mestre" : "Meu jogo"; fl.setAttribute("aria-label", aba === "meu" ? "Abrir o painel do Mestre" : "Voltar ao meu jogo");
    if (aba === "meu") meu.draw(!!forcar);
  };
  const caixaHost = () => {
    const box = document.getElementById("jogo-host");
    const sig = [hostId, st.fase, formAberto, st.encerrada].join("|");
    if (sig === assinatura) return; assinatura = sig;
    if (hostId && st.alunos[hostId]) {
      box.innerHTML = `<b>Você também está jogando</b> como <b>${esc(st.alunos[hostId].nome)}</b>. Para jogar, toque no botão “Meu jogo”.` + (st.fase === "entrada" ? ` <button class="btn sm sec" id="host-sair">Deixar de jogar</button>` : "");
      const s = document.getElementById("host-sair"); if (s) s.onclick = () => { dispatch({ t: "remover", id: hostId }); formAberto = false; assinatura = ""; caixaHost(); mostrarAba(); };
    } else if (st.fase !== "entrada" || st.encerrada) {
      box.innerHTML = `<span class="faint">Você conduz sem jogar. Só dá para entrar no jogo antes de formar as famílias.</span>`;
    } else if (!formAberto) {
      box.innerHTML = `<b>Você quer jogar também?</b> <span class="faint">É opcional: dá para só conduzir.</span> <button class="btn sm sec" id="host-quero">Quero jogar também</button>`;
      document.getElementById("host-quero").onclick = () => { formAberto = true; assinatura = ""; caixaHost(); };
    } else {
      box.innerHTML = `<b>Entrar na vila como participante</b><label class="ent-field" for="host-nome">Seu nome na sala</label><input class="ent-nome" id="host-nome" maxlength="24" value="${esc(localStorage.getItem("vila-nome") || "")}" placeholder="Seu nome" autocomplete="given-name">
        <div id="host-formas" role="radiogroup" aria-label="Como o jogo deve receber você" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0">${FORMAS.map((x) => `<button type="button" class="btn sec${formaHost === x.k ? " ok on" : ""}" data-forma="${x.k}" role="radio" aria-checked="${formaHost === x.k}">${x.l}</button>`).join("")}</div><div id="host-figs" class="figs-grade" role="radiogroup" aria-label="Figurinha" style="margin:8px 0">${EMOJIS.map((e) => `<button type="button" class="fig${emojiHost === e && !st.ordem.some((i) => !st.alunos[i]?.auto && st.alunos[i]?.emoji === e) ? " on" : ""}${st.ordem.some((i) => !st.alunos[i]?.auto && st.alunos[i]?.emoji === e) ? " ocupada" : ""}" data-emoji="${e}" ${st.ordem.some((i) => !st.alunos[i]?.auto && st.alunos[i]?.emoji === e) ? "disabled" : ""}>${e}</button>`).join("")}</div>
        <p class="ent-erro" id="host-erro" role="alert"></p><div class="row" style="gap:8px"><button class="btn sm" id="host-entrar">Entrar na vila</button><button class="btn sm sec" id="host-cancelar">Cancelar</button></div>`;
      document.querySelectorAll("#host-figs [data-emoji]").forEach((b) => { b.onclick = () => { emojiHost = b.dataset.emoji; document.querySelectorAll("#host-figs [data-emoji]").forEach((o) => o.classList.toggle("on", o === b)); }; });
      document.querySelectorAll("#host-formas [data-forma]").forEach((b) => { b.onclick = () => { formaHost = b.dataset.forma; document.querySelectorAll("#host-formas [data-forma]").forEach((o) => { const on = o === b; o.className = "btn sec" + (on ? " ok on" : ""); o.setAttribute("aria-checked", String(on)); }); }; });
      document.getElementById("host-cancelar").onclick = () => { formAberto = false; assinatura = ""; caixaHost(); };
      document.getElementById("host-entrar").onclick = () => {
        const nome = document.getElementById("host-nome").value.trim(), erro = document.getElementById("host-erro");
        if (!nome) { erro.textContent = "Digite seu nome."; return; }
        if (!formaHost) { erro.textContent = "Escolha: Bem-vindo, Bem-vinda ou Tanto faz."; return; }
        if (!emojiHost) { erro.textContent = "Escolha uma figurinha."; return; }
        if (st.ordem.some((i) => !st.alunos[i]?.auto && String(st.alunos[i]?.nome || "").trim().toLowerCase() === nome.toLowerCase())) { erro.textContent = "Esse nome já está na sala. Use outro nome."; return; }
        seq = Math.max(seq, ...st.ordem.map((i) => (/^a\d+$/.test(i) ? +i.slice(1) : 0))) + 1;
        localStorage.setItem(CHAVE + ":seq:" + sala.codigo, String(seq));
        const id = `a${seq}`;
        localStorage.setItem("vila-emoji", emojiHost);
        dispatch({ t: "entrar", id, nome, forma: formaHost, emoji: emojiHost });
        hostId = id; localStorage.setItem(CHAVE + ":host:" + sala.codigo, id); localStorage.setItem("vila-nome", nome); localStorage.setItem("vila-forma", formaHost);
        formAberto = false; aba = "meu"; assinatura = ""; caixaHost(); mostrarAba(true);
      };
    }
  };
  document.getElementById("mestre-float").onclick = () => { aba = aba === "meu" ? "painel" : "meu"; mostrarAba(true); window.scrollTo(0, 0); };
  subs.add(() => { caixaHost(); mostrarAba(); }); caixaHost(); mostrarAba();
  setInterval(() => prof.draw(), 5000);   // o sinal dos celulares muda sem o estado mudar
  subs.add(() => sala.publicar(st));
  sala.publicar(st);
  const status = document.getElementById("convite-status");
  document.getElementById("copiar").onclick = async () => {
    const campo = document.getElementById("link-copiavel");
    try { await navigator.clipboard.writeText(link); campo.hidden = true; status.textContent = "Link copiado."; }
    catch { campo.hidden = false; campo.focus(); campo.select(); status.textContent = "Selecione e copie o link de entrada."; }
  };
  const lib = document.getElementById("lib");
  const atualizarLib = () => {
    lib.textContent = liberada ? "Fechar novas entradas" : "Reabrir entradas";
    lib.className = "btn sm " + (liberada ? "sec" : "warn");
    lib.disabled = !!st.encerrada || st.fase !== "entrada";
  };
  lib.onclick = async () => {
    lib.disabled = true;
    try {
      await sala.entradaLiberada(!liberada); liberada = !liberada;
      status.textContent = liberada ? "Novas entradas abertas." : "Novas entradas fechadas. Quem já entrou pode voltar.";
    } catch { status.textContent = "Não consegui alterar as entradas. Tente de novo."; }
    atualizarLib();
  };
  atualizarLib(); subs.add(atualizarLib);
  const sairDoPainel = async () => {
    if (!st.encerrada && !confirm("Sair sem encerrar a aula? O telão e os celulares precisarão esperar até você voltar ao painel.")) return;
    sala.encerrar(); const b = await conectar(); await b.sair(); location.href = "../index.html";
  };
  document.getElementById("sair2").onclick = sairDoPainel;
  // R44: encerrar a aula para todos (reabrir desfaz); a barra fica sempre visível, mesmo rolando a tela
  const enc = document.getElementById("encerrar");
  enc.onclick = async () => {
    if (st.encerrada) { dispatch({ t: "reabrir" }); return; }
    if (!confirm("Encerrar a aula para todos? O telão e os celulares mostram “Aula encerrada”. Os dados ficam guardados e você pode reabrir depois.")) return;
    try { await sala.entradaLiberada(false); }
    catch { status.textContent = "Não consegui encerrar a aula. Tente de novo."; return; }
    liberada = false; dispatch({ t: "encerrar" });
  };
  const barra = () => { enc.textContent = st.encerrada ? "Reabrir a aula" : "Encerrar a aula"; enc.className = "btn sm " + (st.encerrada ? "ok" : "red"); };
  subs.add(barra); barra();
  // os vizinhos automáticos jogam sempre; na sala real, quem roda isto é o aparelho de quem conduz
  const locs = {};
  setInterval(() => {
    if (st.encerrada) return;
    for (const id of st.ordem) {
      if (!st.alunos[id]?.auto) continue;
      const i = 500 + +id.slice(1);
      locs[id] ??= Object.assign(novoLocal(), { perfil: perfilBot(i), papelBully: papelBully(i) });
      passoAuto(st, id, locs[id], dispatch);
    }
  }, 600);
  window.__sala = { get st() { return st; }, dispatch, codigo: sala.codigo };
}

(async () => {
  const b = await conectar();
  const u = await b.usuario();
  if (u && (await b.ehMestre(u.email))) preparar(); else telaLogin();
})();
