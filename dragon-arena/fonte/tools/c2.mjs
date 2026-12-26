// Conferência técnica pela interface (ficha C2, 10 itens) numa largura de tela. uso: node tools/c2.mjs largura altura missao [toque=1]
import puppeteer from 'puppeteer-core';
const [W, H, modo, tq = '1'] = process.argv.slice(2); const toque = tq === '1';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: +W, height: +H, hasTouch: toque, isMobile: toque }); const erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/GPU|WebGL|GL Driver|favicon/.test(m.text())) erros.push(m.text().slice(0, 160)); });
const abre = async () => { await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 120000 }); await new Promise((r) => setTimeout(r, 300)); };
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const clica = (sel, txt) => p.evaluate((sel, txt) => { const e = [...document.querySelectorAll(sel)].find((x) => (!txt || x.textContent.includes(txt)) && x.offsetParent !== null); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); return true; }, sel, txt || '');
// mede a tela atual: rolagem lateral, itens fora da tela, botões pequenos, botões sobrepostos
const mede = (nome) => p.evaluate((nome) => {
  const vis = (e) => { if (e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const topo = (e) => { const r = e.getBoundingClientRect(); const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const t = document.elementFromPoint(x, y); return !t || t === e || e.contains(t) || t.contains(e) || r.bottom > innerHeight || r.top < 0; };
  const bs = [...document.querySelectorAll('button')].filter((e) => vis(e) && !e.disabled && topo(e)); const peq = [], foraT = [], sobre = [];
  const R = bs.map((e) => [e, e.getBoundingClientRect()]);
  for (const [e, r] of R) { const rot = (e.getAttribute('aria-label') || e.dataset.btn || e.dataset.a || e.textContent.trim()).slice(0, 22); if (Math.min(r.width, r.height) < 43.5) peq.push(rot + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || (r.bottom > innerHeight + 1 && !e.closest('.tela'))) foraT.push(rot); }
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i][1], c = R[j][1]; if (R[i][0].contains(R[j][0]) || R[j][0].contains(R[i][0])) continue; const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 3 && oy > 3) sobre.push((R[i][0].textContent.trim() || R[i][0].dataset.btn || '?').slice(0, 14) + '/' + (R[j][0].textContent.trim() || R[j][0].dataset.btn || '?').slice(0, 14)); }
  // caixas do HUD que se cobrem
  const caixas = ['#h-vida', '#h-estado', '#h-placar', '#h-modo', '#h-obj', '#h-feed', '#h-fora', '#h-plano', '#h-espera', '#botoes', '#h-inter'].map((s) => [s, document.querySelector(s)]).filter(([s, e]) => e && vis(e)).map(([s, e]) => [s, e.getBoundingClientRect()]); const cobre = [];
  for (let i = 0; i < caixas.length; i++) for (let j = i + 1; j < caixas.length; j++) { const a = caixas[i][1], c = caixas[j][1]; const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 4 && oy > 4) cobre.push(caixas[i][0] + '/' + caixas[j][0]); }
  // menor letra visível
  let menor = 99, onde = ''; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let nd; while ((nd = tw.nextNode())) { const t = nd.textContent.trim(); if (t.length < 2) continue; const e = nd.parentElement; if (!e || !vis(e) || e.closest('[hidden]')) continue; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < menor) { menor = f; onde = t.slice(0, 24); } }
  const tela = document.querySelector('.tela'); const rolaV = tela ? tela.scrollHeight - tela.clientHeight : 0;
  return { nome, rolagemLateral: document.documentElement.scrollWidth > innerWidth + 1 || (tela && tela.scrollWidth > tela.clientWidth + 1), peq, foraT, sobre, cobre, rolaV, botoes: bs.length, menorLetra: menor, ondeLetra: onde };
}, nome);
const R = { tela: W + '×' + H, modo, medidas: [], itens: {} }; const nota = (k, ok, obs) => { R.itens[k] = { ok: !!ok, obs: obs || '' }; };
const avanca = (n, cond) => p.evaluate((n, cond) => { const J = __J, m = J.partida; const f = cond ? new Function('m', 'return ' + cond) : null; let k = 0; while (k++ < n && m.fase !== 'fim' && (!f || f(m))) { m.passo(); for (const e of m.ev) { J.cena.aoEvento(e); J.hud.aoEvento(e); } m.ev.length = 0; } return m.fase; }, n, cond || '');
const foto = (n) => p.screenshot({ path: `debug/c2/${W}_${modo}_${n}.jpg`, type: 'jpeg', quality: 70 });

await abre(); await p.evaluate(() => { localStorage.clear(); }); await abre();
R.medidas.push(await mede('manual')); await foto('1manual'); const temEntendi = await clica('button', 'Entendi'); await dorme(250);
R.medidas.push(await mede('inicio')); await foto('2inicio');
const nomesEquipes = await p.evaluate(() => [...document.querySelectorAll('.duelo figcaption')].map((e) => e.textContent));
await clica(`[data-modo=${modo}]`); await dorme(250); R.medidas.push(await mede('preparo')); await foto('3preparo');
// item 5: escolher equipe e nível não começa a partida
await clica('[data-nivel="1"]'); await clica('[data-lado="1"]'); await dorme(150); const comecouCedo = await p.evaluate(() => !!__J.partida);
const selNivel = await p.evaluate(() => { const b = [...document.querySelectorAll('[data-nivel]')]; return b.filter((x) => !x.classList.contains('escuro')).map((x) => x.dataset.nivel).join(','); });
await clica('[data-nivel="0"]'); await clica('[data-lado="0"]'); await dorme(100);
// item 8: dois toques seguidos em Começar criam uma partida só
await p.evaluate(() => { const v = document.querySelector('[data-a=vai]'); v.click(); const m1 = __J.partida; v.click(); window.__dupla = __J.partida !== m1; }); await dorme(600);
const dupla = await p.evaluate(() => window.__dupla);
await avanca(30 * 8, "m.fase==='contagem'"); await dorme(500); R.medidas.push(await mede('jogo')); await foto('4jogo');
const sinais = await p.evaluate(() => { const v = (s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.top >= -1 && getComputedStyle(e).display !== 'none'; }; return { vida: v('#h-vida'), placar: v('#h-placar'), obj: v('#h-obj'), tiro: v('#b-tiro'), inter: v('#b-inter'), sinal: v('#b-sinal'), mapa: v('#b-mapa'), esq: v('#b-esq'), pausa: v('[data-btn=pausa]'), cargas: v('#h-cargas') }; });
// Zero: plano de busca (rodada em que o jogador desativa)
let plano = null;
if (modo === 'zero') { // o jogador ativa na 1ª rodada; força a 2ª para ver o plano
  await p.evaluate(() => { const m = __J.partida; const z = m.modo; let k = 0; while (m.rodada === 0 && m.fase !== 'fim' && k++ < 30 * 400) { m.passo(); m.ev.length = 0; } while (m.fase === 'contagem' && k++ < 30 * 500) { m.passo(); m.ev.length = 0; } for (let i = 0; i < 20; i++) { m.passo(); m.ev.length = 0; } }); await dorme(700);
  const antes = await p.evaluate(() => ({ vis: !document.querySelector('#h-plano').hidden, n: document.querySelectorAll('#h-plano button').length, fase: __J.partida.fase, plano: __J.partida.modo.plano[__J.partida.humano.id] })); R.medidas.push(await mede('plano')); await foto('5plano');
  await clica('#h-plano button'); await dorme(500); const depois = await p.evaluate(() => ({ plano: __J.partida.modo.plano[__J.partida.humano.id], marcado: document.querySelectorAll('#h-plano button:not(.escuro)').length, txt: document.querySelector('#h-obj').textContent.slice(0, 60) }));
  plano = { antes, depois };
}
// radial: abrir não envia; escolher envia
await avanca(30 * 40, "m.fase!=='jogo'"); await dorme(300);
const s0 = await p.evaluate(() => __J.partida.sinais.length); await p.evaluate(() => __J.hud.radial()); await dorme(450); R.medidas.push(await mede('radial')); await foto('6radial');
const s1 = await p.evaluate(() => __J.partida.sinais.length); await clica('#radial button'); await dorme(200); const s2 = await p.evaluate(() => __J.partida.sinais.length);
// pausa
await p.evaluate(() => __J.pausa(true)); await dorme(250); R.medidas.push(await mede('pausa')); await foto('7pausa'); const tA = await p.evaluate(() => __J.partida.t); await dorme(500); const tB = await p.evaluate(() => __J.partida.t); await clica('button', 'Continuar'); await dorme(150);
// fora da rodada (Rescue e Zero): papel de comando
let fora = null;
if (modo !== 'dominio') {
  await p.evaluate(() => { const m = __J.partida, h = m.humano; let k = 0; while (m.fase !== 'jogo' && m.fase !== 'fim' && k++ < 2000) { m.passo(); m.ev.length = 0; } h.hp = 0; h.estado = 'fora'; m.emite({ t: 'eliminado', id: h.id }); for (let i = 0; i < 4; i++) { m.passo(); for (const e of m.ev) { __J.hud.aoEvento(e); } m.ev.length = 0; } }); await dorme(900);
  const f0 = await p.evaluate(() => ({ vis: !document.querySelector('#h-fora').hidden, txt: document.querySelector('#h-fora span').textContent, bot: getComputedStyle(document.querySelector('#botoes')).display, vel: __J.vel, sin: __J.partida.sinais.length, aliados: __J.partida.ativos(__J.partida.humano.time).length })); R.medidas.push(await mede('fora')); await foto('8fora');
  await clica('#h-fora [data-f=ordem]'); await dorme(450); R.medidas.push(await mede('comando')); await foto('9comando'); await clica('#radial button', 'Aguardem'); await dorme(250);
  const f1 = await p.evaluate(() => ({ sin: __J.partida.sinais.length, feed: document.querySelector('#h-feed').textContent.slice(-60) }));
  await clica('#h-fora [data-f=rapido]'); await dorme(400); const f2 = await p.evaluate(() => __J.vel); fora = { f0, f1, vel4: f2 };
}
// termina a partida e confere o resultado
await p.evaluate(() => { const m = __J.partida; let k = 0; while (m.fase !== 'fim' && k++ < 30 * 900) { m.passo(); for (const e of m.ev) { if (e.t === 'fimRodada' || e.t === 'rodada') { __J.cena.aoEvento(e); __J.hud.aoEvento(e); } } m.ev.length = 0; } }); await dorme(6500);
let res = await p.evaluate(() => { const m = __J.partida; const t = document.querySelector('.tela'); if (!t || !m) return null; const h = m.humano; const linha = [...t.querySelectorAll('table.res tr')].find((r) => r.textContent.includes('Você')); return { texto: t.querySelector('.faixa') ? t.querySelector('.faixa').textContent.slice(0, 90) : '', linha: linha ? [...linha.children].map((c) => c.textContent.trim()) : null, st: h.st, placar: m.placar.map(Math.round), soma: m.historico.reduce((a, r) => [a[0] + r.pontos[0], a[1] + r.pontos[1]], [0, 0]).map(Math.round), hp: m.ch.every((c) => c.hp >= 0 && c.hp <= 100 && c.cargas >= 0 && c.cargas <= 3) }; });
if (!res) { await dorme(3000); res = await p.evaluate(() => ({ texto: document.querySelector('.tela') ? document.querySelector('.tela').textContent.slice(0, 80) : 'sem tela' })); }
R.medidas.push(await mede('resultado')); await foto('10resultado');
// item 9 e 6: volta ao início; o resumo da última partida fica; a recarga mantém escolha, manual visto e rodízio
await clica('[data-a=prox]'); await dorme(400); const ini2 = await p.evaluate(() => ({ ult: (document.querySelector('.ultimo') || {}).textContent || '', eq: [...document.querySelectorAll('.duelo figcaption')].map((e) => e.textContent) })); R.medidas.push(await mede('inicio2')); await foto('11inicio2');
await abre(); const rec = await p.evaluate(() => ({ manual: !!document.querySelector('.manual'), ult: (document.querySelector('.ultimo') || {}).textContent || '', eq: [...document.querySelectorAll('.duelo figcaption')].map((e) => e.textContent), escolha: JSON.parse(localStorage.getItem('dragon-arena:escolha') || 'null') }));
// segunda partida logo depois: nada vaza da primeira
await clica(`[data-modo=${modo}]`); await dorme(900); await clica('[data-a=vai]'); await dorme(500); const limpa = await p.evaluate(() => { const m = __J.partida, h = m.humano; return h.st.tiros === 0 && h.st.quedas === 0 && m.placar[0] === 0 && m.placar[1] === 0 && h.hp === 100 && h.cargas === 3 && __J.vel === 1 && document.querySelector('#h-fora').hidden; });
const M = R.medidas; const jogoTelas = M.filter((x) => ['jogo', 'plano', 'radial', 'pausa', 'fora', 'comando'].includes(x.nome));
nota(1, Object.values(sinais).every(Boolean) && nomesEquipes.length === 2 && !jogoTelas.some((x) => x.cobre.length || x.sobre.length), JSON.stringify(sinais).replace(/true/g, '1') + ' cobre:' + jogoTelas.map((x) => x.cobre.concat(x.sobre).join(',')).filter(Boolean).join(';'));
nota(2, !M.some((x) => x.rolagemLateral || x.foraT.length), M.filter((x) => x.rolagemLateral || x.foraT.length).map((x) => x.nome + ':' + x.foraT.join(',')).join(' '));
nota(3, !M.some((x) => x.peq.length), M.filter((x) => x.peq.length).map((x) => x.nome + ':' + x.peq.join(',')).join(' '));
nota(4, selNivel === '1' && (modo !== 'zero' || (plano && plano.antes.vis && plano.antes.plano === undefined && plano.depois.plano !== undefined && plano.depois.marcado === 1)), 'nível marcado ' + selNivel + (plano ? ' plano ' + JSON.stringify(plano) : ''));
nota(5, !comecouCedo && s1 === s0 && s2 === s0 + 1, `começou cedo ${comecouCedo} · sinais ${s0}/${s1}/${s2}`);
nota(6, !rec.manual && rec.ult.length > 10 && rec.escolha && rec.escolha.modo === modo && rec.eq.join() === ini2.eq.join(), JSON.stringify(rec).slice(0, 200));
nota(7, res && res.linha && res.linha[2] === String(res.st.elim) && res.linha[3] === String(res.st.quedas) && res.linha[4] === String(res.st.objetivo + res.st.ajuda), JSON.stringify(res).slice(0, 260));
nota(8, !dupla && erros.length === 0 && tA === tB, `dupla ${dupla} · erros ${erros.slice(0, 3).join(' | ')} · pausa ${tA === tB}`);
nota(9, ini2.ult.length > 10 && ini2.eq.join() !== nomesEquipes.join(), ini2.ult.slice(0, 120) + ' · rodízio ' + nomesEquipes.join('×') + ' → ' + ini2.eq.join('×'));
nota(10, res && res.hp && res.placar && res.placar.join() === res.soma.join() && limpa && (modo === 'dominio' || (fora && fora.f0.vis && fora.f0.bot === 'none' && fora.f1.sin === fora.f0.sin + 1 && (fora.f0.aliados === 0 || fora.vel4 === 4))), `limpa ${limpa} fora ${JSON.stringify(fora)}`.slice(0, 330));
R.menorLetra = Math.min(...M.map((x) => x.menorLetra)); R.ondeLetra = M.find((x) => x.menorLetra === R.menorLetra).nome + ': ' + M.find((x) => x.menorLetra === R.menorLetra).ondeLetra; R.nota = Object.values(R.itens).filter((x) => x.ok).length; console.log(JSON.stringify(R)); await b.close();
