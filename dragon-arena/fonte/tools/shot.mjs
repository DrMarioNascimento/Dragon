import puppeteer from 'puppeteer-core';
// uso: node tools/shot.mjs saida.png "url relativa" [largura altura] [esperaMs]
const [out, url, w = 1100, h = 620, wait = 0] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); await p.setViewport({ width: +w, height: +h });
const logs = []; p.on('console', (m) => logs.push(m.type() + ': ' + m.text())); p.on('pageerror', (e) => logs.push('ERRO: ' + e.message));
await p.goto('http://localhost:8765' + url, { waitUntil: 'load' });
await p.waitForFunction('window.__ready===true', { timeout: 60000 }).catch(() => logs.push('timeout de __ready'));
if (+wait) await new Promise((r) => setTimeout(r, +wait));
await p.screenshot({ path: out });
const info = await p.evaluate('JSON.stringify(window.__info||null)');
console.log(out, info, logs.slice(0, 12).join(' | ')); await b.close();
