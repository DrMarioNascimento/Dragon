// taxa de vitória com mais partidas (alvos de dificuldade). uso: node tools/taxa.mjs perfil nivel n [chave=valor do piloto ou da partida]
import { joga, PILOTOS } from './ficha.mjs'; import { AJ } from '../src/config.js';
const [pf, nv, n, ...ex] = process.argv.slice(2); const N = +n || 30; const extra = Object.fromEntries(ex.map((a) => a.split('=')).map(([k, v]) => [k, isNaN(+v) ? v : +v]));
if (extra.teto !== undefined) { AJ.teto = extra.teto; delete extra.teto; } if (extra.retorno !== undefined) { AJ.retorno = extra.retorno; delete extra.retorno; } const base = extra.base || 77000; delete extra.base; const estr = extra.estrategia; delete extra.estrategia; const modos = (extra.modo || 'dominio,zero,resgate').split(','); delete extra.modo; const out = [];
for (const modo of modos) { let v = 0; for (let k = 0; k < N; k++) v += joga(Object.assign({ modo, nivel: +nv, seed: base + k * 53, piloto: Object.assign({}, PILOTOS[pf], estr ? { estrategia: estr } : {}) }, extra)).venceu; out.push(modo + ' ' + (v / N * 100).toFixed(0) + '%'); }
console.log(pf, 'nível', nv, estr || '', JSON.stringify(extra), '→', out.join(' · '));
