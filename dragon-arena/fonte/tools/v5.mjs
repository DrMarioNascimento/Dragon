// Fotos da 0.5.0: tela de jogo, planta, ajustes e editor, em três tamanhos de celular.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const dorme = (ms) => new Promise((r) => setTimeout(r, ms)); const er = [];
const telas = (process.argv[2] || '844x390').split(',').map((s) => s.split('x').map(Number)); const modo = process.argv[3] || 'dominio';
for (const [w, h] of telas) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); p.on('pageerror', (e) => er.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') er.push(m.text()); });
  await p.goto('http://localhost:8765/site/index.html'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dragon-arena:manualVisto', 'true'); }); await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
  await p.evaluate((modo) => { __J.comeca({ modo, nivel: 0, lado: 0 }); }, modo); await dorme(600);
  await p.evaluate(() => { __J.pausado = true; for (let i = 0; i < 300; i++) __J.passo(); __J.pausado = false; }); await dorme(900); await p.evaluate(() => { __J.pausado = true; document.querySelector('#h-aviso').classList.remove('on'); });
  const f = (n) => p.screenshot({ path: `debug/v5-${w}-${n}.png` }); await f('1-jogo');
  await p.evaluate(() => { __J.pausado = false; __J.controles.mapa = true; }); await dorme(500); await f('2-planta'); await p.evaluate(() => { __J.controles.mapa = false; });
  if (process.argv[4] !== 'curto') {
    await p.evaluate(() => __J.controles.aoAjustes()); await dorme(300); await f('3-ajustes');
    for (const a of ['mira', 'planta', 'tela', 'som']) { await p.evaluate((a) => document.querySelector(`[data-aba=${a}]`).click(), a); await dorme(200); await f('4-' + a); }
    await p.evaluate(() => { document.querySelector('[data-aba=controles]').click(); }); await dorme(100); await p.evaluate(() => document.querySelector('[data-a=editor]').click()); await dorme(300); await f('5-editor');
  }
  await p.close();
}
console.log(er.join(' | ') || 'sem erros'); await b.close();
