// Simulação de ponta a ponta pela interface: toques reais nos menus, plano, pausa, ordens, painel e resultado;
// durante a ação, um jogador simulado mediano comanda o personagem. O passo de jogo é o mesmo do laço real (J.passo).
import puppeteer from 'puppeteer-core';
const URL = process.argv[2] || 'http://localhost:8765/site/index.html'; const W = +(process.argv[3] || 844), H = +(process.argv[4] || 390);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: W, height: H, hasTouch: true, isMobile: true }); const erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/GPU|WebGL|GL Driver|favicon/.test(m.text())) erros.push(m.text().slice(0, 200)); });
const dorme = (ms) => new Promise((r) => setTimeout(r, ms)); const log = (...a) => console.log(...a);
const toca = async (sel, txt) => { const r = await p.evaluate((sel, txt) => { const e = [...document.querySelectorAll(sel)].find((x) => (!txt || x.textContent.includes(txt)) && x.offsetParent !== null && !x.disabled); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, sel, txt || ''); if (!r) return false; await p.touchscreen.tap(r[0], r[1]); await dorme(120); return true; };
const foto = (n) => p.screenshot({ path: `${process.env.DIR || 'debug/e2e'}/${n}.jpg`, type: 'jpeg', quality: 72 });
const passos = (n) => p.evaluate((n) => { const J = __J, m = J.partida; if (!m) return 'sem partida'; const h = m.humano; let k = 0; while (k++ < n && m.fase !== 'fim' && !J.hud.painelAberto) { J.passo(); J.controles.yaw = h.cmd.yaw; J.controles.pitch = h.cmd.pitch; } return m.fase; }, n);
const estado = () => p.evaluate(() => { const J = __J, m = J.partida; if (!m) return null; const h = m.humano; const hudVida = document.querySelector('#h-vida b').textContent; return { fase: m.fase, rodada: m.rodada, t: Math.round(m.t), placar: m.placar.map(Math.round), hp: h.hp, hudVida, hudPlacar: (() => { const v = [document.querySelector('#h-pa').textContent, document.querySelector('#h-pb').textContent], o = []; o[J.hud.lados[0]] = v[0]; o[J.hud.lados[1]] = v[1]; return o; })(), est: h.estado, painel: J.hud.painelAberto, fora: !document.querySelector('#h-fora').hidden, plano: !document.querySelector('#h-plano').hidden, st: h.st }; });
const R = { partidas: [], toques: {} };

await p.goto(URL); await p.waitForFunction('window.__pronto===true', { timeout: 180000 }); await p.evaluate(() => localStorage.clear()); await p.goto(URL); await p.waitForFunction('window.__pronto===true', { timeout: 180000 }); await dorme(400);
if (process.env.ARMA) await p.evaluate((t) => { __J.ajustes.armaTipo = t; __J.aplica(); }, process.env.ARMA); // arma escolhida para a rodada inteira
R.versao = await p.evaluate(() => __J.VERSAO); R.arma = await p.evaluate(() => __J.ajustes.armaTipo); R.manualNaEntrada = await p.evaluate(() => !!document.querySelector('.manual')); await foto('01-manual');
R.toques.entendi = await toca('button', 'Entendi'); await dorme(300); await foto('02-inicio');
await p.evaluate(() => { window.__piloto = { reacao: 0.6, erro: 7, giro: 0.8, hesita: 0.1, nivelEq: 2, painel: [8, 0.2], ordens: false, entra: 70, painelNaTela: true }; });

async function resolvePainel() { // lê o painel como uma pessoa leria: descobre o número pelo desafio, gira os cilindros e confirma
  const info = { desafio: null, tentativas: 0 }; await foto('zero-painel-1');
  for (let tent = 0; tent < 4; tent++) {
    const rev = await p.evaluate(() => __J.hud.pn && __J.hud.pn.revelado); if (rev) break; if (!(await p.evaluate(() => __J.hud.painelAberto))) return info;
    if (await toca('#painel [data-a=desafio]')) info.tentativas++; await dorme(250); const tipo = await p.evaluate(() => __J.partida.modo.mini); info.desafio = tipo;
    if (tipo === 'memoria') { const n = await p.evaluate(() => { const bs = [...document.querySelectorAll('#pn-mini .mini-g button')]; const m = bs.find((x) => !x.classList.contains('escuro')); return m ? m.textContent.trim() : null; }); await foto('zero-painel-2-memoria'); await dorme(2300); await passos(70); await toca('#pn-mini [data-m="' + n + '"]'); }
    else if (tipo === 'percepcao') { const i = await p.evaluate(() => { const bs = [...document.querySelectorAll('#pn-mini [data-m]')]; const n = bs.map((x) => x.querySelector('polygon').getAttribute('points').split(' ').length); const c = {}; n.forEach((v) => c[v] = (c[v] || 0) + 1); return n.findIndex((v) => c[v] === 1); }); await foto('zero-painel-2-percepcao'); await passos(30); await toca('#pn-mini [data-m="' + i + '"]'); }
    else { await foto('zero-painel-2-sincronia'); for (let k = 0; k < 400; k++) { const dentro = await p.evaluate(() => { const u = document.querySelector('#pn-mini .sinc u'), f = document.querySelector('#pn-mini .sinc i'); if (!u || !f) return false; const x = parseFloat(u.style.left), a = parseFloat(f.style.left), w = parseFloat(f.style.width); return x >= a + 3 && x <= a + w - 3; }); if (dentro) break; await dorme(8); } await p.evaluate(() => document.querySelector('#pn-mini [data-m]').click()); await passos(30); }
    await dorme(350);
  }
  // gira os cilindros
  const cod = await p.evaluate(() => { const txt = document.querySelector('#painel .dica').textContent; return txt.split('•').map((x) => x.trim()); }); info.dica = cod.join(' ');
  if (cod.includes('?')) { info.falhou = 'número não revelado'; return info; }
  for (let i = 0; i < 3; i++) { const alvo = +cod[i]; for (let k = 0; k < 10; k++) { const v = await p.evaluate((i) => __J.hud.pn ? __J.hud.pn.sel[i] : -1, i); if (v === alvo || v < 0) break; const sobe = (alvo - v + 10) % 10 <= 5; await toca(`#painel [data-${sobe ? 'up' : 'dn'}="${i}"]`); } }
  await foto('zero-painel-3-codigo'); await passos(20); info.confirmou = await toca('#painel [data-a=confirma]'); await dorme(300); return info;
}

async function joga(modo, rotulo, extras = {}) {
  const P = { modo, eventos: [] }; P.equipes = await p.evaluate(() => [...document.querySelectorAll('.duelo figcaption')].map((e) => e.textContent)); P.ultimaNaCapa = await p.evaluate(() => (document.querySelector('.ultimo') || {}).textContent || '');
  P.toqueModo = await toca(`[data-modo=${modo}]`); await dorme(300); await foto(rotulo + '-1-preparo'); P.toqueNivel = await toca(`[data-nivel="${extras.nivel ?? 2}"]`); P.toqueComecar = await toca('[data-a=vai]'); await dorme(700);
  // registra, no tempo do jogo, cada aviso central e cada linha do registro lateral (para medir quantas mensagens aparecem juntas)
  await p.evaluate(() => { const H = __J.hud; window.__msg = []; if (!H.__orig) { H.__orig = [H.aviso.bind(H), H.feed.bind(H)]; } H.aviso = (a, b, d) => { window.__msg.push(['a', __J.partida ? __J.partida.t : 0, d || 3]); return H.__orig[0](a, b, d); }; H.feed = (t, c) => { window.__msg.push(['f', __J.partida ? __J.partida.t : 0, 5.2]); return H.__orig[1](t, c); }; });
  await p.evaluate(() => { __J.pausado = true; }); // o teste dá os passos; a pausa interna só segura o laço automático
  let fez = { pausa: false, sinal: false, plano: false, comando: false, painel: null, fotoJogo: false, rodada2: false }; let guarda = 0;
  while (guarda++ < 900) {
    const f = await passos(45); await dorme(70); const e = await estado(); if (!e) break;
    if (e.hudVida !== String(Math.max(0, Math.round(e.hp))) && e.est === 'ativo') P.eventos.push(`vida na tela ${e.hudVida} ≠ ${e.hp} em t=${e.t}`);
    if (!fez.fotoJogo && e.fase === 'jogo' && e.t > 14) { fez.fotoJogo = true; await dorme(300); await foto(rotulo + '-2-jogo'); }
    if (e.plano && !fez.plano) { fez.plano = true; await dorme(300); await foto(rotulo + '-plano'); P.planoToque = await toca('#h-plano button:nth-child(2)'); await dorme(200); P.planoEscolhido = await p.evaluate(() => { const m = __J.partida; const b = m.modo.plano[m.humano.id]; return b === undefined ? null : m.mapa.zero[b].nome; }); }
    if (!fez.pausa && e.fase === 'jogo' && e.t > 22 && e.est === 'ativo') { fez.pausa = true; await p.evaluate(() => { __J.pausado = false; }); P.pausaToque = await toca('[data-btn=pausa]'); await dorme(250); await foto(rotulo + '-3-pausa'); const t0 = await p.evaluate(() => __J.partida.t); await dorme(600); const t1 = await p.evaluate(() => __J.partida.t); P.pausaSegurou = t0 === t1 && await p.evaluate(() => __J.pausado); P.continuar = await toca('#pausa button', 'Continuar'); await dorme(200); P.voltouDaPausa = await p.evaluate(() => !__J.pausado); await p.evaluate(() => { __J.pausado = true; }); }
    if (!fez.sinal && e.fase === 'jogo' && e.t > 30 && e.est === 'ativo' && !e.painel) { fez.sinal = true; const s0 = await p.evaluate(() => __J.partida.sinais.length); P.sinalToque = await toca('#b-sinal'); await dorme(500); await foto(rotulo + '-4-sinal'); P.ordemToque = await toca('#radial [data-o=reagrupar]'); await dorme(250); P.sinalEnviado = (await p.evaluate(() => __J.partida.sinais.length)) === s0 + 1; await passos(20); P.respostaAliado = await p.evaluate(() => document.querySelector('#h-feed').textContent.slice(-70)); }
    if (e.painel && !fez.painel) { fez.painel = await resolvePainel(); P.painel = fez.painel; await dorme(300); P.eventos.push('depois do painel: ' + await p.evaluate(() => document.querySelector('#h-aviso').textContent.slice(0, 60))); }
    else if (e.painel) { await p.evaluate(() => __J.hud.fechaPainel()); }
    if (e.fora && !fez.comando && e.fase === 'jogo') { fez.comando = true; await dorme(300); await foto(rotulo + '-5-fora'); const s0 = await p.evaluate(() => __J.partida.sinais.length); const temAliado = await p.evaluate(() => __J.partida.ativos(__J.partida.humano.time).length); P.aliadosAoSair = temAliado; if (temAliado) { P.comandarToque = await toca('#h-fora [data-f=ordem]'); await dorme(450); await foto(rotulo + '-6-comando'); P.avancemToque = await toca('#radial button', 'Avancem'); await dorme(200); P.ordemDeFora = (await p.evaluate(() => __J.partida.sinais.length)) === s0 + 1; P.acelerarToque = await toca('#h-fora [data-f=rapido]'); await dorme(150); P.velocidade = await p.evaluate(() => __J.rapido); } }
    if (e.rodada === 1 && !fez.rodada2) { fez.rodada2 = true; P.placarRodada1 = e.placar; fez.fotoJogo2 = false; }
    if (f === 'fim') break;
  }
  await p.evaluate(() => { __J.pausado = false; }); await dorme(6500); await foto(rotulo + '-9-resultado');
  P.resultado = await p.evaluate(() => { const m = __J.partida, t = document.querySelector('.tela'); if (!m || !t) return null; const h = m.humano; const linha = [...t.querySelectorAll('table.res tr')].find((r) => r.textContent.includes('Você')); return { titulo: (t.querySelector('.faixa b') || {}).textContent, placar: m.placar.map(Math.round), tabelaVoce: linha ? [...linha.children].map((c) => c.textContent.trim()) : null, st: { tiros: h.st.tiros, acertos: h.st.acertos, elim: h.st.elim, quedas: h.st.quedas, missao: h.st.objetivo + h.st.ajuda }, rodadas: m.historico.map((r) => r.motivo + ' ' + r.pontos.map(Math.round).join('×')), dur: Math.round(m.t), presos: m.presos || 0 }; });
  { const msg = await p.evaluate(() => window.__msg); const dur = P.resultado ? P.resultado.dur : 1; let n = 0, tres = 0, dois = 0, mx = 0; for (let t = 0; t < dur; t += 0.5) { const av = msg.some((x) => x[0] === 'a' && t >= x[1] && t < x[1] + x[2]) ? 1 : 0; const fd = Math.min(av ? 2 : 4, msg.filter((x) => x[0] === 'f' && t >= x[1] && t < x[1] + x[2]).length); n++; mx = Math.max(mx, fd); if (av && fd >= 3) tres++; if (av && fd >= 1) dois++; } P.mensagens = { avisos: msg.filter((x) => x[0] === 'a').length, linhas: msg.filter((x) => x[0] === 'f').length, avisoComTresLinhasOuMais: +(tres / n * 100).toFixed(1), avisoComAlgumaLinha: +(dois / n * 100).toFixed(1), maxLinhas: mx }; }
  P.fez = fez; R.partidas.push(P); log(JSON.stringify(P)); return P;
}
await joga('dominio', 'dom'); R.toques.proximo1 = await toca('[data-a=prox]'); await dorme(500);
await joga('zero', 'zero'); R.toques.proximo2 = await toca('[data-a=prox]'); await dorme(500);
await joga('resgate', 'res'); R.toques.proximo3 = await toca('[data-a=prox]'); await dorme(500);
// partida extra de Zero no Aprendiz, com um jogador simulado experiente, para chegar ao painel e resolvê-lo pela tela
await p.evaluate(() => { window.__piloto = { reacao: 0.34, erro: 3.5, giro: 1, hesita: 0.02, nivelEq: 4, painel: [5.5, 0.08], ordens: false, entra: 100, painelNaTela: true }; });
for (let k = 0; k < 3; k++) { const P = await joga('zero', 'zero-painel' + k, { nivel: 0 }); if (P.painel && P.painel.confirmou) break; await toca('[data-a=prox]'); await dorme(500); }
await foto('res-resultado'); R.toques.revanche = await toca('[data-a=rev]'); await dorme(900); R.revancheComecou = await p.evaluate(() => !!__J.partida && __J.partida.t < 2 && __J.partida.o.modo === 'zero');
// sai pela pausa e confere a capa
await toca('[data-btn=pausa]'); await dorme(300); R.toques.sair = await toca('#pausa button', 'Sair'); await dorme(500); R.capaDepois = await p.evaluate(() => ({ equipes: [...document.querySelectorAll('.duelo figcaption')].map((e) => e.textContent), ultima: (document.querySelector('.ultimo') || {}).textContent || '' })); await foto('99-capa-final');
// treino
await p.evaluate(() => { window.__piloto = undefined; }); R.toques.treino = await toca('[data-a=treino]'); await dorme(600); await p.evaluate(() => { __J.pausado = true; }); await passos(30 * 70); await p.evaluate(() => { __J.pausado = false; }); await dorme(6000); R.treino = await p.evaluate(() => (document.querySelector('.tela .faixa b') || {}).textContent || 'sem resultado'); await foto('98-treino');
R.erros = erros; log('RESUMO ' + JSON.stringify(R.toques) + ' ' + JSON.stringify({ versao: R.versao, arma: R.arma, armaNaMao: await p.evaluate(() => __J.cena.vm ? __J.cena.vm.tipo : null).catch(() => null), manual: R.manualNaEntrada, revanche: R.revancheComecou, capa: R.capaDepois, treino: R.treino, erros })); await b.close();
