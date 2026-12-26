// Teste de fumaça antes de publicar: uma partida inteira de cada missão no motor, sem tela. Sai com erro se algo quebrar.
import { joga, PILOTOS } from './ficha.mjs';
let ok = true;
for (const modo of ['dominio', 'zero', 'resgate']) for (const piloto of [null, PILOTOS.mediano]) {
  try { const r = joga({ modo, nivel: 2, seed: 4242, piloto }); if (!(r.dur > 20) || r.m.fase !== 'fim') { ok = false; console.log('FALHOU', modo, 'não terminou', r.dur); } else console.log('ok', modo, piloto ? 'com piloto' : 'sem comando', Math.round(r.dur) + ' s', r.placar.join(' x ')); }
  catch (e) { ok = false; console.log('FALHOU', modo, e.message); }
}
process.exit(ok ? 0 : 1);
