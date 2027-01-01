/* Os módulos da Mesa e dos três desafios sensoriais são carregados
   por documentos distintos, mas precisam receber a mesma edição. */

import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const ARQUIVOS = [
  "MOSAICO-mesa.html",
  "MOSAICO-26-a-janela-do-norte.html",
  "MOSAICO-26-a-sala-as-escuras.html",
  "MOSAICO-26-vidro-embacado.html"
];

function carimbos() {
  const achados = [];
  for (const nome of ARQUIVOS) {
    const texto = readFileSync(new URL(`../jogos/casa-da-costa/a-mesa/${nome}`, import.meta.url), "utf8");
    const re = /src="(js\/[^"?]+)\?v=([^"]+)"/g;
    let m;
    while ((m = re.exec(texto)) !== null) {
      achados.push({ arquivo: nome, modulo: m[1], versao: m[2] });
    }
  }
  return achados;
}

test("todo módulo carregado pelo ?v= traz um carimbo", () => {
  const achados = carimbos();
  const essenciais = ['js/mosaico-v5.js','js/qr.js','js/casa-firebase-room-bridge.js'];
  for (const arquivo of ARQUIVOS) {
    const esperados = arquivo === ARQUIVOS[0] ? essenciais : ['js/tarefa-sensor.js'];
    for (const modulo of esperados) {
      assert.equal(achados.filter(a => a.arquivo===arquivo && a.modulo===modulo).length,1,
        arquivo + ' deve carregar uma versão explícita de ' + modulo);
    }
  }
});

test("Mesa e sensores usam a mesma versão em todos os scripts locais versionados", () => {
  const achados = carimbos();
  const versoes = [...new Set(achados.map(a => a.versao))];
  const mapa = achados.map(a => `  ${a.arquivo} → ${a.modulo} = ${a.versao}`).join("\n");
  assert.equal(versoes.length, 1,
    `os carimbos divergiram (${versoes.join(", ")}). Ao publicar, todos os ` +
    `?v= sobem juntos, senão o aparelho serve do cache um módulo antigo ao ` +
    `lado do HTML novo:\n${mapa}`);
});

test("o carimbo lido em window.MOSAICO_VERSAO é o mesmo das tags", () => {
  const html = readFileSync(new URL("../jogos/casa-da-costa/a-mesa/MOSAICO-mesa.html", import.meta.url), "utf8");
  const daTag = /src="js\/mosaico-v5\.js\?v=([^"]+)"/.exec(html);
  assert.ok(daTag, "não encontrei a tag de js/mosaico-v5.js com ?v=");
  assert.ok(/querySelector\('script\[src\*="mosaico-v5\.js"\]'\)/.test(html),
    "window.MOSAICO_VERSAO deixou de ler a tag do mosaico-v5.js. " +
    "Se a fonte do carimbo mudou, este teste precisa mudar junto.");
});
