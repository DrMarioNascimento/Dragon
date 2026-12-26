// Devolutiva: cada tipo de ação do jogador produz um retorno visível na tela? (componente 5 da ficha C1)
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true }); const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const abre = async (modo, lado = 0) => { await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 120000 }); await p.evaluate(() => localStorage.setItem('dragon-arena:manualVisto', 'true')); await p.evaluate((modo, lado) => { __J.tComeca = 0; __J.comeca({ modo, nivel: 0, lado }); }, modo, lado); await dorme(400); await p.evaluate(() => { const m = __J.partida; let k = 0; while (m.fase === 'contagem' && k++ < 400) { m.passo(); for (const e of m.ev) __J.hud.aoEvento(e); m.ev.length = 0; } }); await dorme(300); };
const R = {}; const html = (s) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.outerHTML + '|' + getComputedStyle(e).opacity + '|' + e.hidden : ''; }, s);
// ---- Domination: tiro, esquiva, setor, sinal, queda
await abre('dominio');
let a = await html('#h-cargas'); await p.evaluate(() => { __J.controles.tiro = true; }); await dorme(500); await p.evaluate(() => { __J.controles.tiro = false; }); let c = await html('#h-cargas'); R.tiro = a !== c;
a = await html('#b-esq'); await p.evaluate(() => { const m = __J.partida; m.humano.cmd.esquiva = true; __J.controles.esquiva = true; }); await dorme(400); c = await html('#b-esq'); R.esquiva = a !== c;
a = await html('#acertou'); await p.evaluate(() => { const m = __J.partida; __J.hud.aoEvento({ t: 'acerto', dono: m.humano.id, alvo: 3, p: m.humano.pos }); }); await dorme(60); c = await html('#acertou'); R.acerto = a !== c;
a = await html('#h-dano'); await p.evaluate(() => { const m = __J.partida; __J.hud.aoEvento({ t: 'dano', id: m.humano.id }); }); await dorme(60); c = await html('#h-dano'); R.dano = a !== c;
a = await html('#h-obj'); await p.evaluate(() => { const m = __J.partida, h = m.humano; const s = m.mapa.setores[0]; m.world.nav.pos(s.nos[Math.floor(s.nos.length / 2)], h.pos); h.chao = true; }); await dorme(2500); c = await html('#h-obj'); R.setor = a !== c && /eu/.test(c);
a = await html('#h-feed'); await p.evaluate(() => { const m = __J.partida; m.sinal(m.humano, 'reagrupar', m.humano.pos); __J.hud.feed('Você: Reagrupar'); }); await dorme(700); c = await html('#h-feed'); R.sinal = a !== c && /Entendido|transportando|terminar/.test(c);
a = await html('#h-espera'); await p.evaluate(() => { const m = __J.partida; m.dano(m.humano, 200, m.ch[3]); }); await dorme(900); c = await html('#h-espera'); R.queda = a !== c && /volta em/.test(c);
// ---- Zero: interagir (ativar o núcleo) com barra de progresso e aviso
await abre('zero');
a = await html('#h-inter'); await p.evaluate(() => { const m = __J.partida, h = m.humano, z = m.modo; h.pos.copy(z.basePos(z.bases[0])); h.pos.x += 0.6; h.chao = true; __J.controles.interagir = true; }); await dorme(900); c = await html('#h-inter'); R.interagir = a !== c && !/\|true$/.test(c);
await dorme(1800); const av = await p.evaluate(() => document.querySelector('#h-aviso').textContent + ' / ' + document.querySelector('#h-feed').textContent); R.missao = /ativ|núcleo|Núcleo/i.test(av); R._aviso = av.slice(0, 120);
console.log(JSON.stringify(R)); await b.close();
