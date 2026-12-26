// A Pulsar estelar nas três cores de equipe (perfil, fundo transparente).
import puppeteer from 'puppeteer-core'; import fs from 'fs';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 844, height: 390 }); await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
for (const [n, c] of [['fogo', '#ff6a2b'], ['gelo', '#c9efff'], ['agua', '#1fa8e0']]) { const R = await p.evaluate((c) => __J.cena.retratosArmas(c, 900, 375), c); fs.writeFileSync(`debug/estelar-${n}.png`, Buffer.from(R['estelar:perfil'].split(',')[1], 'base64')); }
await b.close();
