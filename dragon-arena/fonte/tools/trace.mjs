import fs from 'node:fs'; import { World } from '../src/world.js'; import { Mapa, Partida } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa);
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const m = new Partida(world, mapa, { modo: args.modo, humano: false, nivel: 2, seed: +args.seed });
const ate = +(args.ate || 60), cada = +(args.cada || 5); let prox = 0;
while (m.fase !== 'fim' && m.t < ate) { m.passo(); for (const e of m.ev) if (!['tiro', 'impacto', 'recarga', 'esquiva', 'acerto'].includes(e.t)) console.log(m.t.toFixed(1), e.t, JSON.stringify(e, (k, v) => (v && v.isVector3 ? undefined : (k === 'detalhe' ? undefined : v))).slice(0, 110)); m.ev.length = 0;
  if (m.t >= prox) { prox += cada; console.log(m.t.toFixed(0) + 's', m.fase, m.ch.map((c) => `${c.id}${c.estado[0]}${c.hp}(${c.pos.x.toFixed(0)},${c.pos.y.toFixed(0)},${c.pos.z.toFixed(0)})${JSON.stringify(m.cerebros[c.id].meta || {}).replace(/"/g, '').slice(0, 40)}`).join(' ')); } }
