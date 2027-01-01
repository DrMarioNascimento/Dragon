// Onde os personagens virtuais travam: roda muitas partidas e agrupa os pontos de destravamento.
import fs from 'node:fs'; import { World } from '../src/world.js'; import { Mapa, Partida } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa);
const N = +(process.argv[2] || 20); const G = {}; let tot = 0, part = 0, com = 0;
for (const modo of ['dominio', 'zero', 'resgate']) for (let k = 0; k < N; k++) { const m = new Partida(world, mapa, { modo, humano: false, nivel: k % 3, seed: 4000 + k * 97 }); let p = 0; while (m.fase !== 'fim' && p++ < 30 * 800) { m.passo(); m.ev.length = 0; } part++; if (m.presos) com++; for (const l of m.presoLog || []) { tot++; const key = `${Math.round(l[0])},${l[1].toFixed(1)},${Math.round(l[2])}`; (G[key] || (G[key] = { n: 0, para: l.slice(3), modo: {} })).n++; G[key].modo[modo] = (G[key].modo[modo] || 0) + 1; } }
console.log(`partidas ${part} · com destravamento ${com} · destravamentos ${tot}`);
for (const [k, v] of Object.entries(G).sort((a, b) => b[1].n - a[1].n).slice(0, 14)) console.log(k.padEnd(16), String(v.n).padStart(3), '→', v.para.join(','), JSON.stringify(v.modo));
