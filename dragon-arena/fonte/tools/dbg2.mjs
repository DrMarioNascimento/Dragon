import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 900, height: 700 }); const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
await p.evaluate(() => { localStorage.setItem('dragon-arena:manualVisto', 'true'); __J.comeca({ modo: 'resgate', nivel: 0, lado: 0 }); }); await dorme(600);
console.log(await p.evaluate(() => { const C = __J.cena; const bo = C.bonecos[1]; const out = []; bo.obj.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) out.push((o.parent.name || '?') + ' ' + o.geometry.type + ' cor ' + o.material.color.getHexString() + ' emi ' + o.material.emissive.getHexString() + '×' + o.material.emissiveIntensity); }); return out.join('\n') + '\nequipe ' + JSON.stringify(__J.partida.equipes.map((e) => e.cor)); }));
await b.close();
