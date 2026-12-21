/* Os três acessos compartilham o mesmo código; os destinos de aluno e telão não se confundem. */
export const JOGO = "mosaico-vila";
export const normalizar = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
export const codigoValido = (c) => /^[A-Z0-9]{5}$/.test(c);
export const linkAluno = (raiz, codigo) => link(raiz, "aluno", codigo);
export const linkTelao = (raiz, codigo) => link(raiz, "telao", codigo);
function link(raiz, papel, codigo) {
  const url = new URL(papel + "/index.html", raiz);
  url.searchParams.set("sala", codigo);
  return url.href;
}
export function formularioCodigo(input, submit) {
  input.addEventListener("input", () => {
    input.value = normalizar(input.value);
    input.removeAttribute("aria-invalid");
  });
  input.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const codigo = normalizar(input.value);
    if (!codigoValido(codigo)) {
      input.setAttribute("aria-invalid", "true");
      input.focus();
    }
    submit(codigo);
  });
}
export function mensagemCodigo(codigo) {
  return codigoValido(codigo) ? "" : "Digite o código de 5 letras ou números.";
}
