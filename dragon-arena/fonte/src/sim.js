// Simulação da partida em passos fixos de 1/30 s, separada do desenho.
// Humanos e personagens virtuais mandam os mesmos comandos; só a origem do comando muda.
import * as THREE from 'three';
import { C, EQUIPES, PERFIS, NIVEIS, rng } from './config.js';
import { Dominio, Zero, Resgate, Treino } from './modes.js';
import { Cerebro } from './bots.js';

const NOMES = { fogo: ['Brasa', 'Chama', 'Faísca'], gelo: ['Geada', 'Neve', 'Cristal'], agua: ['Maré', 'Onda', 'Bruma'] };
const _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

// Dados do mapa já resolvidos sobre a malha de navegação
export class Mapa {
  constructor(world, def) {
    this.world = world; this.def = def; const nav = world.nav;
    if (!nav.cortado) { nav.cortado = true; for (const c of def.navCortes || []) nav.corta(c[0], c[1], c[2], c[3]); }
    this.no = (x, y, z) => nav.nearest(x, y, z, 4);
    this.bases = def.bases.map((b) => ({ ...b, nos: b.pontos.map((p) => this.no(p[0], 0, p[1])) }));
    this.portais = def.portais.map((p) => { const n = this.no(p.p[0], 0, p.p[1]); return { nome: p.nome, no: n, pos: nav.pos(n) }; });
    this.zero = def.zero.map((z) => { const n = this.no(z.p[0], z.p[1], z.p[2]); return { nome: z.nome, no: n, pos: nav.pos(n) }; });
    this.vitimas = def.vitimas.map((z) => { const n = this.no(z.p[0], z.p[1], z.p[2]); return { nome: z.nome, no: n, pos: nav.pos(n) }; });
    // setor de cada nó, pesos pela área caminhável e nós de cada setor
    const S = def.setores; this.setorNo = new Int8Array(nav.n).fill(-1); const cont = new Array(S.length).fill(0); this.nosSetor = S.map(() => []);
    for (let i = 0; i < nav.n; i++) { const s = this.setorDe(nav.x(i), nav.y(i), nav.z(i)); this.setorNo[i] = s; if (s >= 0) { cont[s]++; this.nosSetor[s].push(i); } }
    const tot = cont.reduce((a, b) => a + b, 0) || 1;
    // pesos em pontos percentuais inteiros somando 100
    let pesos = cont.map((c) => Math.floor(c * 100 / tot)); let falta = 100 - pesos.reduce((a, b) => a + b, 0);
    const ordem = cont.map((c, i) => [c * 100 / tot - pesos[i], i]).sort((p, q) => q[0] - p[0]); for (let k = 0; k < falta; k++) pesos[ordem[k % ordem.length][1]]++;
    this.setores = S.map((s, i) => { const l = this.nosSetor[i]; let cx = 0, cy = 0, cz = 0; for (const n of l) { cx += nav.x(n); cy += nav.y(n); cz += nav.z(n); } const k = l.length || 1; const centro = nav.nearest(cx / k, cy / k, cz / k, 6); return { id: s.id, nome: s.nome, peso: pesos[i], nos: l, centro, pos: nav.pos(centro) }; });
    this.campos = new Map();
  }
  setorDe(x, y, z) { const S = this.def.setores; for (let i = 0; i < S.length; i++) { const s = S[i]; if (y < s.y[0] || y >= s.y[1]) continue; for (const r of s.rets) if (x >= r[0] && x < r[1] && z >= r[2] && z < r[3]) return i; } return -1; }
  campo(no) { let f = this.campos.get(no); if (!f) { f = this.world.nav.field([no]); this.campos.set(no, f); } return f; }
  distancia(deNo, ateNo) { return this.campo(ateNo)[deNo]; }
}

export class Partida {
  constructor(world, mapa, o) {
    this.world = world; this.mapa = mapa; this.o = Object.assign({ modo: 'dominio', equipes: ['fogo', 'gelo'], lado: 0, humano: true, nivel: 2, seed: 12345, assist: false }, o);
    this.rand = rng(this.o.seed); this.t = 0; this.ev = []; this.pulsos = []; this.sinais = [];
    this.equipes = this.o.equipes.map((id) => EQUIPES[id]);
    const perfis = PERFIS.map((p) => p.id); for (let i = perfis.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [perfis[i], perfis[j]] = [perfis[j], perfis[i]]; }
    this.ch = []; let pk = 0;
    for (let tm = 0; tm < 2; tm++) for (let k = 0; k < 3; k++) {
      const humano = this.o.humano && tm === this.o.lado && k === 0;
      const perfil = humano ? null : (this.o.perfis && this.o.perfis[pk] ? this.o.perfis[pk++] : perfis[pk++ % perfis.length]);
      this.ch.push({ id: this.ch.length, time: tm, vaga: k, nome: humano ? 'Você' : NOMES[this.o.equipes[tm]][k], bot: !humano, perfil, nivel: this.o.humano && tm === this.o.lado ? Math.max(this.o.nivel, this.o.nivelAliados ?? this.o.nivel) : this.o.nivel,
        pos: new THREE.Vector3(), yaw: 0, pitch: 0, vy: 0, chao: true, hp: C.HP, estado: 'ativo', cargas: C.CHARGES, tTiro: 0, tRecarga: 0, tEsquiva: 0, esqT: 0, esqDir: new THREE.Vector3(),
        prot: 0, quedas: 0, espera: 0, carrega: null, inter: null, revivido: false, vel: new THREE.Vector3(), andou: 0, setor: -1, no: -1,
        cmd: { mx: 0, mz: 0, yaw: 0, pitch: 0, tiro: false, esquiva: false, interagir: false },
        st: { tiros: 0, acertos: 0, dano: 0, quedas: 0, elim: 0, ativo: 0, ajuda: 0, objetivo: 0 }, ultDano: -9, ultPor: -1 });
    }
    this.humano = this.ch.find((c) => !c.bot) || null;
    const M = { dominio: Dominio, zero: Zero, resgate: Resgate, treino: Treino }[this.o.modo];
    this.modo = new M(this); this.nRodadas = this.modo.rodadas; this.rodada = 0; this.placar = [0, 0]; this.historico = [];
    // 'piloto': um jogador simulado no lugar da pessoa (só para as baterias de avaliação; o jogo publicado não usa)
    if (this.o.piloto && this.humano) { this.humano.sim = this.o.piloto; this.humano.nivel = this.o.piloto.nivelEq ?? 2; this.humano.perfil = this.o.piloto.perfil || 'estrategista'; }
    this.cerebros = this.ch.map((c) => (c.bot || c.sim ? new Cerebro(this, c) : null));
    this.iniciaRodada();
  }
  emite(e) { this.ev.push(e); }
  time(t) { return this.ch.filter((c) => c.time === t); }
  ativos(t) { return this.ch.filter((c) => c.time === t && c.estado === 'ativo'); }
  inimigo(t) { return 1 - t; }
  baseDe(time) { const b = this.modo.baseDe ? this.modo.baseDe(time) : time; return this.o.trocaBases ? 1 - b : b; }
  nasce(c, base = this.baseDe(c.time)) {
    const b = this.mapa.bases[base]; const n = b.nos[c.vaga]; this.world.nav.pos(n, c.pos);
    c.yaw = Math.atan2(-b.olhar[0], -b.olhar[1]); c.pitch = 0; c.cmd.yaw = c.yaw; c.cmd.pitch = 0; c.vy = 0; c.hp = C.HP; c.cargas = C.CHARGES; c.tTiro = 0; c.tRecarga = 0; c.esqT = 0; c.tEsquiva = 0;
    c.estado = 'ativo'; c.prot = C.SPAWN_PROTECT; c.carrega = null; c.inter = null; c.no = n; c.precisaSoltar = false; c.chao = true; c.nasceu = c.pos.clone(); c.entrou = false;
  }
  iniciaRodada() {
    this.pulsos.length = 0; this.fase = 'contagem'; this.tFase = 3; this.tRodada = 0;
    for (const c of this.ch) { c.quedas = 0; c.revivido = false; }
    this.modo.iniciaRodada(); for (const c of this.ch) this.nasce(c); this.modo.aposNascer && this.modo.aposNascer();
    for (const b of this.cerebros) b && b.reinicia();
    this.emite({ t: 'rodada', n: this.rodada });
  }
  encerraRodada(res) { // res: {pontos:[a,b], motivo, detalhe}
    if (this.fase !== 'jogo' && this.fase !== 'preparo') return;
    this.placar[0] += res.pontos[0]; this.placar[1] += res.pontos[1]; this.historico.push(Object.assign({ rodada: this.rodada }, res));
    this.fase = this.rodada + 1 < this.nRodadas ? 'fimRodada' : 'fim'; this.tFase = 6; this.emite({ t: 'fimRodada', res, final: this.fase === 'fim' });
  }
  vencedor() { return this.placar[0] === this.placar[1] ? (this.modo.desempate ? this.modo.desempate() : -1) : (this.placar[0] > this.placar[1] ? 0 : 1); }

  passo() {
    const dt = C.STEP; this.t += dt;
    if (this.fase === 'contagem') { this.tFase -= dt; if (this.tFase <= 0) { this.fase = this.modo.temPreparo ? 'preparo' : 'jogo'; this.emite({ t: 'comeca' }); } this.olhares(); return; }
    if (this.fase === 'fimRodada') { this.tFase -= dt; if (this.tFase <= 0) { this.rodada++; this.iniciaRodada(); } return; }
    if (this.fase === 'fim') return;
    this.tRodada += dt;
    // todos decidem olhando o mesmo instante; só depois todos agem (ninguém leva vantagem pela ordem)
    for (const c of this.ch) if (this.cerebros[c.id]) this.cerebros[c.id].pensa(dt);
    this.nTick = (this.nTick || 0) + 1; const ordem = this.nTick & 1 ? this.ch : this.ordemInv || (this.ordemInv = this.ch.slice().reverse());
    for (const c of ordem) {
      if (c.estado === 'ativo' && !c.parado) { this.move(c, dt); this.atira(c, dt); this.interage(c, dt); c.st.ativo += dt; }
      else { c.yaw = c.cmd.yaw; c.pitch = c.cmd.pitch; c.vel.set(0, 0, 0); }
      if (c.prot > 0) c.prot -= dt;
      c.setor = this.mapa.setorDe(c.pos.x, c.pos.y + 0.2, c.pos.z);
    }
    this.voaPulsos(dt);
    this.modo.update(dt);
    for (let i = this.sinais.length - 1; i >= 0; i--) if ((this.sinais[i].t -= dt) <= 0) this.sinais.splice(i, 1);
  }
  olhares() { for (const c of this.ch) { if (c.bot) continue; c.yaw = c.cmd.yaw; c.pitch = c.cmd.pitch; } }

  move(c, dt) {
    const cmd = c.cmd; c.yaw = cmd.yaw; c.pitch = cmd.pitch;
    let mx = cmd.mx, mz = cmd.mz; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    let sp = C.SPEED; if (c.carrega && c.carrega.tipo === 'transporte') sp *= C.RES_CARRY_SLOW;
    if (c.inter && c.inter.prende) { mx = 0; mz = 0; }
    c.tEsquiva = Math.max(0, c.tEsquiva - dt);
    if (cmd.esquiva && c.tEsquiva <= 0 && c.esqT <= 0 && !(c.carrega && c.carrega.tipo === 'transporte')) {
      if (l > 0.2) c.esqDir.set(mx, 0, mz).normalize(); else c.esqDir.set(-Math.sin(c.yaw), 0, -Math.cos(c.yaw));
      c.esqT = C.DODGE_TIME; c.tEsquiva = C.DODGE_CD; c.inter = null; this.emite({ t: 'esquiva', id: c.id });
    }
    cmd.esquiva = false;
    let vx = mx * sp, vz = mz * sp;
    if (c.esqT > 0) { const v = C.DODGE_DIST / C.DODGE_TIME; vx = c.esqDir.x * v; vz = c.esqDir.z * v; c.esqT -= dt; }
    const dist = Math.hypot(vx, vz) * dt; const n = Math.max(1, Math.ceil(dist / 0.14)); const ox = c.pos.x, oz = c.pos.z;
    for (let k = 0; k < n; k++) { c.pos.x += vx * dt / n; c.pos.z += vz * dt / n; this.world.colide(c.pos); }
    const L = this.mapa.def.limites; c.pos.x = Math.max(L.x[0], Math.min(L.x[1], c.pos.x)); c.pos.z = Math.max(L.z[0], Math.min(L.z[1], c.pos.z));
    // chão
    if (c.chao) {
      const g = this.world.chao(c.pos.x, c.pos.y, c.pos.z, 0.6, 0.55);
      if (g === null) { c.chao = false; c.vy = 0; }
      else if (g > c.pos.y) c.pos.y = Math.min(g, c.pos.y + 5.5 * dt); else c.pos.y = Math.max(g, c.pos.y - 7 * dt);
    } else {
      c.vy -= 20 * dt; const ny = c.pos.y + c.vy * dt; const g = this.world.chao(c.pos.x, c.pos.y, c.pos.z, 0.3, Math.max(0.1, c.pos.y - ny + 0.05));
      if (g !== null && ny <= g) { c.pos.y = g; c.chao = true; c.vy = 0; } else c.pos.y = ny;
      if (c.pos.y < -7) { const k = this.world.nav.nearest(c.pos.x, 0.5, c.pos.z, 8); if (k >= 0) this.world.nav.pos(k, c.pos); c.chao = true; c.vy = 0; }
    }
    c.vel.set((c.pos.x - ox) / dt, 0, (c.pos.z - oz) / dt); c.andou += Math.hypot(c.pos.x - ox, c.pos.z - oz);
  }
  olho(c, out = new THREE.Vector3()) { return out.set(c.pos.x, c.pos.y + C.EYE, c.pos.z); }
  peito(c, out = new THREE.Vector3()) { return out.set(c.pos.x, c.pos.y + 1.1, c.pos.z); }
  direcao(yaw, pitch, out = new THREE.Vector3()) { const cp = Math.cos(pitch); return out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp); }

  atira(c, dt) {
    c.tTiro = Math.max(0, c.tTiro - dt);
    if (c.cargas < C.CHARGES) { c.tRecarga += dt; if (c.tRecarga >= C.RECHARGE) { c.cargas++; c.tRecarga = 0; if (c.cargas === C.CHARGES) this.emite({ t: 'recarga', id: c.id }); } }
    if (!c.cmd.tiro) return;
    if (c.cargas <= 0 || c.tTiro > 0 || (c.carrega && c.carrega.tipo === 'transporte') || this.fase !== 'jogo' && !(this.fase === 'preparo' && this.modo.podeAgir(c))) return;
    const o = this.olho(c, _a); const d = this.direcao(c.yaw, c.pitch, _d);
    if (!c.bot && this.o.assist) { // ajuda de mira: no máximo 4°, só para quem já está visível no cone
      let best = null, ba = C.AIM_ASSIST_DEG * Math.PI / 180;
      for (const e of this.ch) { if (e.time === c.time || e.estado !== 'ativo') continue; const p = this.peito(e, _b); _c.subVectors(p, o); const dist = _c.length(); if (dist > C.RANGE + 1) continue; let ang = _c.normalize().angleTo(d); if (this.o.assistV && ang >= ba) { const dv = Math.abs(Math.asin(_c.y) - Math.asin(d.y)); const dh = Math.abs(Math.atan2(Math.sin(Math.atan2(_c.x, _c.z) - Math.atan2(d.x, d.z)), Math.cos(Math.atan2(_c.x, _c.z) - Math.atan2(d.x, d.z)))); if (dh < ba && dv < 0.42) ang = dh; } if (ang < ba && this.world.livre(o, p)) { ba = ang; best = _c.clone(); } }
      if (best) d.copy(best);
    }
    c.cargas--; c.tTiro = C.FIRE_GAP; c.prot = 0; c.inter = null; c.st.tiros++;
    this.pulsos.push({ dono: c.id, time: c.time, p: o.clone().addScaledVector(d, 0.3), d: d.clone(), dist: 0.3, id: this.t + c.id });
    this.emite({ t: 'tiro', id: c.id, p: o.clone(), d: d.clone() });
  }
  voaPulsos(dt) {
    if (this.nTick & 1) this.pulsos.reverse();
    for (let i = this.pulsos.length - 1; i >= 0; i--) {
      const u = this.pulsos[i]; let passo = Math.min(C.PULSE_SPEED * dt, C.RANGE - u.dist); let fim = passo <= 1e-4;
      const parede = this.world.raySolid(u.p, u.d, passo); let alc = parede ? parede.distance : passo; let alvo = null;
      for (const e of this.ch) {
        if (e.time === u.time || (e.estado !== 'ativo')) continue;
        // distância do raio ao eixo vertical do personagem (cápsula)
        const ex = e.pos.x - u.p.x, ez = e.pos.z - u.p.z; const hl = Math.hypot(u.d.x, u.d.z); let tt;
        if (hl < 1e-4) tt = 0; else tt = (ex * u.d.x + ez * u.d.z) / (hl * hl);
        tt = Math.max(0, Math.min(alc, tt)); const px = u.p.x + u.d.x * tt, py = u.p.y + u.d.y * tt, pz = u.p.z + u.d.z * tt;
        const dh = Math.hypot(px - e.pos.x, pz - e.pos.z); if (dh > 0.38) continue; if (py < e.pos.y + 0.05 || py > e.pos.y + C.HEIGHT + 0.12) continue;
        const te = Math.max(0, tt - Math.sqrt(Math.max(0, 0.38 * 0.38 - dh * dh)) / (hl || 1)); if (te <= alc) { alc = te; alvo = e; }
      }
      u.p.addScaledVector(u.d, alc); u.dist += alc;
      if (alvo) { this.dano(alvo, C.DAMAGE, this.ch[u.dono]); fim = true; this.emite({ t: 'acerto', alvo: alvo.id, dono: u.dono, p: u.p.clone() }); }
      else if (parede && alc >= parede.distance - 1e-4) { fim = true; this.emite({ t: 'impacto', p: u.p.clone(), time: u.time }); }
      if (u.dist >= C.RANGE - 1e-3) fim = true;
      if (fim) this.pulsos.splice(i, 1);
    }
  }
  dano(alvo, q, por) {
    if (alvo.prot > 0 || alvo.estado !== 'ativo') return;
    alvo.hp -= q; alvo.ultDano = this.t; alvo.ultPor = por ? por.id : -1; alvo.inter = null;
    if (por) { por.st.acertos++; por.st.dano += q; }
    this.emite({ t: 'dano', id: alvo.id, por: por ? por.id : -1, de: por ? por.pos.clone() : null });
    if (alvo.hp <= 0) { alvo.hp = 0; alvo.st.quedas++; alvo.quedas++; if (por) por.st.elim++; this.soltaVitima(alvo); this.modo.aoCair(alvo, por); this.emite({ t: 'queda', id: alvo.id, por: por ? por.id : -1 }); }
  }
  soltaVitima(c) { if (c.carrega) { c.carrega.estado = 'espera'; c.carrega.com = null; c.carrega = null; } }

  interage(c, dt) {
    const alvo = this.modo.alvoInteracao(c); c.alvoInter = alvo;
    if (!c.cmd.interagir) c.precisaSoltar = false;
    if (!c.cmd.interagir || !alvo || c.precisaSoltar) { if (c.inter) { if (c.inter.aberto && alvo && c.cmd.interagir === false && !c.bot) { /* painel aberto continua até fechar */ } else if (!c.inter.aberto) c.inter = null; } return; }
    if (!c.inter || c.inter.chave !== alvo.chave) c.inter = { chave: alvo.chave, t: 0, tempo: alvo.tempo, prende: !!alvo.prende, rotulo: alvo.rotulo };
    if (c.inter.aberto) return;
    c.inter.t += dt;
    if (c.inter.t >= c.inter.tempo) { const fica = this.modo.concluiInteracao(c, alvo); if (fica) c.inter.aberto = true; else { c.inter = null; c.precisaSoltar = true; } }
  }
  // ref: a quem a ordem se refere. Quem está fora da rodada comanda a partir do aliado que acompanha.
  sinal(c, ordem, pos, ref) { const r = ref || c; this.sinais.push({ de: c.id, time: c.time, ordem, pos: (pos || r.pos).clone(), t: 8 }); this.emite({ t: 'sinal', de: c.id, ordem }); for (const b of this.cerebros) if (b && b.c.bot && b.c.time === c.time) b.recebeOrdem(r, ordem, pos || r.pos); }
}
