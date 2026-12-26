import fs from 'node:fs'; import { World } from '../src/world.js'; import { Mapa, Partida } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa);
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const T = [0, 1].map(() => ({ tiros: 0, acertos: 0, quedas: 0, andou: 0, v: 0, conq: 0, bruto: 0 })); const N = +(args.n || 16); const porPerfil = {};
for (let k = 0; k < N; k++) { const m = new Partida(world, mapa, { modo: 'dominio', humano: false, nivel: 2, seed: (+args.base || 4000) + k * 53, trocaBases: k % 2 === 1 }); let p = 0; while (m.fase !== 'fim' && p++ < 30 * 400) { m.passo(); m.ev.length = 0; }
  for (const c of m.ch) { const t = T[c.time]; t.tiros += c.st.tiros; t.acertos += c.st.acertos; t.quedas += c.st.quedas; t.andou += c.andou; const pp = porPerfil[c.perfil] || (porPerfil[c.perfil] = { n: 0, q: 0, e: 0, o: 0 }); pp.n++; pp.q += c.st.quedas; pp.e += c.st.elim; pp.o += c.st.objetivo; }
  const w = m.vencedor(); if (w >= 0) T[w].v++; const d = m.historico[0].detalhe; T[0].conq += d.conquistas[0]; T[1].conq += d.conquistas[1]; T[0].bruto += d.bruto[0]; T[1].bruto += d.bruto[1]; }
for (const t of [0, 1]) console.log('time', t, 'vitórias', T[t].v, 'precisão', (T[t].acertos / T[t].tiros * 100).toFixed(0) + '%', 'tiros', T[t].tiros, 'quedas', T[t].quedas, 'andou', T[t].andou.toFixed(0), 'conquistas', T[t].conq, 'bruto médio', (T[t].bruto / N).toFixed(0));
console.log(Object.entries(porPerfil).map(([k, v]) => `${k}: quedas ${(v.q / v.n).toFixed(1)} elim ${(v.e / v.n).toFixed(1)} obj ${(v.o / v.n).toFixed(1)}`).join(' | '));
