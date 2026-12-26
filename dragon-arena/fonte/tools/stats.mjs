// Muitas partidas só com virtuais: resumo por modo (quem vence, como as rodadas terminam).
import fs from 'node:fs'; import { World } from '../src/world.js'; import { Mapa, Partida } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa);
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))); const N = +(args.n || 12); const nivel = +(args.nivel ?? 2);
for (const modo of (args.modo || 'dominio,zero,resgate').split(',')) {
  const motivos = {}; let v = [0, 0, 0], dur = 0, presos = 0, papel = { a: 0, b: 0, na: 0, nb: 0 }, ext = 0, rod = 0, pont = [];
  for (let k = 0; k < N; k++) { const m = new Partida(world, mapa, { modo, humano: false, nivel, seed: 9000 + k * 131, trocaBases: !!args.troca }); let p = 0; while (m.fase !== 'fim' && p++ < 30 * 800) { m.passo(); m.ev.length = 0; } const w = m.vencedor(); v[w < 0 ? 2 : w]++; dur += m.t; presos += m.presos || 0; pont.push(m.placar.map(Math.round).join('×'));
    for (const h of m.historico) { motivos[h.motivo] = (motivos[h.motivo] || 0) + 1; rod++; if (modo === 'zero') { const A = h.detalhe.ativa; papel.a += h.pontos[A]; papel.b += h.pontos[1 - A]; } if (modo === 'resgate') { const R = h.detalhe.resgate; papel.a += h.pontos[R]; papel.b += h.pontos[1 - R]; ext += h.detalhe.extraidas; } } }
  console.log(`${modo}: time0 ${v[0]} · time1 ${v[1]} · empates ${v[2]} | duração média ${(dur / N).toFixed(0)} s | destravamentos ${presos}`);
  console.log('   fins de rodada:', JSON.stringify(motivos)); if (modo === 'zero') console.log(`   média por rodada: ativação ${(papel.a / rod).toFixed(0)} · desativação ${(papel.b / rod).toFixed(0)}`); if (modo === 'resgate') console.log(`   média por rodada: resgate ${(papel.a / rod).toFixed(0)} · contenção ${(papel.b / rod).toFixed(0)} · extraídas ${(ext / rod).toFixed(2)} de 3`);
  console.log('   placares:', pont.join('  '));
}
