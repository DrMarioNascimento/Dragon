// Diagnóstico por rodada de Zero e Rescue: por que cada rodada acaba e quanto cada papel pontua.
import { joga, PILOTOS } from './ficha.mjs';
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))); const N = +(args.n || 20); const modo = args.modo || 'zero'; const pf = args.piloto; const nv = +(args.nivel ?? 2); const base = +(args.base || 9000);
const mot = {}; let pa = 0, pb = 0, n = 0, ach = [], rest = [], sa = 0, fora = 0, salvo = 0, parado = 0, T = 0, venc = 0; const papel = { a: [0, 0], b: [0, 0] };
for (let k = 0; k < N; k++) {
  const o = { modo, nivel: nv, seed: base + k * 131 }; if (pf) o.piloto = Object.assign({}, PILOTOS[pf], args.estrategia ? { estrategia: args.estrategia } : {}); else o.humano = false;
  const r = joga(o); venc += r.venceu;
  for (const h of r.hist) { mot[h.motivo] = (mot[h.motivo] || 0) + 1; const d = h.detalhe || {}; const A = modo === 'zero' ? d.ativa : d.resgate; if (A !== undefined) { pa += h.pontos[A]; pb += h.pontos[1 - A]; n++; if (pf) { const eu = r.meu === A ? 'a' : 'b'; papel[eu][0] += h.pontos[r.meu]; papel[eu][1]++; } } if (d.achouEm != null) ach.push(d.achouEm); if (d.restou != null) rest.push(d.restou); }
}
const med = (a) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(0) : '-';
console.log(modo, 'nível', nv, pf || 'só virtuais', '·', N, 'partidas'); console.log(mot);
console.log('média por rodada: papel A (ativação/resgate)', (pa / n).toFixed(0), '· papel B', (pb / n).toFixed(0), '· achou em', med(ach), 's (' + ach.length + '/' + n + ') · restou', med(rest));
if (pf) console.log('jogador: vence', (venc / N * 100).toFixed(0) + '%', '· no papel A', (papel.a[0] / papel.a[1]).toFixed(0), '· no papel B', (papel.b[0] / papel.b[1]).toFixed(0));
