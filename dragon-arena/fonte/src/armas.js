// Armas do jogador: três fuzis de pulso em estilo tático e o pulsar estelar. Só muda a aparência: alcance, cargas e dano são iguais para todos.
// Todas apontam para -Z. Cada uma devolve { g, nucleo, cargas, boca } e a pose da visão em primeira pessoa (vm).
import * as THREE from 'three';

export const ARMAS = [
  { id: 'fuzil', nome: 'Fuzil de pulso', frase: 'Equilibrado, com mira de ponto.' },
  { id: 'compacta', nome: 'Compacta', frase: 'Curta, com abafador e mira holográfica.' },
  { id: 'carabina', nome: 'Carabina de precisão', frase: 'Cano longo e luneta.' },
  { id: 'estelar', nome: 'Pulsar estelar', frase: 'Pistola de raios, na cor da sua equipe.' },
];
// onde a arma fica na tela em primeira pessoa (posição, giro e escala)
export const POSE = { fuzil: [0.255, -0.225, -0.4, 0.17, 1], compacta: [0.25, -0.215, -0.37, 0.17, 1], carabina: [0.265, -0.245, -0.42, 0.17, 0.95], estelar: [0.245, -0.2, -0.39, 0.2, 1] };

function tatica(cor, tipo) {
  const g = new THREE.Group(); const M = (o) => new THREE.MeshStandardMaterial(o);
  const preto = M({ color: 0x2c313b, metalness: 0.5, roughness: 0.48 }), aco = M({ color: 0x8a93a3, metalness: 0.85, roughness: 0.32 }), polim = M({ color: tipo === 'carabina' ? 0x6b7353 : (tipo === 'compacta' ? 0x3f4a63 : 0x8b7b5e), metalness: 0.15, roughness: 0.72 }), borr = M({ color: 0x15171c, metalness: 0.05, roughness: 0.92 });
  const luz = M({ color: cor, emissive: cor, emissiveIntensity: 1.1, roughness: 0.35 }), faixa = M({ color: cor, emissive: cor, emissiveIntensity: 0.45, roughness: 0.5, metalness: 0.3 }), vidro = M({ color: 0x9fd8ff, emissive: 0x2a6cff, emissiveIntensity: 0.5, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.55 });
  const cx = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
  const cl = (r1, r2, len, m, x, y, z, seg = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };
  const D = { fuzil: { rec: 0.22, guarda: 0.19, cano: 0.1 }, compacta: { rec: 0.19, guarda: 0.1, cano: 0.02 }, carabina: { rec: 0.23, guarda: 0.25, cano: 0.14 } }[tipo];
  // caixa da culatra, em duas alturas, com chanfro de cima e janela de ejeção
  cx(0.046, 0.05, D.rec, preto, 0, 0.012, 0); cx(0.042, 0.03, D.rec * 0.9, polim, 0, -0.024, 0.005); cx(0.036, 0.012, D.rec, preto, 0, 0.042, 0); cx(0.002, 0.018, 0.05, aco, 0.0235, 0.016, -0.03);
  // trilho de cima, com dentes
  const zt = -D.rec / 2 - D.guarda * 0.55, lt = D.rec + D.guarda * 0.9; cx(0.022, 0.008, lt, aco, 0, 0.052, D.rec / 2 - lt / 2); for (let i = 0; i < Math.floor(lt / 0.022); i++) cx(0.026, 0.006, 0.009, borr, 0, 0.058, D.rec / 2 - 0.012 - i * 0.022);
  // guarda-mão com frestas e faixa na cor da equipe
  const zg = -D.rec / 2 - D.guarda / 2; cx(0.044, 0.046, D.guarda, polim, 0, 0.012, zg); cx(0.04, 0.016, D.guarda * 0.96, preto, 0, -0.018, zg);
  for (const s of [-1, 1]) { for (let i = 0; i < Math.max(2, Math.round(D.guarda / 0.045)); i++) cx(0.002, 0.012, 0.026, borr, s * 0.0225, 0.016, -D.rec / 2 - 0.028 - i * 0.042); cx(0.002, 0.005, D.guarda * 0.9, faixa, s * 0.0228, -0.004, zg); }
  // cano e boca
  const zc = -D.rec / 2 - D.guarda; cl(0.0095, 0.0095, D.cano + 0.02, aco, 0, 0.014, zc - D.cano / 2 + 0.01);
  let zb;
  if (tipo === 'compacta') { cl(0.021, 0.021, 0.12, preto, 0, 0.014, zc - 0.055, 18); for (let i = 0; i < 4; i++) cl(0.0222, 0.0222, 0.006, aco, 0, 0.014, zc - 0.015 - i * 0.027, 18); zb = zc - 0.115; }
  else { cl(0.015, 0.013, 0.05, preto, 0, 0.014, zc - D.cano - 0.02, 12); for (const s of [-1, 1]) cx(0.004, 0.008, 0.03, borr, s * 0.014, 0.014, zc - D.cano - 0.02); zb = zc - D.cano - 0.045; }
  const boca = cl(0.012, 0.012, 0.004, aco, 0, 0.014, zb); const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), luz); nucleo.position.set(0, 0.014, zb + 0.004); g.add(nucleo);
  // peça inclinada: um grupo que gira em volta do ponto onde encaixa na arma
  const peca = (x, y, z, rx) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.x = rx; g.add(q); return q; };
  const em = (q, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); q.add(o); return o; };
  const zGat = D.rec / 2 - 0.1; // onde fica o gatilho
  // célula de energia (carregador): encaixa por baixo, logo à frente do gatilho, com a ponta levemente para a frente
  { const mh = tipo === 'compacta' ? 0.125 : 0.1; const q = peca(0, -0.038, zGat - 0.07, 0.13); em(q, 0.03, mh, 0.048, preto, 0, -mh / 2, 0); em(q, 0.032, mh * 0.6, 0.006, luz, 0, -mh * 0.5, -0.0245); em(q, 0.034, 0.012, 0.054, aco, 0, -mh - 0.004, 0); cx(0.036, 0.014, 0.06, polim, 0, -0.04, zGat - 0.07); }
  // guarda-mato e gatilho
  cx(0.006, 0.005, 0.07, preto, 0, -0.072, zGat); cx(0.006, 0.034, 0.005, preto, 0, -0.056, zGat - 0.035); cx(0.005, 0.022, 0.006, aco, 0, -0.05, zGat + 0.008, 0.25);
  // punho: atrás do gatilho, inclinado para trás, com base
  { const q = peca(0, -0.036, zGat + 0.055, -0.3); em(q, 0.03, 0.09, 0.04, borr, 0, -0.045, 0); em(q, 0.032, 0.008, 0.044, preto, 0, -0.092, 0); }
  // coronha
  if (tipo === 'compacta') { for (const s2 of [-1, 1]) cx(0.01, 0.01, 0.14, aco, s2 * 0.016, 0.018, D.rec / 2 + 0.07); cx(0.05, 0.075, 0.016, borr, 0, 0.002, D.rec / 2 + 0.145); cx(0.04, 0.03, 0.02, preto, 0, 0.014, D.rec / 2 + 0.01); }
  else { cl(0.013, 0.013, 0.07, aco, 0, 0.016, D.rec / 2 + 0.035, 12); cx(0.036, 0.05, 0.12, polim, 0, 0.012, D.rec / 2 + 0.125); cx(0.032, 0.035, 0.075, polim, 0, -0.026, D.rec / 2 + 0.148); cx(0.04, 0.09, 0.016, borr, 0, -0.004, D.rec / 2 + 0.192); if (tipo === 'carabina') cx(0.028, 0.012, 0.09, preto, 0, 0.042, D.rec / 2 + 0.12); }
  // empunhadura da frente
  if (tipo === 'fuzil') { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.07, 10), borr); e.position.set(0, -0.06, zg - 0.02); e.rotation.x = 0.12; g.add(e); }
  if (tipo === 'carabina') for (const s of [-1, 1]) cx(0.005, 0.005, 0.13, aco, s * 0.014, -0.03, zg - 0.03); // bipé recolhido
  // mira
  if (tipo === 'fuzil') { cx(0.02, 0.012, 0.04, preto, 0, 0.066, -0.02); const aro = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.004, 8, 20), preto); aro.position.set(0, 0.09, -0.02); g.add(aro); const p = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), luz); p.position.set(0, 0.09, -0.02); g.add(p); cx(0.004, 0.02, 0.004, preto, 0, 0.066, zc + 0.02); }
  if (tipo === 'compacta') { cx(0.03, 0.006, 0.045, preto, 0, 0.064, -0.02); for (const s of [-1, 1]) cx(0.003, 0.034, 0.04, preto, s * 0.0145, 0.082, -0.02); cx(0.032, 0.004, 0.04, preto, 0, 0.1, -0.02); cx(0.024, 0.028, 0.002, vidro, 0, 0.083, -0.03); const p = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 6), luz); p.position.set(0, 0.083, -0.029); g.add(p); }
  if (tipo === 'carabina') { cl(0.016, 0.016, 0.16, preto, 0, 0.088, -0.04, 16); cl(0.022, 0.018, 0.05, preto, 0, 0.088, -0.14, 16); cl(0.019, 0.016, 0.035, preto, 0, 0.088, 0.055, 16); cl(0.0195, 0.0195, 0.003, vidro, 0, 0.088, -0.166, 16); cl(0.0165, 0.0165, 0.003, vidro, 0, 0.088, 0.074, 16); for (const z of [-0.085, 0.01]) cx(0.014, 0.024, 0.014, aco, 0, 0.066, z); cl(0.007, 0.007, 0.016, aco, 0, 0.108, -0.04, 8).rotation.x = 0; }
  // três luzes de carga, no alto da culatra, viradas para o jogador
  const cargas = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.005, 0.02), luz.clone()); c.position.set(-0.0145, 0.05, D.rec / 2 - 0.02 - i * 0.028); c.rotation.z = 0.5; g.add(c); cargas.push(c); }
  // onde as mãos seguram: d = punho (mão direita), e = apoio da frente (mão esquerda), e2 = apoio mais perto do corpo, se o braço não alcançar
  const pega = { d: [0, -0.079, zGat + 0.068], e: tipo === 'fuzil' ? [0, -0.066, zg - 0.02] : [0, -0.034, zg + (tipo === 'carabina' ? 0.06 : 0)], e3: [0, -0.034, -D.rec / 2 - 0.04] , punhoE: tipo === 'fuzil' };
  return { g, nucleo, cargas, boca, zb, pega };
}

// "pulsar estelar": pistola de raios em estilo retrô de desenho animado. Corpo arredondado na cor da equipe, colar e barbatana em azul-marinho,
// emissor com prato, mola de anéis e bolinha na ponta, janela oval dos lados e punho que alarga embaixo.
function estelar(cor) {
  const g = new THREE.Group(); const M = (o) => new THREE.MeshStandardMaterial(o); const base = new THREE.Color(cor); const hsl = {}; base.getHSL(hsl);
  const viva = new THREE.Color().setHSL(hsl.h, Math.max(0.75, hsl.s), Math.min(0.7, Math.max(0.46, hsl.l))), clara = new THREE.Color().setHSL(hsl.h, 0.85, 0.86), funda = new THREE.Color().setHSL(hsl.h, 0.8, 0.3);
  const corpoM = M({ color: viva, emissive: viva, emissiveIntensity: 0.12, metalness: 0.25, roughness: 0.28 }), claraM = M({ color: clara, emissive: clara, emissiveIntensity: 0.2, metalness: 0.2, roughness: 0.2 }), fundaM = M({ color: funda, metalness: 0.3, roughness: 0.4 });
  const marinho = M({ color: 0x1b2a72, metalness: 0.4, roughness: 0.32 }), cromo = M({ color: 0xc8d2e4, metalness: 0.95, roughness: 0.15 }), luz = M({ color: 0xfff3b0, emissive: 0xffd76a, emissiveIntensity: 1.5, roughness: 0.3 }), anel = M({ color: clara, emissive: viva, emissiveIntensity: 0.9, roughness: 0.3 });
  const P = (r, y) => new THREE.Vector2(r, y); const deita = (m) => { m.rotation.x = -Math.PI / 2; return m; };
  // corpo: bojo arredondado, mais gordo atrás, com a frente reta para receber o colar
  const corpo = deita(new THREE.Mesh(new THREE.LatheGeometry([P(0, -0.135), P(0.02, -0.132), P(0.038, -0.115), P(0.05, -0.08), P(0.054, -0.03), P(0.052, 0.02), P(0.046, 0.06), P(0.041, 0.085), P(0, 0.085)], 36), corpoM)); corpo.scale.x = 0.8; g.add(corpo);
  // colar azul-marinho com três frisos e o prato do emissor
  const cil = (r1, r2, len, m, z, sx = 0.8) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 32), m); o.rotation.x = Math.PI / 2; o.position.z = z; o.scale.x = sx; g.add(o); return o; };
  cil(0.057, 0.057, 0.03, marinho, -0.098); for (const z of [-0.088, -0.098, -0.108]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.0575, 0.0022, 6, 36), claraM); a.position.z = z; a.scale.x = 0.8; g.add(a); }
  cil(0.03, 0.05, 0.022, marinho, -0.124, 1);
  // emissor: haste de cromo, mola de quatro anéis que diminuem e bolinha acesa na ponta
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.008, 0.14, 10), cromo); haste.rotation.x = -Math.PI / 2; haste.position.z = -0.2; g.add(haste);
  [[-0.15, 0.03], [-0.176, 0.024], [-0.2, 0.018], [-0.222, 0.012]].forEach(([z, r]) => { const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0042, 8, 28), anel); a.position.z = z; a.rotation.y = 0.12; g.add(a); });
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 8, 16), cromo); boca.position.z = -0.262; g.add(boca); const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 12), luz); nucleo.position.z = -0.275; g.add(nucleo);
  // barbatana em cima, janela oval dos lados e botão atrás
  { const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(0.03, 0.05, 0.1, 0.052); f.quadraticCurveTo(0.055, 0.028, 0.075, 0); f.closePath(); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), marinho); b.rotation.y = -Math.PI / 2; b.position.set(0.004, 0.044, -0.04); g.add(b); }
  for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), claraM); j.scale.set(0.18, 0.62, 1.25); j.position.set(s * 0.04, 0.008, -0.015); g.add(j); }
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 12), fundaM); b.position.set(0, 0.006, 0.134); b.scale.z = 0.6; g.add(b); }
  // três arcos acesos no dorso, atrás da barbatana: são as cargas
  const cargas = []; for (let i = 0; i < 3; i++) { const z = 0.04 + i * 0.026; const r = [0.0505, 0.048, 0.0445][i]; const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0045, 8, 20, Math.PI * 0.62), luz.clone()); a.position.z = z; a.rotation.z = Math.PI * 0.19; a.scale.x = 0.8; g.add(a); cargas.push(a); }
  // punho que alarga embaixo, com sola azul-marinho; gatilho e guarda
  { const f = new THREE.Shape(); f.moveTo(-0.01, 0); f.lineTo(0.034, 0); f.quadraticCurveTo(0.04, -0.05, 0.072, -0.1); f.lineTo(0.02, -0.112); f.quadraticCurveTo(0.004, -0.06, -0.01, 0); const p2 = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 }), corpoM); p2.rotation.y = -Math.PI / 2; p2.position.set(0.011, -0.036, 0.03); g.add(p2);
    const s2 = new THREE.Shape(); s2.moveTo(0.018, -0.108); s2.lineTo(0.074, -0.096); s2.lineTo(0.078, -0.108); s2.lineTo(0.02, -0.122); s2.closePath(); const sola = new THREE.Mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.026, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }), marinho); sola.rotation.y = -Math.PI / 2; sola.position.set(0.013, -0.036, 0.03); g.add(sola); }
  const guarda = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0035, 8, 20, Math.PI), marinho); guarda.position.set(0, -0.046, 0.012); guarda.rotation.set(Math.PI, Math.PI / 2, 0); g.add(guarda);
  const gat = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.022, 8), claraM); gat.position.set(0, -0.056, 0.016); gat.rotation.x = Math.PI - 0.3; g.add(gat);
  return { g, nucleo, cargas, boca, estelar: true, corCarga: 0xfff3b0, pega: { d: [0, -0.092, 0.062], e: [-0.012, -0.118, 0.07], e3: [-0.012, -0.118, 0.07], punhoE: true, pistola: true } };
}

// Braços e mãos da visão em primeira pessoa: antebraço, faixa da equipe no pulso e luva fechada no punho e no apoio da frente.
// Entram no grupo da arma (acompanham o recuo e o balanço). As medidas estão no espaço da arma, que aponta para -Z.
// pose = onde a arma fica na tela (primeira pessoa: faz mãos e antebraços). Sem pose, faz só as mãos, para os personagens vistos de fora,
// com o apoio da frente mais perto do corpo, e devolve onde cada pulso deve chegar.
export function bracosVm(arma, cor, pose) {
  const M = (o) => new THREE.MeshStandardMaterial(o); const q = new THREE.Group(); const pg = arma.pega;
  const pele = M({ color: 0x74492f, roughness: 0.78, metalness: 0.02 }), luva = M({ color: 0x1d2026, roughness: 0.7, metalness: 0.12 }), luva2 = M({ color: 0x343a44, roughness: 0.6, metalness: 0.2 }), faixa = M({ color: cor, emissive: cor, emissiveIntensity: 0.35, roughness: 0.5 });
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]); const cima = new THREE.Vector3(0, 1, 0);
  const tubo = (a, b, r1, r2, m, seg = 14) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, d.length(), seg), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(cima, d.clone().normalize()); q.add(o); return o; };
  const bola = (p, r, m, e) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.copy(p); if (e) o.scale.set(e[0], e[1], e[2]); q.add(o); return o; };
  // antebraço do cotovelo (fora da tela) até o pulso, com faixa da equipe e punho da luva
  const braco = (cot, pul) => { const d = pul.clone().sub(cot).normalize(); const meio = cot.clone().lerp(pul, 0.42), l2 = meio.distanceTo(pul); const em = (t) => pul.clone().addScaledVector(d, -t), raio = (t) => 0.031 + Math.min(1, t / l2) * 0.019; const anel = (t1, t2, m, folga) => tubo(em(t1), em(t2), raio(t1) + folga, raio(t2) + folga, m, 18);
    tubo(cot, meio, 0.047, 0.05, pele, 18); tubo(meio, pul, 0.05, 0.031, pele, 18); bola(meio, 0.05, pele); bola(cot, 0.047, pele); anel(0.045, -0.012, luva2, 0.004); anel(0.075, 0.045, faixa, 0.0045); anel(0.135, 0.095, luva, 0.004); anel(0.124, 0.106, luva2, 0.0065); };
  // mão fechada em volta de um cabo: c = centro do cabo, eixo = direção do cabo (de baixo para cima), lado = +1 mão direita, -1 esquerda
  const fechada = (c, eixo, lado, pul) => {
    const up = eixo.clone().normalize(); const tras = pul.clone().sub(c); tras.addScaledVector(up, -tras.dot(up)).normalize(); const fora = new THREE.Vector3().crossVectors(up, tras).multiplyScalar(lado).normalize();
    // palma atrás do cabo, dorso com placa, quatro dedos dando a volta pela frente e polegar por dentro
    const palma = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.074, 0.03), luva); palma.position.copy(c).addScaledVector(tras, 0.028); const mx = new THREE.Matrix4().makeBasis(fora, up, tras); palma.quaternion.setFromRotationMatrix(mx); q.add(palma);
    const dorso = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.05, 0.008), luva2); dorso.position.copy(c).addScaledVector(tras, 0.046).addScaledVector(up, 0.004); dorso.quaternion.copy(palma.quaternion); q.add(dorso);
    for (let i = 0; i < 4; i++) { const h = 0.027 - i * 0.018; const base = c.clone().addScaledVector(up, h); const p1 = base.clone().addScaledVector(fora, 0.03).addScaledVector(tras, 0.02), p2 = base.clone().addScaledVector(fora, 0.032).addScaledVector(tras, -0.024), p3 = base.clone().addScaledVector(fora, -0.012).addScaledVector(tras, -0.034); tubo(p1, p2, 0.0095, 0.009, luva, 8); tubo(p2, p3, 0.009, 0.0085, luva, 8); bola(p2, 0.0098, luva2); bola(p3, 0.0088, luva); }
    const t1 = c.clone().addScaledVector(up, 0.03).addScaledVector(fora, -0.03).addScaledVector(tras, 0.022), t2 = c.clone().addScaledVector(up, 0.038).addScaledVector(fora, -0.032).addScaledVector(tras, -0.03); tubo(t1, t2, 0.0105, 0.009, luva, 8); bola(t2, 0.0095, luva); bola(t1, 0.011, luva2);
    tubo(pul, c.clone().addScaledVector(tras, 0.03), 0.031, 0.03, luva, 10);
  };
  // mão aberta por baixo do guarda-mão: palma em concha, dedos subindo pelo lado de lá e polegar pelo lado de cá
  const concha = (c, pul) => {
    const palma = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.022, 0.09), luva); palma.position.set(c.x, c.y - 0.013, c.z); q.add(palma); const dorso = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.06), luva2); dorso.position.set(c.x, c.y - 0.027, c.z + 0.005); q.add(dorso);
    for (let i = 0; i < 4; i++) { const z = c.z - 0.034 + i * 0.021; tubo(new THREE.Vector3(c.x + 0.03, c.y - 0.012, z), new THREE.Vector3(c.x + 0.034, c.y + 0.03, z), 0.0095, 0.0085, luva, 8); bola(new THREE.Vector3(c.x + 0.034, c.y + 0.03, z), 0.0088, luva2); }
    tubo(new THREE.Vector3(c.x - 0.03, c.y - 0.012, c.z + 0.02), new THREE.Vector3(c.x - 0.034, c.y + 0.03, c.z - 0.012), 0.0105, 0.009, luva, 8); bola(new THREE.Vector3(c.x - 0.034, c.y + 0.03, c.z - 0.012), 0.0095, luva2);
    tubo(pul, new THREE.Vector3(c.x - 0.012, c.y - 0.016, c.z + 0.035), 0.031, 0.03, luva, 10); bola(new THREE.Vector3(c.x - 0.02, c.y - 0.014, c.z + 0.02), 0.03, luva, [0.9, 0.7, 1.4]);
  };
  const fora = !pose; const punhoE = pg.punhoE && (!fora || pg.pistola); const d = V(pg.d), e = V(fora ? pg.e3 : pg.e); const daCam = (x, y, z) => new THREE.Vector3(x - pose[0], y - pose[1], z - pose[2]).applyAxisAngle(cima, -pose[3]).divideScalar(pose[4]); // ponto dado em relação ao olho do jogador
  // direita: cabo inclinado para trás; pulso atrás e abaixo, cotovelo embaixo à direita, fora da tela
  { const eixo = pg.pistola ? new THREE.Vector3(0, 1, -0.42) : new THREE.Vector3(0, 1, -0.31); const pul = d.clone().add(new THREE.Vector3(0.012, -0.03, 0.085)); fechada(d, eixo, 1, pul); if (!fora) braco(daCam(0.5, -0.5, -0.02), pul); arma.pulsoD = pul; }
  // esquerda: na visão do jogador o pulso fica atrás da mão (o braço sai do próprio corpo e vai para a frente); visto de fora, vem do lado esquerdo
  { const pul = fora ? (punhoE ? e.clone().add(new THREE.Vector3(-0.075, -0.02, 0.05)) : e.clone().add(new THREE.Vector3(-0.085, -0.03, 0.055))) : (punhoE ? e.clone().add(new THREE.Vector3(-0.03, -0.035, 0.085)) : e.clone().add(new THREE.Vector3(-0.04, -0.045, 0.1))); if (punhoE) fechada(e, new THREE.Vector3(0, 1, pg.pistola ? -0.42 : 0.12), -1, pul); else concha(e, pul); if (!fora) braco(daCam(-0.13, -0.43, -0.25), pul); arma.pulsoE = pul; }
  arma.g.add(q); arma.bracos = q; return q;
}

export function criaArma(tipo, cor) { return tipo === 'estelar' ? estelar(cor) : tatica(cor, ['fuzil', 'compacta', 'carabina'].includes(tipo) ? tipo : 'fuzil'); }

// retratos de perfil (para o jogador escolher) e na pose de jogo; fundo transparente
export function retratos(cor, w = 360, h = 150) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const sai = {}; for (const a of ARMAS) for (const modo of ['perfil', 'jogo']) {
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight(0xffffff, 0x556688, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 3); d.position.set(modo === 'perfil' ? -2 : 1, 2.5, 1.5); cena.add(d); const d2 = new THREE.DirectionalLight(0xbfd4ff, 1.2); d2.position.set(-1, 0.5, -2); cena.add(d2);
    const arma = criaArma(a.id, cor); cena.add(arma.g); const cx = new THREE.Box3().setFromObject(arma.g), c = cx.getCenter(new THREE.Vector3()), t = cx.getSize(new THREE.Vector3());
    let cam;
    if (modo === 'perfil') { const lar = Math.max(t.z * 1.08, t.y * 1.08 * w / h); cam = new THREE.OrthographicCamera(-lar / 2, lar / 2, lar * h / w / 2, -lar * h / w / 2, 0.01, 5); cam.position.set(c.x - 2, c.y, c.z); cam.lookAt(c); }
    else { cam = new THREE.PerspectiveCamera(72, w / h, 0.02, 5); const p = POSE[a.id]; arma.g.position.set(p[0], p[1], p[2]); arma.g.rotation.y = p[3]; }
    r.render(cena, cam); sai[a.id + ':' + modo] = r.domElement.toDataURL('image/png');
  }
  r.dispose(); return sai;
}
