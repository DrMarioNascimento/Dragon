// Teste de toque de verdade: polegar esquerdo anda, direito olha, botão atira, esquiva e pausa.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true }); const erros = []; p.on('pageerror', (e) => erros.push(e.message));
await p.goto('http://localhost:8765/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 90000 });
const toca = async (sel, txt) => { const r = await p.evaluate((sel, txt) => { const e = [...document.querySelectorAll(sel)].find((x) => (!txt || x.textContent.includes(txt)) && x.offsetParent !== null); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, sel, txt || ''); if (!r) { console.log('não achei', sel, txt); return; } await p.touchscreen.tap(r[0], r[1]); await new Promise((q) => setTimeout(q, 350)); };
await toca('button', 'Entendi'); await toca('[data-a=treino]'); await new Promise((r) => setTimeout(r, 600));
await p.evaluate(() => { const m = __J.partida; let k = 0; while (m.fase !== 'jogo' && k++ < 200) m.passo(); m.ev.length = 0; });
const est = () => p.evaluate(() => { const m = __J.partida, h = m.humano; return { x: +h.pos.x.toFixed(2), z: +h.pos.z.toFixed(2), yaw: +__J.controles.yaw.toFixed(2), pitch: +__J.controles.pitch.toFixed(2), tiros: h.st.tiros, cargas: h.cargas, esq: +h.tEsquiva.toFixed(1), fase: m.fase, pausado: __J.pausado, t: +m.t.toFixed(1) }; });
console.log('início ', JSON.stringify(await est()));
const esq = await p.touchscreen.touchStart(150, 280); await esq.move(150, 225); await new Promise((r) => setTimeout(r, 2500)); console.log('andando', JSON.stringify(await est()));
const dir = await p.touchscreen.touchStart(600, 150); await dir.move(680, 150); await dir.move(740, 130); await new Promise((r) => setTimeout(r, 800)); console.log('olhando', JSON.stringify(await est())); await dir.end();
await esq.end(); await new Promise((r) => setTimeout(r, 300));
const bt = await p.evaluate(() => { const q = document.querySelector('#b-tiro').getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); const f = await p.touchscreen.touchStart(bt[0], bt[1]); await new Promise((r) => setTimeout(r, 1500)); console.log('atirando', JSON.stringify(await est())); await f.end();
await toca('#b-esq'); await new Promise((r) => setTimeout(r, 600)); console.log('esquiva ', JSON.stringify(await est()));
await toca('[data-btn=pausa]'); console.log('pausa   ', JSON.stringify(await est())); await p.screenshot({ path: 'debug/pausa.jpg', type: 'jpeg', quality: 75 });
await toca('button', 'Continuar'); console.log('segue   ', JSON.stringify(await est()));
await toca('#b-sinal'); await p.screenshot({ path: 'debug/radial.jpg', type: 'jpeg', quality: 75 }); await toca('[data-o=reagrupar]');
console.log(erros.length ? 'ERROS: ' + erros.join(' | ') : 'sem erros'); await b.close();
