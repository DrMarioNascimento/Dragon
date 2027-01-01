// O formulário só aparece depois de verificar a conta e a lista de mestres.
// O código e a sala são criados unicamente na confirmação do formulário.
const marca = `<header class="marca-vila">
  <img src="../assets/icones/app-mosaico-vila.webp" alt="" width="44" height="44">
  <div><span class="legenda-vila">Mosaico Vila</span><strong>Mestre da sala</strong></div>
</header>`;
function mensagem(e) {
  switch (e?.code) {
    case "auth/popup-closed-by-user": case "auth/cancelled-popup-request": return "A janela do Google foi fechada. Toque para entrar novamente.";
    case "auth/popup-blocked": return "O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.";
    case "auth/unauthorized-domain": return "O Firebase ainda não autorizou o login do Google neste endereço.";
    case "auth/network-request-failed": case "unavailable": return "Sem conexão com o serviço. Verifique a rede e tente novamente.";
    case "permission-denied": return "Não foi possível verificar a permissão desta conta. Tente novamente com uma conta de mestre.";
    default: return "Não foi possível concluir o acesso. Confira sua conexão e tente novamente.";
  }
}

export async function iniciarAcesso(app, conectar, aoAutorizar) {
  document.body.classList.add("pre-vila");
  app.innerHTML = `<main class="preparo login-vila">${marca}
    <h1>Entrar como mestre</h1>
    <p>Use a conta Google autorizada para configurar ou retomar uma sala.</p>
    <button type="button" class="acao-vila" id="google" disabled>Conectando…</button>
    <p class="aviso-erro" role="alert" id="erro"></p>
    <a class="link-vila" href="../index.html">Voltar</a></main>`;
  const botao = app.querySelector("#google"), aviso = app.querySelector("#erro");
  let banco;
  function pronto() {
    botao.disabled = false;
    botao.innerHTML = '<img src="../assets/icones/cadeado-fechado.png" alt="" width="24" height="24">Entrar com Google';
  }
  async function validar(u) {
    if (u && await banco.ehMestre(u.email)) { aoAutorizar(banco, u); return; }
    if (u) {
      await banco.sair();
      aviso.textContent = "Esta conta não está na lista de mestres autorizados. Escolha outra conta.";
    }
    pronto();
  }
  try {
    banco = await conectar();
    // A janela precisa abrir no próprio toque, especialmente no Safari.
    botao.onclick = async () => {
      aviso.textContent = "";
      botao.disabled = true;
      botao.textContent = "Verificando acesso…";
      try { await validar(await banco.entrarGoogleNoToque()); }
      catch (e) { aviso.textContent = mensagem(e); pronto(); }
    };
    await validar(await banco.usuario());
  } catch (e) {
    aviso.textContent = mensagem(e);
    botao.disabled = false;
    botao.textContent = "Tentar novamente";
    botao.onclick = () => location.reload();
  }
}

const escolha = (id, titulo, detalhe, ativo = false) => `<label class="preferencia" for="${id}">
  <span><b>${titulo}</b><small>${detalhe}</small></span>
  <input type="checkbox" role="switch" id="${id}" ${ativo ? "checked" : ""}>
</label>`;

export function configurar(app, abrir, recuperavel) {
  app.innerHTML = `<main class="preparo">${marca}
    <h1>Como será esta partida?</h1>
    <button type="button" id="retomar" class="acao-vila secundaria" hidden>Retomar minha sala</button>
    <form id="configurar">
      <fieldset><legend>Como você conduz</legend>
        <div class="conducao">
          <label><input type="radio" name="conducao" id="so-celular" checked><span>Só celular</span></label>
          <label><input type="radio" name="conducao" id="usa-telao"><span>Celular + telão</span></label>
        </div>
        <p id="orientacao" aria-live="polite"></p>
      </fieldset>
      <div class="preferencias">
        <label class="preferencia" for="previstos">
          <span><b>Pessoas previstas</b><small>Opcional. Inclua você se jogar.</small></span>
          <input type="number" id="previstos" min="2" max="40" step="1" inputmode="numeric" placeholder="2 a 40">
        </label>
        ${escolha("jogar-tambem", "Também quero jogar", "Escolha nome e figurinha a seguir.")}
        ${escolha("conversas-curtas", "Conversas curtas", "60 s antes do voto e 30 s em família nos anos 4 e 5.")}
        ${escolha("carta-ano4", "Carta do ano 4", "Desafio de sorte ou confiança.", true)}
      </div>
      <p class="aviso-erro" id="erro" role="alert"></p>
      <button type="submit" class="acao-vila" id="criar">Criar sala e continuar</button>
      <a class="link-vila" href="../index.html" id="cancelar">Cancelar</a>
    </form>
  </main>`;
  const el = id => app.querySelector("#" + id);
  const retomar = el("retomar"), form = el("configurar"), criar = el("criar");
  const orientar = () => {
    el("orientacao").textContent = el("usa-telao").checked
      ? "A sala começa fechada. Abra o telão e toque em “Liberar entrada” no seu painel."
      : "Entrada aberta. Mostre o código ou o QR no seu aparelho.";
  };
  orientar();
  form.onchange = orientar;
  async function confirmar(codigo) {
    if (criar.disabled) return;
    criar.disabled = retomar.disabled = true;
    const opcoes = { previstos: el("previstos").valueAsNumber || null, semTelao: el("so-celular").checked, curto: el("conversas-curtas").checked,
      semTroco: !el("carta-ano4").checked, jogar: el("jogar-tambem").checked };
    el("erro").textContent = "";
    const botao = codigo ? retomar : criar, rotulo = botao.textContent;
    botao.textContent = codigo ? "Retomando…" : "Criando sala…";
    el("cancelar").hidden = true;
    form.inert = true;
    try { await abrir(codigo, opcoes); }
    catch (e) {
      form.inert = false;
      botao.textContent = rotulo;
      criar.disabled = retomar.disabled = false;
      el("cancelar").hidden = false;
      el("erro").textContent = e.code ? mensagem(e) : e.message || "Não consegui abrir a sala. Tente novamente.";
    }
  }
  form.onsubmit = e => { e.preventDefault(); confirmar(null); };
  recuperavel.then(codigo => {
    if (!codigo || !retomar.isConnected) return;
    retomar.hidden = false;
    retomar.onclick = () => confirmar(codigo);
  }).catch(() => {
    if (form.isConnected) el("erro").textContent = "Não consegui consultar a sala anterior. Recarregue a página para tentar retomá-la.";
  });
}
