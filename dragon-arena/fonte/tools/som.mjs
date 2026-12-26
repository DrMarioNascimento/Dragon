// Conferência objetiva dos sons (sem ouvir): cada som é desenhado fora do tempo real e medido.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
const R = await p.evaluate(async () => {
  const S = __J.som; const nomes = ['tiro', 'tiroLonge', 'acerto', 'dano', 'recarga', 'vazio', 'esquiva', 'captura', 'perda', 'ajuda', 'confirma', 'alerta', 'queda', 'conta', 'vai', 'fim', 'toque']; const out = {};
  const mede = async (lista, vol = 0.8) => { const sr = 44100; const ctx = new OfflineAudioContext(1, sr * 1.4, sr); const velho = [S.ctx, S.g, S.a.volume]; S.ctx = ctx; S.g = ctx.createGain(); S.g.gain.value = 2.4; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.1; S.g.connect(lim); lim.connect(ctx.destination); S.a.volume = vol; for (const n of lista) S.toca(n); const buf = await ctx.startRendering(); [S.ctx, S.g, S.a.volume] = velho; const d = buf.getChannelData(0); let pico = 0, soma = 0, ini = -1, fim = 0, cruz = 0, ant = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pico) pico = v; if (v > 0.004) { if (ini < 0) ini = i; fim = i; soma += d[i] * d[i]; if ((d[i] > 0) !== (ant > 0)) cruz++; ant = d[i]; } } const dur = ini < 0 ? 0 : (fim - ini) / sr; return { pico: +pico.toFixed(3), rms: +(Math.sqrt(soma / Math.max(1, fim - ini))).toFixed(3), dur: +dur.toFixed(2), hz: dur ? Math.round(cruz / 2 / dur) : 0 }; };
  for (const n of nomes) out[n] = await mede([n]);
  out._tresJuntos = await mede(['dano', 'tiro', 'fim'], 1); out._mudo = await mede(['fim'], 0); out._semNome = await mede(['naoexiste']);
  return out;
});
const nomes = Object.keys(R).filter((k) => !k.startsWith('_')); let iguais = [];
for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) { const a = R[nomes[i]], c = R[nomes[j]]; if (Math.abs(a.dur - c.dur) < 0.03 && Math.abs(a.hz - c.hz) / Math.max(a.hz, c.hz, 1) < 0.1) iguais.push(nomes[i] + '≈' + nomes[j]); }
for (const n of nomes) console.log(n.padEnd(10), JSON.stringify(R[n]));
console.log('inaudíveis (pico < 0,03):', nomes.filter((n) => R[n].pico < 0.03).join(', ') || 'nenhum'); console.log('pares parecidos demais:', iguais.join(', ') || 'nenhum'); console.log('três sons fortes juntos, volume máximo: pico', R._tresJuntos.pico, '· volume zero:', R._mudo.pico, '· nome inexistente:', R._semNome.pico);
await b.close();
