// Partidas inteiras só com personagens virtuais, sem tela: confere regras, travamentos e equilíbrio.
import fs from 'node:fs';
import { World } from '../src/world.js'; import { Mapa, Partida } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const t0 = Date.now(); const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa);
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const modos = (args.modo || 'dominio,zero,resgate').split(','); const N = +(args.n || 3); const nivel = +(args.nivel ?? 2); const verb = !!args.v;
if (args.mapa) { console.log('carregou em', Date.now() - t0, 'ms'); console.log('setores:', mapa.setores.map((s) => `${s.nome} ${s.peso}%`).join(' | ')); const dA = mapa.setores.map((s) => (mapa.distancia(mapa.bases[0].nos[1], s.centro) / 4).toFixed(1)), dB = mapa.setores.map((s) => (mapa.distancia(mapa.bases[1].nos[1], s.centro) / 4).toFixed(1)); console.log('segundos da base A:', dA.join(' ')); console.log('segundos da base B:', dB.join(' ')); let wa = 0, wb = 0; mapa.setores.forEach((s, i) => { if (+dA[i] < +dB[i]) wa += s.peso; else wb += s.peso; }); console.log('peso mais perto de A:', wa, '| de B:', wb);
  for (const [nome, l] of [['zero', mapa.zero], ['vitimas', mapa.vitimas], ['portais', mapa.portais]]) console.log(nome + ':', l.map((z) => `${z.nome}(${z.pos.x.toFixed(1)},${z.pos.y.toFixed(1)},${z.pos.z.toFixed(1)}|A${(mapa.distancia(mapa.bases[0].nos[1], z.no) / 4).toFixed(0)}s B${(mapa.distancia(mapa.bases[1].nos[1], z.no) / 4).toFixed(0)}s)`).join(' ')); }
for (const modo of modos) for (let k = 0; k < N; k++) {
  const seed = 1000 + k * 77 + modo.length; const m = new Partida(world, mapa, { modo, humano: false, nivel, seed, equipes: [['fogo', 'gelo'], ['gelo', 'agua'], ['agua', 'fogo']][k % 3] });
  let passos = 0, presos = 0; const ev = {}; const t1 = Date.now(); let nan = false;
  while (m.fase !== 'fim' && passos < 30 * 900) { m.passo(); passos++; for (const e of m.ev) { ev[e.t] = (ev[e.t] || 0) + 1; if (verb && ['fimRodada', 'captura', 'ativado', 'nucleo', 'desativado', 'extraida', 'vitimaCom', 'reanimado', 'zero', 'saiu', 'painelAbre'].includes(e.t)) console.log('  ', m.t.toFixed(1), e.t, JSON.stringify(e, (kk, v) => (v && v.isVector3 ? undefined : v)).slice(0, 150)); } m.ev.length = 0; for (const c of m.ch) if (!isFinite(c.pos.x + c.pos.y + c.pos.z)) nan = true; }
  const ms = Date.now() - t1; const st = m.ch.map((c) => `${c.nome}:${c.st.acertos}/${c.st.tiros}`).join(' ');
  console.log(`${modo} #${k} seed=${seed} ${m.fase} ${m.t.toFixed(0)}s placar ${m.placar.map(Math.round).join('×')} | ${m.historico.map((h) => h.motivo + ' ' + h.pontos.map(Math.round).join('×')).join(' ; ')} | ${(ms / passos).toFixed(2)} ms/passo${nan ? ' NaN!' : ''}`);
  console.log('    eventos', JSON.stringify(ev), '| precisão', st, '| andou', m.ch.map((c) => c.andou.toFixed(0)).join(','), '| destravados', m.presos || 0);
  if (modo === 'dominio') { const d = m.historico[0].detalhe; console.log('    bruto', d.bruto, 'mortes', d.mortes, 'fator', d.fator, 'domínio médio', d.dominioMedio, 'trocas de liderança', d.trocas); }
}
