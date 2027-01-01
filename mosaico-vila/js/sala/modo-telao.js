// Telão: só lê o que quem conduz publica. Abre pelo link ?sala=CÓDIGO (ou digitando o código) e ocupa a tela toda.
import { renderTelao } from "../views/telao.js";
import { ouvirEstado, marcarPresencaTelao, lerSala, normalizar } from "./transporte.js";

import { codigoValido, formularioCodigo, linkAluno, mensagemCodigo } from "./entrada.js";

const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const codigo = normalizar(new URLSearchParams(location.search).get("sala"));

function pedirCodigo(msg) {
  document.body.classList.remove("so-telao");
  app.innerHTML = `<div class="tl-entrada"><form class="ent-card escuro" style="max-width:420px;width:100%" novalidate><p class="ent-rot">Telão</p><h2>Qual é o código da sala?</h2>
    <label class="ent-field" for="cod">Código da sala</label><input class="ent-cod" id="cod" value="${esc(codigo)}" maxlength="5" placeholder="CÓDIGO" autocomplete="off" autocapitalize="characters" aria-describedby="erro">
    <button class="btn block" type="submit">Abrir telão</button><p class="ent-erro" id="erro" role="alert">${esc(msg || "")}</p><a class="ent-link" href="../index.html">Voltar à abertura</a></form></div>`;
  const c = document.getElementById("cod"), erro = document.getElementById("erro");
  formularioCodigo(c, (cod) => {
    erro.textContent = mensagemCodigo(cod);
    if (codigoValido(cod)) location.search = "?sala=" + cod;
  });
  c.addEventListener("input", () => { erro.textContent = ""; });
}

async function ligar() {
  let info;
  try { info = await lerSala(codigo); } catch { pedirCodigo("Não consegui verificar a sala. Confira a conexão e tente novamente."); return; }
  if (!info) { pedirCodigo("Sala não encontrada. Confira o código."); return; }
  document.body.classList.add("so-telao");
  app.innerHTML = `<div class="telao" id="telao"><button class="btn sm sec fsbtn" id="fs">⛶ Tela cheia</button><div id="telaoIn"></div></div>`;
  const telao = document.getElementById("telao"), tin = document.getElementById("telaoIn"), fs = document.getElementById("fs");
  const link = linkAluno(new URL("../", location.href), codigo);
  let qr = ""; try { qr = window.MosaicoQR ? window.MosaicoQR.svg(link, { rotulo: "Código QR para entrar na sala " + codigo }) : ""; } catch {}
  let ultimo = null;
  let bloqueado = false, parar;
  const escuta = ouvirEstado(codigo, (st) => {
    if (bloqueado) return;
    if (st.semTelao) {
      bloqueado = true;
      parar?.();
      pedirCodigo("Esta sala usa só os celulares. Entre como participante pela abertura do jogo.");
      return;
    }
    if (!ultimo) marcarPresencaTelao(codigo);
    ultimo = st;
    tin.innerHTML = renderTelao(st, qr ? `<div class="pro-qr">${qr}</div>` : "");
    telao.dataset.ano = st.ano || 1;
  }, () => pedirCodigo("Não consegui abrir o telão desta sala."));
  parar = await escuta;
  if (bloqueado) parar?.();
  fs.onclick = () => {
    if (document.fullscreenElement || telao.classList.contains("cheio")) { if (document.fullscreenElement) document.exitFullscreen(); telao.classList.remove("cheio"); }
    else if (telao.requestFullscreen) telao.requestFullscreen().catch(() => telao.classList.add("cheio"));
    else telao.classList.add("cheio");
    setTimeout(() => { fs.textContent = document.fullscreenElement || telao.classList.contains("cheio") ? "✕ Sair da tela cheia" : "⛶ Tela cheia"; }, 50);
  };
  let t = 0; const mostra = () => { telao.classList.add("mostra-fs"); clearTimeout(t); t = setTimeout(() => telao.classList.remove("mostra-fs"), 2500); };
  ["mousemove", "touchstart", "pointerdown"].forEach((ev) => telao.addEventListener(ev, mostra, { passive: true }));
  window.__telao = { get st() { return ultimo; } };
}

if (codigoValido(codigo)) ligar(); else pedirCodigo(codigo ? mensagemCodigo(codigo) : "");
