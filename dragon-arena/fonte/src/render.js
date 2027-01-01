// Desenho da partida: cenário, personagens, lançador em primeira pessoa, pulsos e marcadores de missão.
import * as THREE from 'three';
import { criaArma, bracosVm, POSE, retratos } from './armas.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { C, VER } from './config.js';

const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _e = new THREE.Vector3(), _p1 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _pq = new THREE.Quaternion();
const ARMA3 = { x: 0.12, y: 1.29, z: -0.26, giro: 0.1 }; // onde a arma fica em terceira pessoa, em relação aos pés (coronha no ombro direito)
const lerpAng = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

function rotulo(texto, cor = '#ffffff', fundo = 'rgba(8,16,32,.72)', tam = 44) {
  const cv = document.createElement('canvas'); const g = cv.getContext('2d'); g.font = `800 ${tam}px system-ui,sans-serif`; const w = Math.ceil(g.measureText(texto).width) + 36; cv.width = w; cv.height = tam + 26;
  g.font = `800 ${tam}px system-ui,sans-serif`; g.fillStyle = fundo; g.beginPath(); g.roundRect(0, 0, w, cv.height, 16); g.fill(); g.fillStyle = cor; g.textBaseline = 'middle'; g.fillText(texto, 18, cv.height / 2 + 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w / 150, cv.height / 150, 1); s.renderOrder = 20; return s;
}

export class Cena {
  constructor(canvas, qualidade = 'media') {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: qualidade !== 'baixa', powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.3;
    this.cena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(74, 1, 0.06, 260); this.cena.add(this.cam);
    this.qualidade = qualidade; this.fx = []; this.pulsos = new Map(); this.bonecos = []; this.marcas = []; this.relogio = 0;
    this.redimensiona();
  }
  redimensiona() { const w = innerWidth, h = innerHeight; const pr = Math.min(devicePixelRatio || 1, { baixa: 1, media: 1.5, alta: 2 }[this.qualidade] || 1.5); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = (this.fovBase || 74) + (w / h < 1.5 ? 6 : -2); this.cam.updateProjectionMatrix(); }
  async carrega(mapa, aoProgresso = () => { }) {
    const L = new GLTFLoader(); const def = mapa.def;
    this.cena.background = new THREE.Color(def.ceu); this.cena.fog = new THREE.Fog(def.neblina[0], def.neblina[1], def.neblina[2]);
    this.cena.add(new THREE.HemisphereLight(0xe6efff, 0x8a7a66, 2.3)); const sol = new THREE.DirectionalLight(0xfff0d8, 1.7); sol.position.set(30, 50, 18); this.cena.add(sol); this.cena.add(new THREE.AmbientLight(0xffffff, 0.35));
    const [g, ag] = await Promise.all([L.loadAsync(def.arquivos.glb, (e) => aoProgresso(e.loaded / (e.total || 2.6e6))), L.loadAsync('assets/agente.glb?v=' + VER)]);
    g.scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = true; const m = o.material; if (m && m.transparent) m.depthWrite = false; if (this.qualidade === 'baixa' && m) { m.envMapIntensity = 0; } } });
    this.cena.add(g.scene); this.mapaObj = g.scene;
    for (const p of def.props || []) { const m = new THREE.Mesh(new THREE.BoxGeometry(...p.tam), new THREE.MeshStandardMaterial({ color: p.cor, roughness: 0.8 })); m.position.set(...p.pos); this.cena.add(m); }
    this.agente = ag; const TL = new THREE.TextureLoader(); [this.texRoupa, this.texEquipe] = await Promise.all([TL.loadAsync('assets/agente-tatico.webp?v=' + VER), TL.loadAsync('assets/agente-equipe.webp?v=' + VER)]);
  }

  // ---------- personagens
  criaBoneco(cor, escala = 1, tatico = true) {
    const obj = SkeletonUtils.clone(this.agente.scene); const tint = new THREE.Color(cor); const mapa = tatico ? this.roupa(cor) : null;
    obj.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.material = o.material.clone(); if (mapa) { o.material.map = mapa; o.material.emissiveMap = null; o.material.color = new THREE.Color(0xffffff).lerp(tint, 0.06); o.material.emissive = tint.clone(); o.material.emissiveIntensity = 0; o.material.userData = { ei: 0, pisca: 0.14 }; o.material.roughness = 0.82; o.material.needsUpdate = true; } else { o.material.color = new THREE.Color(0xffffff).lerp(tint, 0.45); o.material.emissive = tint.clone().multiplyScalar(0.07); o.material.roughness = 0.7; } o.material.metalness = 0.05; o.frustumCulled = false; } });
    if (tatico) this.equipa(obj, cor);
    obj.scale.setScalar(escala); const mixer = new THREE.AnimationMixer(obj); const acts = {};
    for (const a of this.agente.animations) { acts[a.name] = mixer.clipAction(a); }
    acts.Running.play(); acts.Walking.play(); acts.Running.weight = 0; acts.Walking.weight = 1; if (acts.Lie_Down_Hands_Spread) { acts.Lie_Down_Hands_Spread.setLoop(THREE.LoopOnce); acts.Lie_Down_Hands_Spread.clampWhenFinished = true; }
    const grupo = new THREE.Group(); const pivo = new THREE.Group(); obj.rotation.y = Math.PI; pivo.add(obj); grupo.add(pivo); this.cena.add(grupo);
    return { grupo, pivo, obj, mixer, acts, deitado: false, yaw: 0 };
  }
  // roupa tática: textura neutra + faixas na cor da equipe (peito, costas e braçadeiras); uma textura por cor, guardada
  roupa(cor) {
    this.roupas = this.roupas || {}; if (this.roupas[cor]) return this.roupas[cor]; const base = this.texRoupa.image, masc = this.texEquipe.image; const T = base.width;
    const cv = document.createElement('canvas'); cv.width = cv.height = T; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(masc, 0, 0, T, T); const M = g.getImageData(0, 0, T, T).data; g.drawImage(base, 0, 0); const im = g.getImageData(0, 0, T, T), D = im.data; const c = new THREE.Color(cor); const r = c.r * 255, gg = c.g * 255, b = c.b * 255;
    for (let i = 0; i < D.length; i += 4) { const k = M[i] / 255; if (k < 0.04) continue; const l = (D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11) / 153; D[i] = D[i] * (1 - k) + Math.min(255, r * l) * k; D[i + 1] = D[i + 1] * (1 - k) + Math.min(255, gg * l) * k; D[i + 2] = D[i + 2] * (1 - k) + Math.min(255, b * l) * k; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (this.roupas[cor] = t);
  }
  // equipamento em volume preso aos ossos: capacete, placas do colete, bolsos, mochila de rádio, joelheiras e coldre
  equipa(obj, cor) {
    obj.updateMatrixWorld(true); const osso = (n) => obj.getObjectByName('mixamorig' + n) || obj.getObjectByName('mixamorig:' + n);
    const M = this.matEquip || (this.matEquip = { esc: new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.78, metalness: 0.12 }), lona: new THREE.MeshStandardMaterial({ color: 0x3a4138, roughness: 0.9, metalness: 0.02 }), preto: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.55, metalness: 0.25 }), visor: new THREE.MeshStandardMaterial({ color: 0x0c1320, roughness: 0.12, metalness: 0.85 }) });
    const eq = new THREE.MeshStandardMaterial({ color: new THREE.Color(cor).multiplyScalar(0.4), emissive: cor, emissiveIntensity: 0.06, roughness: 0.6 }); eq.userData = { ei: 0.06, pisca: 1.2 }; for (const k in M) M[k].userData = { ei: -1 };
    const G = this.geoEquip || (this.geoEquip = { casco: new THREE.SphereGeometry(0.129, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.57), aro: new THREE.TorusGeometry(0.127, 0.0125, 8, 28), cx: new THREE.BoxGeometry(1, 1, 1), esf: new THREE.SphereGeometry(1, 14, 10), cil: new THREE.CylinderGeometry(1, 1, 1, 10) });
    const poe = (nome, geo, mat, p, e, r) => { const o = osso(nome); if (!o) return null; const m = new THREE.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); m.scale.set(e[0], e[1], e[2]); if (r) m.rotation.set(r[0], r[1], r[2]); m.castShadow = false; obj.add(m); m.updateMatrixWorld(true); o.attach(m); return m; };
    // capacete com faixa da equipe, protetores de orelha e óculos erguidos na testa
    poe('Head', G.casco, M.esc, [0.003, 1.64, -0.018], [0.95, 0.98, 1.1], [-0.12, 0, 0]); poe('Head', G.aro, eq, [0.003, 1.635, -0.018], [0.955, 1.105, 1.6], [Math.PI / 2 - 0.12, 0, 0]);
    poe('Head', G.cx, M.esc, [0.106, 1.585, -0.03], [0.028, 0.075, 0.085]); poe('Head', G.cx, M.esc, [-0.1, 1.585, -0.03], [0.028, 0.075, 0.085]);
    poe('Head', G.cx, M.visor, [0.003, 1.705, 0.092], [0.14, 0.038, 0.03], [-0.62, 0, 0]); poe('Head', G.cx, M.preto, [0.003, 1.69, 0.075], [0.19, 0.012, 0.05], [-0.62, 0, 0]);
    // colete: placa da frente com a cor da equipe, placa das costas, bolsos e rádio
    poe('Spine2', G.cx, M.esc, [0.003, 1.235, 0.098], [0.285, 0.235, 0.05], [0.1, 0, 0]); poe('Spine2', G.cx, eq, [0.003, 1.275, 0.126], [0.15, 0.075, 0.012], [0.1, 0, 0]);
    poe('Spine2', G.cx, M.esc, [0.003, 1.22, -0.15], [0.275, 0.27, 0.05], [-0.06, 0, 0]); poe('Spine2', G.cx, eq, [0.003, 1.285, -0.178], [0.16, 0.06, 0.012], [-0.06, 0, 0]);
    poe('Spine2', G.cx, M.lona, [0.085, 1.2, -0.2], [0.1, 0.16, 0.065]); poe('Spine2', G.cil, M.preto, [0.118, 1.36, -0.21], [0.005, 0.2, 0.005]);
    for (const x of [-0.092, 0.003, 0.098]) { poe('Spine', G.cx, M.lona, [x, 1.085, 0.118], [0.078, 0.105, 0.05], [0.05, 0, 0]); poe('Spine', G.cx, M.preto, [x, 1.128, 0.122], [0.08, 0.022, 0.054], [0.05, 0, 0]); }
    poe('Spine', G.cx, M.preto, [0.003, 0.93, 0.0], [0.345, 0.05, 0.25]);
    // ombreiras, joelheiras e coldre na perna direita
    poe('LeftArm', G.esf, eq, [0.205, 1.34, -0.05], [0.076, 0.048, 0.082], [0, 0, -0.35]); poe('RightArm', G.esf, eq, [-0.2, 1.34, -0.05], [0.076, 0.048, 0.082], [0, 0, 0.35]);
    poe('LeftLeg', G.esf, M.preto, [0.128, 0.508, 0.038], [0.05, 0.064, 0.03]); poe('RightLeg', G.esf, M.preto, [-0.121, 0.512, 0.038], [0.05, 0.064, 0.03]);
    poe('RightUpLeg', G.cx, M.preto, [-0.185, 0.69, 0.01], [0.04, 0.15, 0.085]); poe('RightUpLeg', G.cx, M.preto, [-0.1, 0.735, 0.0], [0.19, 0.022, 0.17]);
  }
  // "lançador dragão": corpo torneado e curto, núcleo de energia à vista, coroa de garras na boca e três cristais de carga virados para o jogador
  lancador(cor, pequeno = false) {
    const g = new THREE.Group(); const M = (o) => new THREE.MeshStandardMaterial(o);
    const aco = M({ color: 0x1b2334, metalness: 0.88, roughness: 0.28 }), aco2 = M({ color: 0x34415c, metalness: 0.8, roughness: 0.35 }), ouro = M({ color: 0xe0b552, metalness: 0.95, roughness: 0.22 }), couro = M({ color: 0x2a1c14, metalness: 0.1, roughness: 0.85 });
    const luz = M({ color: cor, emissive: cor, emissiveIntensity: 2.2, roughness: 0.3 }), vidro = M({ color: cor, emissive: cor, emissiveIntensity: 0.8, roughness: 0.12, metalness: 0.1 });
    const deitado = (m) => { m.rotation.x = -Math.PI / 2; return m; }; const P = (r, y) => new THREE.Vector2(r, y);
    // corpo torneado: culatra, câmara larga, pescoço e boca (o eixo Y do torno vira a frente da arma)
    const corpo = deitado(new THREE.Mesh(new THREE.LatheGeometry([P(0, -0.15), P(0.03, -0.15), P(0.041, -0.135), P(0.043, -0.06), P(0.05, -0.045), P(0.052, 0.03), P(0.044, 0.05), P(0.031, 0.07), P(0.029, 0.17), P(0.036, 0.185), P(0.038, 0.215), P(0.03, 0.225), P(0.022, 0.2), P(0, 0.2)], 28), aco)); g.add(corpo);
    // escamas: três anéis dourados na câmara e um friso no pescoço
    for (const [z, r] of [[0.05, 0.0445], [0.0, 0.0535], [-0.025, 0.0535]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0045, 8, 28), ouro); a.position.z = z; g.add(a); }
    for (const z of [-0.1, -0.13, -0.16]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.0305, 0.003, 6, 24), aco2); a.position.z = z; g.add(a); }
    // boca: coroa dourada com três garras e o brilho lá dentro
    const boca = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0075, 10, 26), ouro); boca.position.z = -0.218; g.add(boca);
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; const gr = new THREE.Mesh(new THREE.ConeGeometry(0.0085, 0.05, 8), ouro); gr.position.set(Math.cos(a) * 0.036, Math.sin(a) * 0.036, -0.243); gr.rotation.x = -Math.PI / 2; g.add(gr); }
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), luz); nucleo.position.z = -0.205; g.add(nucleo);
    // núcleo de energia: esfera de vidro presa por um berço dourado, em cima da câmara
    const orbe = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), vidro); orbe.position.set(0, 0.052, 0.012); g.add(orbe);
    const berco = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.005, 8, 24), ouro); berco.position.copy(orbe.position); berco.rotation.x = Math.PI / 2; g.add(berco);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.05, 6), ouro); h.position.set(s * 0.027, 0.07, 0.03); h.rotation.set(0.9, 0, -s * 0.45); g.add(h); } // dois chifres atrás do núcleo
    // cristais de carga, em fila, do núcleo até a culatra: é o que o jogador vê de cima
    const cargas = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.012), luz.clone()); c.scale.set(0.8, 1.15, 1.5); c.position.set(0, 0.05, 0.062 + i * 0.034); g.add(c); cargas.push(c); const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.026), ouro); b2.position.set(0, 0.042, 0.062 + i * 0.034); g.add(b2); }
    // asas laterais (aletas douradas inclinadas para trás)
    for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.08, 0.004); f.lineTo(0.115, 0.034); f.lineTo(0.065, 0.022); f.lineTo(0.015, 0.024); f.closePath(); const asa = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.004, bevelEnabled: false }), ouro); asa.rotation.y = Math.PI / 2; asa.position.set(s * 0.05 - 0.002, -0.012, -0.03); asa.rotation.z = s * 0.5; g.add(asa); }
    // cabo de couro com guarda dourada
    const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.13, 12), couro); cabo.position.set(0, -0.1, 0.09); cabo.rotation.x = 0.32; cabo.scale.x = 0.8; g.add(cabo);
    for (const y of [-0.07, -0.1, -0.13]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0028, 6, 14), ouro); a.position.set(0, y, 0.09 + (y + 0.1) * -0.33); a.rotation.x = Math.PI / 2 + 0.32; a.scale.x = 0.8; g.add(a); }
    const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), ouro); pomo.position.set(0, -0.165, 0.112); pomo.scale.set(0.8, 0.7, 1); g.add(pomo);
    const guarda = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0045, 8, 18, Math.PI), ouro); guarda.position.set(0, -0.048, 0.035); guarda.rotation.set(Math.PI, Math.PI / 2, 0); g.add(guarda);
    if (pequeno) g.scale.setScalar(0.9);
    return { g, nucleo, cargas, boca, orbe };
  }

  retratosArmas(cor, w = 360, h = 150) { const k = cor + w; if (!this._ret || this._retCor !== k) { this._ret = retratos(cor, w, h); this._retCor = k; } return this._ret; }
  // arma em primeira pessoa; pode ser trocada no meio da partida pelos ajustes (a cor é sempre a da equipe)
  fazVm(cor) { if (this.vm) { this.cam.remove(this.vm.g); this.vm = null; } if (this.vmLuz) { this.cam.remove(this.vmLuz); this.vmLuz = null; } const tp = POSE[this.armaTipo] ? this.armaTipo : 'fuzil', ps = POSE[tp]; this.vm = criaArma(tp, cor); bracosVm(this.vm, cor, ps); this.vm.tipo = tp; this.vm.cor = new THREE.Color(cor); this.vm.g.position.set(ps[0], ps[1], ps[2]); this.vm.g.rotation.y = ps[3]; this.vm.g.scale.setScalar(ps[4]); this.vm.base = this.vm.g.position.clone(); this.vm.recuo = 0; this.cam.add(this.vm.g); const l = new THREE.PointLight(cor, tp === 'estelar' ? 0.3 : 0.12, 2); l.position.set(0.2, -0.1, -0.5); this.cam.add(l); this.vmLuz = l; }
  trocaArma() { const m = this.m; if (!m || !m.humano || !this.vm) return; const tp = POSE[this.armaTipo] ? this.armaTipo : 'fuzil'; if (tp !== this.vm.tipo) this.fazVm(m.equipes[m.humano.time].cor); }
  preparaPartida(m) {
    this.limpaPartida(); this.m = m; const hum = m.humano;
    this.bonecos = m.ch.map((c) => {
      const eq = m.equipes[c.time]; const b = this.criaBoneco(eq.cor); b.c = c; b.cor = eq.cor; b.arma = criaArma(c === hum ? (this.armaTipo || 'fuzil') : 'fuzil', eq.cor); b.arma.g.scale.setScalar(0.9);
      b.pivo.add(b.arma.g); b.arma.g.position.set(ARMA3.x, ARMA3.y, ARMA3.z); this.preparaPega(b);
      if (hum && c.time === hum.time && c !== hum) { b.nome = rotulo(c.nome, eq.cor); b.nome.scale.multiplyScalar(0.45); b.nome.position.y = 1.98; b.grupo.add(b.nome); }
      if (c === hum) b.grupo.visible = false;
      return b;
    });
    // lançador em primeira pessoa
    if (hum) this.fazVm(m.equipes[hum.time].cor);
    this.objetosDeMissao();
  }
// a arma em terceira pessoa acompanha o peito e os dois braços são levados até ela (punho e apoio da frente)
  preparaPega(b) {
    const osso = (n) => b.obj.getObjectByName('mixamorig' + n) || b.obj.getObjectByName('mixamorig:' + n); const pg = b.arma.pega;
    const lado = (L) => ({ sup: osso(L + 'Arm'), ant: osso(L + 'ForeArm'), mao: osso(L + 'Hand') });
    bracosVm(b.arma, b.cor); const em = (v) => { const o = new THREE.Object3D(); o.position.copy(v); b.arma.g.add(o); return o; };
    b.pega = { peito: osso('Spine2'), D: lado('Right'), E: lado('Left'), pulsoD: em(b.arma.pulsoD), pulsoE: em(b.arma.pulsoE), y0: null };
    if (!b.pega.D.sup || !b.pega.E.sup || !b.pega.peito) b.pega = null;
  }
  empunha(b) {
    const P = b.pega; if (!P) return; const g = b.arma.g; b.grupo.updateMatrixWorld(true);
    // a arma sobe e desce com o peito (passada e corrida) em vez de ficar parada no ar
    _a.setFromMatrixPosition(P.peito.matrixWorld); b.pivo.worldToLocal(_a); if (P.y0 === null) P.y0 = _a.y; g.position.set(ARMA3.x + _a.x * 0.6, ARMA3.y + (_a.y - P.y0), ARMA3.z + _a.z * 0.6); g.updateMatrixWorld(true);
    _pq.setFromRotationMatrix(b.pivo.matrixWorld);
    // as mãos do personagem somem no pulso: quem segura a arma são as luvas presas nela
    P.D.mao.scale.setScalar(0.001); P.E.mao.scale.setScalar(0.001);
    this.ik(P.D, P.pulsoD, _p1.set(0.55, -1, 0.25).applyQuaternion(_pq)); this.ik(P.E, P.pulsoE, _p1.set(-0.45, -1, 0.1).applyQuaternion(_pq));
  }
  // braço de dois ossos: dobra o cotovelo para a distância certa, aponta o braço para o alvo, vira o cotovelo para baixo e alinha a mão com o cabo
  ik(L, alvoPulso, polo) {
    const gira = (o, q) => { o.parent.getWorldQuaternion(_q1); o.getWorldQuaternion(_q2); o.quaternion.copy(_q1.invert()).multiply(q).multiply(_q2); o.updateWorldMatrix(false, true); };
    _t.setFromMatrixPosition(alvoPulso.matrixWorld); _a.setFromMatrixPosition(L.sup.matrixWorld); _b.setFromMatrixPosition(L.ant.matrixWorld); _c.setFromMatrixPosition(L.mao.matrixWorld);
    const la = _a.distanceTo(_b), lb = _b.distanceTo(_c); L.alc = la + lb; const d = Math.min(la + lb - 0.004, Math.max(Math.abs(la - lb) + 0.02, _a.distanceTo(_t)));
    _u.copy(_a).sub(_b).normalize(); _w.copy(_c).sub(_b).normalize(); const atual = Math.acos(Math.min(1, Math.max(-1, _u.dot(_w)))), quer = Math.acos(Math.min(1, Math.max(-1, (la * la + lb * lb - d * d) / (2 * la * lb))));
    _e.crossVectors(_u, _w); if (_e.lengthSq() < 1e-6) _e.crossVectors(_u, polo); _e.normalize(); gira(L.ant, _q3.setFromAxisAngle(_e, quer - atual));
    _c.setFromMatrixPosition(L.mao.matrixWorld); _u.copy(_c).sub(_a).normalize(); _w.copy(_t).sub(_a).normalize(); gira(L.sup, _q3.setFromUnitVectors(_u, _w));
    _b.setFromMatrixPosition(L.ant.matrixWorld); _u.copy(_b).sub(_a); _u.addScaledVector(_w, -_u.dot(_w)); _e.copy(polo).addScaledVector(_w, -polo.dot(_w));
    if (_u.lengthSq() > 1e-6 && _e.lengthSq() > 1e-6) { _u.normalize(); _e.normalize(); let ang = Math.acos(Math.min(1, Math.max(-1, _u.dot(_e)))); _c.crossVectors(_u, _e); if (_c.dot(_w) < 0) ang = -ang; gira(L.sup, _q3.setFromAxisAngle(_w, ang)); }
  }
  limpaPartida() {
    for (const b of this.bonecos) this.cena.remove(b.grupo); this.bonecos = [];
    for (const o of this.marcas) this.cena.remove(o.obj || o); this.marcas = [];
    for (const p of this.pulsos.values()) this.cena.remove(p); this.pulsos.clear(); for (const f of this.fx) this.cena.remove(f.o); this.fx = [];
    if (this.vm) { this.cam.remove(this.vm.g); this.vm = null; } if (this.vmLuz) { this.cam.remove(this.vmLuz); this.vmLuz = null; }
    this.vit = [];
  }
  coluna(cor, altura = 7, raio = 0.5) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio, altura, 20, 1, true), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); m.position.y = altura / 2; g.add(m); const a = new THREE.Mesh(new THREE.RingGeometry(raio * 1.4, raio * 1.9, 32), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); a.rotation.x = -Math.PI / 2; a.position.y = 0.06; g.add(a); g.userData = { col: m, aro: a }; return g; }
  objetosDeMissao() {
    const m = this.m, mapa = m.mapa; const add = (o) => { this.cena.add(o); this.marcas.push(o); return o; };
    if (m.o.modo === 'dominio') { this.setorObj = mapa.setores.map((s) => { const c = this.coluna(0xcfd6e2, 5, 0.42); c.position.copy(s.pos); const r = rotulo(s.nome, '#ffffff'); r.scale.multiplyScalar(0.8); r.position.y = 2.7; c.add(r); c.userData.rot = r; return add(c); }); }
    if (m.o.modo === 'zero') {
      this.baseObj = new Map(); for (const b of m.modo.bases) { const z = mapa.zero[b]; const g = new THREE.Group(); g.position.copy(z.pos);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.5, 18), new THREE.MeshStandardMaterial({ color: 0x1b2a3f, metalness: 0.6, roughness: 0.4 })); ped.position.y = 0.25; g.add(ped);
        const holo = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0x66e6ff, transparent: true, opacity: 0.55, wireframe: false, blending: THREE.AdditiveBlending, depthWrite: false })); holo.position.y = 1.05; g.add(holo);
        const anel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 32), new THREE.MeshBasicMaterial({ color: 0x66e6ff, transparent: true, opacity: 0.8 })); anel.position.y = 1.05; anel.rotation.x = Math.PI / 2; g.add(anel);
        const r = rotulo(z.nome, '#bff3ff'); r.scale.multiplyScalar(0.6); r.position.y = 1.75; g.add(r); g.userData = { holo, anel, r }; add(g); this.baseObj.set(b, g); }
    }
    if (m.o.modo === 'zero' || m.o.modo === 'resgate') { this.portalObj = mapa.portais.map((p, i) => { if (m.o.modo === 'resgate' && i !== 0) return null; const g = this.coluna(0x58f29a, 4.5, 1.5); g.position.copy(p.pos); const r = rotulo(m.o.modo === 'zero' ? 'SAÍDA' : 'EXTRAÇÃO', '#b6ffd6'); r.position.y = 2.6; g.add(r); return add(g); }); }
    if (m.o.modo === 'resgate') this.criaVitimas();
  }
  criaVitimas() {
    const m = this.m; for (const v of this.vit || []) this.cena.remove(v.b.grupo);
    const cores = { autonoma: '#7dffa8', assustada: '#ffd65a', transporte: '#ff7a7a' }, sinais = { autonoma: 'Acompanha', assustada: 'Assustada', transporte: 'Precisa de transporte' };
    this.vit = m.modo.v.map((v) => { const b = this.criaBoneco('#e9e2d0', 0.96, false); const r = rotulo(sinais[v.tipo], cores[v.tipo]); r.position.y = 2.05; b.grupo.add(r); b.r = r; b.grupo.visible = false; return { v, b }; });
  }

  efeito(pos, cor, tam = 0.5, dur = 0.28) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); o.position.copy(pos); this.cena.add(o); this.fx.push({ o, t: 0, dur, tam }); }

  // ---------- quadro
  desenha(dt, visao) {
    const m = this.m; this.relogio += dt; if (!m) { this.r.render(this.cena, this.cam); return; }
    const hum = m.humano; const corEq = (t) => m.equipes[t].cor;
    // personagens
    for (const b of this.bonecos) {
      const c = b.c; const vivo = c.estado === 'ativo' || c.estado === 'caido'; const proprio = c === hum && visao.primeira;
      b.grupo.visible = vivo && !proprio; if (!b.grupo.visible) continue;
      b.grupo.position.lerp(c.pos, Math.min(1, dt * 18)); if (b.grupo.position.distanceToSquared(c.pos) > 9) b.grupo.position.copy(c.pos);
      b.yaw = lerpAng(b.yaw, c.yaw, Math.min(1, dt * 12)); b.pivo.rotation.y = b.yaw; b.arma.g.visible = c.estado === 'ativo' && !(c.carrega && c.carrega.tipo === 'transporte'); b.arma.g.rotation.order = 'YXZ'; b.arma.g.rotation.y = ARMA3.giro; b.arma.g.rotation.x = c.pitch;
      const v = Math.hypot(c.vel.x, c.vel.z); const caido = c.estado === 'caido';
      if (caido !== b.deitado) { b.deitado = caido; const L = b.acts.Lie_Down_Hands_Spread; if (L) { if (caido) { L.reset().play(); L.weight = 1; b.acts.Running.weight = 0; b.acts.Walking.weight = 0; } else { L.stop(); } } }
      if (!caido) { const corre = Math.min(1, v / C.SPEED); b.acts.Running.weight = corre; b.acts.Walking.weight = 1 - corre; b.acts.Walking.timeScale = v < 0.2 ? 0.02 : 1; b.acts.Running.timeScale = 1.05; }
      b.mixer.update(dt); if (b.arma.g.visible && !caido) this.empunha(b); else if (b.pega) { b.pega.D.mao.scale.setScalar(1); b.pega.E.mao.scale.setScalar(1); }
      b.obj.traverse((o) => { if (o.isMesh && o.material.emissive) { const prot = c.prot > 0 ? 0.6 + 0.4 * Math.sin(this.relogio * 18) : 0; const u = o.material.userData; if (u.ei === undefined) o.material.emissiveIntensity = 1 + prot * 4; else if (u.ei >= 0) o.material.emissiveIntensity = u.ei + prot * u.pisca; } });
      if (b.nome) b.nome.visible = (c.estado === 'ativo' || caido) && this.cam.position.distanceToSquared(b.grupo.position) > 6;
    }
    // vítimas
    for (const { v, b } of this.vit || []) {
      const mostra = v.estado !== 'extraida' && (v.vista || (hum && hum.time !== m.modo.resgate()) || !hum); b.grupo.visible = mostra; if (!mostra) continue;
      b.grupo.position.lerp(v.pos, Math.min(1, dt * 14)); b.pivo.rotation.y = lerpAng(b.pivo.rotation.y, v.yaw, Math.min(1, dt * 10));
      const carregada = v.estado === 'carregada'; b.obj.position.y = carregada ? 0.95 : 0; b.obj.rotation.x = carregada ? -1.2 : 0; b.acts.Walking.timeScale = v.vel > 0.5 ? 1.3 : 0.02; b.acts.Walking.weight = 1; b.acts.Running.weight = 0; b.mixer.update(dt); b.r.visible = v.estado === 'espera';
    }
    // pulsos
    const vivos = new Set();
    for (const u of m.pulsos) { vivos.add(u.id); let o = this.pulsos.get(u.id); if (!o) { o = new THREE.Group(); const cor = corEq(u.time); const esf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: cor })); const ras = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.085, 0.9, 8, 1, true), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); ras.rotation.x = -Math.PI / 2; ras.position.z = 0.5; o.add(esf, ras); const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })); o.add(halo); this.cena.add(o); this.pulsos.set(u.id, o); } o.position.copy(u.p); _v.copy(u.p).add(u.d); o.lookAt(_v); }
    for (const [id, o] of this.pulsos) if (!vivos.has(id)) { this.cena.remove(o); this.pulsos.delete(id); }
    for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; const k = f.t / f.dur; f.o.scale.setScalar(1 + k * f.tam * 6); f.o.material.opacity = 0.9 * (1 - k); if (k >= 1) { this.cena.remove(f.o); this.fx.splice(i, 1); } }
    // marcadores de missão
    if (m.o.modo === 'dominio' && this.setorObj) m.modo.s.forEach((s, i) => { const o = this.setorObj[i]; const cor = s.dono < 0 ? 0xcfd6e2 : new THREE.Color(corEq(s.dono)).getHex(); o.userData.col.material.color.setHex(cor); o.userData.aro.material.color.setHex(s.disputa ? 0xffffff : (s.de >= 0 ? new THREE.Color(corEq(s.de)).getHex() : cor)); o.userData.col.material.opacity = 0.16 + (s.dono >= 0 ? 0.14 : 0) + (s.disputa ? 0.12 * Math.sin(this.relogio * 10) : 0); o.userData.aro.scale.setScalar(1 + (s.prog > 0 ? s.prog : s.neut) * 1.6); const dd = this.cam.position.distanceTo(o.position); o.userData.rot.visible = dd < 16 && !(hum && hum.setor === i) && Math.abs(this.cam.position.y - o.position.y - 1.5) < 2.5; });
    if (m.o.modo === 'zero' && this.baseObj) { const z = m.modo; const meuTime = hum ? hum.time : -1; for (const [b, g] of this.baseObj) { g.userData.holo.rotation.y += dt * 1.4; g.userData.anel.rotation.z += dt * 0.8; const ehNucleo = z.nucleo === b; const sei = ehNucleo && (meuTime === z.ativa() || z.achado || meuTime < 0); const vazia = z.vistas.has(b) && !ehNucleo && meuTime !== z.ativa(); const cor = sei ? 0xff4a3d : (vazia ? 0x56637a : 0x66e6ff); g.userData.holo.material.color.setHex(cor); g.userData.anel.material.color.setHex(cor); g.userData.holo.scale.setScalar(sei ? 1.25 + 0.2 * Math.sin(this.relogio * 8) : (vazia ? 0.6 : 1)); g.userData.r.visible = this.cam.position.distanceToSquared(g.position) > 12; } }
    for (const o of this.portalObj || []) if (o) o.userData.aro.rotation.z += dt;
    // câmera e lançador
    if (visao.primeira && hum) { hum && this.cam.position.set(hum.pos.x, hum.pos.y + C.EYE + visao.balanco, hum.pos.z); this.cam.rotation.set(0, 0, 0); this.cam.rotation.order = 'YXZ'; this.cam.rotation.y = hum.cmd.yaw; this.cam.rotation.x = hum.cmd.pitch; }
    else if (visao.alvo) { const a = visao.alvo; const d = m.direcao(a.yaw, 0, _v); const cab = new THREE.Vector3(a.pos.x, a.pos.y + 1.7, a.pos.z); const tras = new THREE.Vector3(-d.x, 0.28, -d.z).normalize(); const h2 = m.world.raySolid(cab, tras, 3.4); const dist = h2 ? Math.max(0.5, h2.distance - 0.25) : 3.2; this.cam.rotation.order = 'XYZ'; this.cam.position.copy(cab).addScaledVector(tras, dist); this.cam.lookAt(a.pos.x + d.x * 2, a.pos.y + 1.2, a.pos.z + d.z * 2); }
    else if (visao.livre) { this.cam.position.copy(visao.livre.pos); this.cam.lookAt(visao.livre.olha); }
    if (this.vm) {
      const mostra = visao.primeira && hum.estado === 'ativo' && !(hum.carrega && hum.carrega.tipo === 'transporte'); this.vm.g.visible = mostra && !this.semArma; this.vmLuz.visible = mostra;
      this.vm.recuo = Math.max(0, this.vm.recuo - dt * 5); const and = Math.hypot(hum.vel.x, hum.vel.z) / C.SPEED;
      this.vm.g.position.set(this.vm.base.x + Math.sin(this.relogio * 9) * 0.006 * and, this.vm.base.y + Math.abs(Math.cos(this.relogio * 9)) * 0.008 * and - this.vm.recuo * 0.02, this.vm.base.z + this.vm.recuo * 0.09);
      this.vm.g.rotation.x = this.vm.recuo * 0.25 + 0.03; this.vm.nucleo.scale.setScalar(1 + 0.12 * Math.sin(this.relogio * 6)); if (this.vm.orbe) { this.vm.orbe.material.emissiveIntensity = 0.75 + 0.25 * Math.sin(this.relogio * 3) + this.vm.recuo * 2.5; this.vm.orbe.rotation.y += dt * 1.5; }
      this.vm.cargas.forEach((cg, i) => { cg.material.emissiveIntensity = i < hum.cargas ? 1.0 : 0.05; if (i < hum.cargas) { if (this.vm.corCarga) cg.material.color.setHex(this.vm.corCarga); else cg.material.color.copy(this.vm.cor); } else cg.material.color.setHex(this.vm.estelar ? 0x1b2a72 : 0x222222); });
    }
    this.r.render(this.cena, this.cam);
  }
  aoEvento(e) {
    const m = this.m; if (!m) return;
    if (e.t === 'tiro' && m.humano && e.id === m.humano.id && this.vm) this.vm.recuo = 1;
    if (e.t === 'impacto') this.efeito(e.p, m.equipes[e.time].cor, 0.35);
    if (e.t === 'acerto') this.efeito(e.p, 0xffffff, 0.5);
    if (e.t === 'queda') { const c = m.ch[e.id]; this.efeito(_v.set(c.pos.x, c.pos.y + 1, c.pos.z).clone(), m.equipes[c.time].cor, 1.2, 0.5); }
    if (e.t === 'rodada' && m.o.modo === 'resgate') this.criaVitimas();
    if (e.t === 'captura') { const s = m.mapa.setores[e.setor]; this.efeito(_v.set(s.pos.x, s.pos.y + 1, s.pos.z).clone(), m.equipes[e.time].cor, 2, 0.7); }
  }
}
