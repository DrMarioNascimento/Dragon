import assert from 'node:assert/strict';
import { criarColecoes } from '../js/sala/colecoes.js';
import { JOGO } from '../js/sala/entrada.js';

const salas = {
  'salas/ANT01': { jogo: JOGO },
  'salas/ETIC1': { jogo: 'mosaico-vila-etica' },
  'salas-vila/NOV01': { jogo: JOGO },
  'salas-vila/LIMP1': { jogo: JOGO, limpandoEm: {} },
};
const path = (_, ...partes) => partes.join('/');
const fs = { doc: path, collection: path, getDocFromServer: async id => ({ data: () => salas[id] }) };
const rotas = criarColecoes(fs, {}, 'salas-vila', d => d.jogo === JOGO);
assert.equal(rotas.ref('config/mestres'), 'config/mestres');
assert.equal(rotas.ref('salas/AB123'), 'salas-vila/AB123');
await rotas.preparar('NOV01');
assert.equal(rotas.colecao('salas/NOV01/pedidos'), 'salas-vila/NOV01/pedidos');
await rotas.preparar('ANT01');
assert.equal(rotas.ref('salas/ANT01/pub/estado'), 'salas/ANT01/pub/estado');
assert.equal(await rotas.ler('salas/ETIC1'), null);
await assert.rejects(rotas.preparar('ETIC1'));
await assert.rejects(rotas.preparar('LIMP1'));
console.log('ok códigos novos, antigos, de outra edição e em limpeza');
