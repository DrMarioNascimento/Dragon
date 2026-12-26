import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true }); const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
await p.evaluate(() => { localStorage.setItem('dragon-arena:manualVisto', 'true'); __J.comeca({ modo: 'dominio', nivel: 0, lado: 0 }); }); await dorme(500);
await p.evaluate(() => { __J.pausado = true; for (let i = 0; i < 400; i++) __J.passo(); const orig = __J.hud.radial.bind(__J.hud); window.__log = []; __J.hud.radial = () => { window.__log.push('radial() ativo=' + __J.controles.ativo + ' aberto=' + __J.hud.radialAberto + ' est=' + __J.partida.humano.estado + ' fase=' + __J.partida.fase); return orig(); }; const of = __J.hud.fechaRadial.bind(__J.hud); __J.hud.fechaRadial = () => { window.__log.push('fecha ' + new Error().stack.split('\n')[2].trim().slice(0, 80)); return of(); }; __J.controles.aoSinal = () => __J.hud.radial(); });
const q = await p.evaluate(() => { const r = document.querySelector('#b-sinal').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.touchscreen.tap(q[0], q[1]); await dorme(600);
console.log(await p.evaluate(() => JSON.stringify({ log: window.__log, hidden: document.querySelector('#radial').hidden, html: document.querySelector('#radial').innerHTML.slice(0, 80), ativo: __J.controles.ativo })));
await b.close();
