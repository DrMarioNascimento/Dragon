import fs from 'node:fs'; import { World } from '../src/world.js'; import { Mapa, Partida } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa);
const cont = new Map(); let tot = 0, seg = 0;
for (const modo of ['dominio', 'zero', 'resgate']) for (let k = 0; k < 5; k++) { const m = new Partida(world, mapa, { modo, humano: false, nivel: 2, seed: 500 + k * 31 }); let p = 0; while (m.fase !== 'fim' && p++ < 30 * 700) { m.passo(); m.ev.length = 0; } seg += m.t; for (const q of m.presoLog || []) { const key = `${Math.round(q[0])},${Math.round(q[1] * 2) / 2},${Math.round(q[2])} → ${q[3]},${q[4]},${q[5]}`; cont.set(key, (cont.get(key) || 0) + 1); tot++; } }
console.log('destravamentos:', tot, 'em', seg.toFixed(0), 's de jogo'); console.log([...cont].sort((a, b) => b[1] - a[1]).slice(0, 14).map((e) => e[1] + '× ' + e[0]).join('\n'));
