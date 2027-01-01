/* Executa os scripts publicados da Mesa. Só o acesso ao SDK remoto é
   substituído, para inspecionar as leituras e escritas sem usar uma sala real. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const ler = nome => readFileSync(new URL('../jogos/a-manha-do-carro-forte/a-mesa/'+nome, import.meta.url), 'utf8');
export function carregarMesa(nome, fs = {}) {
  const storage = new Map();
  const window = { MOSAICO_ROOM: { role: 'master', code: 'AB23CD' } };
  const cliente = { fs, db: {}, auth: { currentUser: { uid: 'mestre', isAnonymous: false } } };
  const fonte = ler(nome);
  assert.match(fonte, /let api = null;/);
  runInNewContext(fonte.replace('let api = null;', 'let api = cliente;'), {
    window, cliente, console, URLSearchParams,
    sessionStorage: { setItem: (k,v) => storage.set(k,v), getItem: k => storage.get(k) },
  }, { filename: nome });
  return { window, storage };
}

export function prepararPonte() {
  const gravacoes = [];
  const docs = new Map();
  const gravar = (tipo, caminho, dados) => {
    const valor = structuredClone(dados);
    gravacoes.push({ tipo, caminho, valor });
    docs.set(caminho, { ...docs.get(caminho), ...valor });
  };
  const { window, storage } = carregarMesa('celular-para-noite.js', {
    doc: (_, ...partes) => partes.join('/'),
    runTransaction: async (_, executar) => executar({
      get: async ref => ({ exists: () => docs.has(ref), data: () => docs.get(ref) }),
      set: (ref, dados) => gravar('criar', ref, dados),
      update: (ref, dados) => gravar('atualizar', ref, dados),
    }),
    updateDoc: (ref, dados) => gravar('marcar', ref, dados),
  });
  return { ponte: window.MosaicoCelularParaNoite, storage, docs, gravacoes };
}
