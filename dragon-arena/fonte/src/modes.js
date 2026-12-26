// As três missões do GDD (mais o treino). Cada uma decide: papéis, o que se pode interagir, quem cai e quanto vale.
import * as THREE from 'three';
import { C, multSobreviventes, fatorDominio, esperaRetorno } from './config.js';

const perto = (a, b, r) => { const dx = a.x - b.x, dz = a.z - b.z, dy = a.y - b.y; return dx * dx + dz * dz <= r * r && Math.abs(dy) < 1.6; };
function sorteia(rand, lista, n) { const l = lista.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n); }

// ------------------------------------------------------------------ DOMINATION
export class Dominio {
  constructor(m) { this.m = m; this.rodadas = 1; this.nome = 'Domination'; this.duracao = m.o.duracao || C.DOM_TIME; }
  iniciaRodada() {
    const S = this.m.mapa.setores; this.s = S.map(() => ({ dono: -1, prog: 0, de: -1, neut: 0, n: [0, 0], disputa: false }));
    this.bruto = [0, 0]; this.mortes = [0, 0]; this.resta = this.duracao; this.prorrogou = false; this.conquistas = [0, 0]; this.curva = []; this.tCurva = 0; this.lider = -1; this.trocas = 0;
  }
  podeAgir() { return true; }
  dominio(t) { let p = 0; this.s.forEach((s, i) => { if (s.dono === t) p += this.m.mapa.setores[i].peso; }); return p; }
  fator(t) { return fatorDominio(this.mortes[t], this.duracao); }
  projetado(t) { return Math.round(this.bruto[t] * this.fator(t)); }
  update(dt) {
    const m = this.m; if (m.fase !== 'jogo') return;
    for (const c of m.ch) if (c.estado === 'espera') { c.espera -= dt; if (c.espera <= 0) { m.nasce(c); m.emite({ t: 'retorno', id: c.id }); } }
    for (const s of this.s) { s.n[0] = 0; s.n[1] = 0; }
    for (const c of m.ch) if (c.estado === 'ativo' && c.setor >= 0) this.s[c.setor].n[c.time]++;
    this.s.forEach((s, i) => {
      const a = s.n[0], b = s.n[1]; s.disputa = a > 0 && b > 0;
      if (s.disputa) return; // com as duas equipes presentes, o progresso congela
      const t = a > 0 ? 0 : (b > 0 ? 1 : -1); const n = Math.max(a, b);
      if (t < 0) { s.prog = 0; s.neut = 0; s.de = -1; return; } // atacantes saíram: apaga o progresso parcial
      if (s.dono === t) { s.prog = 0; s.neut = 0; s.de = -1; return; }
      if (s.de !== t) { s.de = t; s.prog = 0; s.neut = 0; }
      if (s.dono === 1 - t) { s.neut += dt / C.DOM_NEUTRALIZE; if (s.neut >= 1) { s.dono = -1; s.neut = 0; m.emite({ t: 'neutro', setor: i, por: t }); } return; }
      s.prog += dt / C.DOM_CAPTURE[Math.min(3, n)];
      if (s.prog >= 1) { s.dono = t; s.prog = 0; s.de = -1; this.conquistas[t]++; for (const c of m.ch) if (c.time === t && c.estado === 'ativo' && c.setor === i) c.st.objetivo++; m.emite({ t: 'captura', setor: i, time: t }); }
    });
    // área × tempo: um ponto por ponto percentual dominado por segundo
    this.bruto[0] += this.dominio(0) * dt; this.bruto[1] += this.dominio(1) * dt;
    this.tCurva += dt; if (this.tCurva >= 3) { this.tCurva = 0; this.curva.push([Math.round(this.duracao - this.resta), this.dominio(0), this.dominio(1)]); }
    const p0 = this.projetado(0), p1 = this.projetado(1); const l = p0 === p1 ? this.lider : (p0 > p1 ? 0 : 1); if (l !== this.lider) { if (this.lider >= 0) this.trocas++; this.lider = l; }
    this.resta -= dt;
    if (this.resta <= 0) {
      let f0 = this.projetado(0), f1 = this.projetado(1);
      if (f0 === f1 && !this.prorrogou) { this.prorrogou = true; this.resta = C.DOM_OVERTIME; m.emite({ t: 'prorrogacao' }); return; }
      m.encerraRodada({ pontos: [f0, f1], motivo: 'tempo', detalhe: { bruto: this.bruto.map(Math.round), mortes: this.mortes.slice(), fator: [this.fator(0), this.fator(1)], dominioMedio: this.bruto.map((b) => Math.round(b / this.duracao)), conquistas: this.conquistas.slice(), curva: this.curva, trocas: this.trocas, prorrogou: this.prorrogou } });
    }
  }
  desempate() { return this.bruto[0] === this.bruto[1] ? -1 : (this.bruto[0] > this.bruto[1] ? 0 : 1); }
  aoCair(c) {
    const antes = this.fator(c.time); this.mortes[c.time]++; const depois = this.fator(c.time);
    c.estado = 'espera'; c.espera = esperaRetorno(c.quedas);
    if (antes !== depois) this.m.emite({ t: 'fator', time: c.time, antes, depois });
  }
  alvoInteracao() { return null; }
  concluiInteracao() { }
}

// ------------------------------------------------------------------ ZERO
export class Zero {
  constructor(m) { this.m = m; this.rodadas = 2; this.nome = 'Zero'; this.temPreparo = true; this.relogio0 = m.o.duracao || C.ZERO_CLOCK;
    const n = 4 + Math.floor(m.rand() * 3); this.bases = sorteia(m.rand, m.mapa.zero.map((_, i) => i), n).sort((a, b) => a - b); }
  // quem ativa na 1ª rodada: a equipe do jogador (ou a 0); depois inverte
  ativa() { const prim = this.m.o.humano ? this.m.o.lado : 0; return this.m.rodada % 2 === 0 ? prim : 1 - prim; }
  baseDe(time) { return time === this.ativa() ? 0 : 1; }
  iniciaRodada() {
    this.prep = C.ZERO_PREP; this.relogio = this.relogio0; this.nucleo = -1; this.achado = false; this.vistas = new Set(); this.painel = null; this.avisos = new Set();
    this.tAchou = null; this.erros = 0; this.plano = {}; const r = this.m.rand; this.codigo = [Math.floor(r() * 10), Math.floor(r() * 10), Math.floor(r() * 10)]; this.oculto = Math.floor(r() * 3); this.mini = ['memoria', 'percepcao', 'sincronia'][Math.floor(r() * 3)]; this.revelado = false;
  }
  aposNascer() { for (const c of this.m.ch) c.parado = c.time !== this.ativa(); }
  // enquanto espera a liberação, quem vai desativar escolhe por onde começa a busca; os aliados dividem o resto
  planeja(c, base) { if (c.time === this.ativa() || !this.bases.includes(base) || this.nucleo >= 0 && this.m.fase === 'jogo') return false; this.plano[c.id] = base; this.m.emite({ t: 'plano', id: c.id, base }); return true; }
  podeAgir(c) { return c.time === this.ativa(); }
  basePos(i) { return this.m.mapa.zero[i].pos; }
  update(dt) {
    const m = this.m; const A = this.ativa(), D = 1 - A;
    if (m.fase === 'preparo') {
      this.prep -= dt;
      if (this.prep <= 0 && this.nucleo < 0) { for (const c of m.ch) c.parado = false; m.encerraRodada({ pontos: this.pts(D, 3), motivo: 'Preparação terminou sem ativação', detalhe: this.det(D, 3) }); }
      return;
    }
    if (m.fase !== 'jogo') return;
    this.relogio -= dt;
    // GDD: quem é da desativação e não entra na instalação fica em espera, sem direito ao multiplicador
    for (const c of m.ativos(D)) if (!c.entrou && c.nasceu && Math.hypot(c.pos.x - c.nasceu.x, c.pos.z - c.nasceu.z) > 8) c.entrou = true;
    for (const s of [30, 20, 10, 5]) if (this.relogio <= s && !this.avisos.has(s)) { this.avisos.add(s); m.emite({ t: 'alerta', s }); }
    // pulso de proximidade: confirma (ou descarta) o núcleo na região explorada
    for (const c of m.ativos(D)) for (const b of this.bases) { if (this.vistas.has(b)) continue; if (perto(c.pos, this.basePos(b), C.ZERO_PULSE_RANGE)) { this.vistas.add(b); if (b === this.nucleo) { this.achado = true; this.tAchou = this.relogio0 - this.relogio; m.emite({ t: 'nucleo', achou: true, base: b, por: c.id }); } else m.emite({ t: 'nucleo', achou: false, base: b, por: c.id }); } }
    // quem abriu o painel e saiu do alcance, caiu ou foi interrompido libera o painel
    if (this.painel) { const c = m.ch[this.painel.por]; if (c.estado !== 'ativo' || !perto(c.pos, this.basePos(this.nucleo), C.INTERACT_RANGE + 0.3) || !c.inter || !c.inter.aberto) { this.painel = null; if (c.inter) c.inter = null; m.emite({ t: 'painelFecha', id: c.id }); } else if (c.bot || (c.sim && !c.sim.painelNaTela)) { this.painel.t -= dt; if (this.painel.t <= 0) { if (m.rand() < this.painel.erro) { this.erros++; this.painel.t = 2 + this.painel.base * 0.4; this.painel.erro *= 0.5; } else this.resolve(c); } } }
    // ninguém mais em jogo (todos salvos ou fora): nada pode mudar, então a apuração do tempo zero vem já
    if (this.relogio > 0 && !m.ch.some((c) => c.estado === 'ativo')) { this.relogio = 0; this.antecipou = true; }
    if (this.relogio <= 0) { // tempo zero: quem não confirmou a saída fica exposto ao efeito final
      const ev = m.ch.filter((c) => c.time === A && c.estado === 'salvo').length;
      for (const c of m.ch) if (c.estado !== 'salvo' && c.estado !== 'fora') { c.estado = 'fora'; }
      m.emite({ t: 'zero' });
      m.encerraRodada({ pontos: ev > 0 ? this.pts(A, ev) : [0, 0], motivo: ev > 0 ? 'Tempo zero com evacuação' : 'Tempo zero sem ninguém evacuado', detalhe: this.det(ev > 0 ? A : -1, ev) });
    }
  }
  pts(time, sobre) { const p = [0, 0]; p[time] = 100 * multSobreviventes(sobre); return p; }
  det(time, sobre) { return { vencedor: time, sobreviventes: sobre, fator: multSobreviventes(sobre), ativa: this.ativa(), nucleo: this.nucleo >= 0 ? this.m.mapa.zero[this.nucleo].nome : null, achouEm: this.tAchou, erros: this.erros, restou: Math.max(0, Math.round(this.relogio)), evacuados: [0, 1].map((t) => this.m.ch.filter((c) => c.time === t && c.estado === 'salvo').length) }; }
  resolve(c) { // painel concluído antes de zero: conta ativos e evacuados da equipe que desativou
    const D = c.time; const n = this.m.ch.filter((x) => x.time === D && (x.estado === 'salvo' || x.estado === 'ativo' && x.entrou)).length; c.st.objetivo++;
    this.painel = null; this.m.emite({ t: 'desativado', por: c.id }); this.m.encerraRodada({ pontos: this.pts(D, n), motivo: 'Painel concluído antes de zero', detalhe: this.det(D, n) });
  }
  aoCair(c) { c.estado = 'fora'; }
  alvoInteracao(c) {
    const m = this.m; const A = this.ativa();
    if (m.fase === 'preparo') { if (c.time !== A || this.nucleo >= 0) return null; for (const b of this.bases) if (perto(c.pos, this.basePos(b), C.INTERACT_RANGE)) return { chave: 'plantar' + b, tipo: 'plantar', base: b, tempo: C.ZERO_PLANT, rotulo: 'Ativar o núcleo aqui', prende: true }; return null; }
    if (m.fase !== 'jogo') return null;
    if (c.time !== A && this.achado && !this.painel && perto(c.pos, this.basePos(this.nucleo), C.INTERACT_RANGE)) return { chave: 'painel', tipo: 'painel', tempo: C.ZERO_PANEL_OPEN, rotulo: 'Abrir o painel', prende: true };
    for (let i = 0; i < m.mapa.portais.length; i++) if (perto(c.pos, m.mapa.portais[i].pos, C.INTERACT_RANGE + 0.4)) return { chave: 'sair' + i, tipo: 'sair', tempo: C.ZERO_EVAC, rotulo: 'Confirmar a saída', prende: false };
    return null;
  }
  concluiInteracao(c, a) {
    const m = this.m;
    if (a.tipo === 'plantar') { this.nucleo = a.base; m.fase = 'jogo'; for (const x of m.ch) x.parado = false; c.st.objetivo++; m.emite({ t: 'ativado', por: c.id, base: a.base }); return false; }
    if (a.tipo === 'sair') { if (this.relogio <= 0) return false; c.estado = 'salvo'; m.emite({ t: 'saiu', id: c.id }); return false; }
    if (a.tipo === 'painel') { const base = c.sim ? c.sim.painel[0] * (0.85 + m.rand() * 0.3) : 4 + m.rand() * 3; this.painel = { por: c.id, t: base, base, erro: c.sim ? c.sim.painel[1] : [0.45, 0.35, 0.25, 0.15, 0.08][c.nivel] }; m.emite({ t: 'painelAbre', id: c.id }); return true; }
  }
}

// ------------------------------------------------------------------ RESCUE
export class Resgate {
  constructor(m) { this.m = m; this.rodadas = 2; this.nome = 'Rescue'; this.duracao = m.o.duracao || C.RES_TIME;
    this.locais = sorteia(m.rand, m.mapa.vitimas.map((_, i) => i), 3); this.tipos = sorteia(m.rand, ['autonoma', 'assustada', 'transporte'], 3); }
  resgate() { const prim = this.m.o.humano ? this.m.o.lado : 0; return this.m.rodada % 2 === 0 ? prim : 1 - prim; }
  baseDe(time) { return time === this.resgate() ? 0 : 1; }
  portal() { return this.m.mapa.portais[0]; }
  iniciaRodada() {
    const nav = this.m.world.nav; this.resta = this.duracao; this.extraidas = 0; this.tExt = 0; this.reanimacoes = [0, 0];
    this.v = this.locais.map((l, i) => { const loc = this.m.mapa.vitimas[l]; return { id: i, tipo: this.tipos[i], local: loc.nome, pos: loc.pos.clone(), yaw: 0, estado: 'espera', com: null, vista: false, no: loc.no, caminho: null, tCam: 0, tPortal: 0, vel: 0 }; });
  }
  podeAgir() { return true; }
  update(dt) {
    const m = this.m; if (m.fase !== 'jogo') return; const R = this.resgate(), K = 1 - R; const nav = m.world.nav; const P = this.portal().pos;
    // quedas: 5 s para um aliado ajudar; sem aliados ativos a equipe cai
    for (const c of m.ch) if (c.estado === 'caido') { c.espera -= dt; if (c.espera <= 0) { c.estado = 'fora'; m.emite({ t: 'eliminado', id: c.id }); } }
    for (const t of [0, 1]) if (m.ativos(t).length === 0) for (const c of m.time(t)) if (c.estado === 'caido') c.estado = 'fora';
    // vítimas: descoberta, acompanhamento e extração
    for (const v of this.v) {
      if (v.estado === 'extraida') continue;
      if (!v.vista) for (const c of m.ativos(R)) { if (perto(c.pos, v.pos, 9) && m.world.ve(m.olho(c), new THREE.Vector3(v.pos.x, v.pos.y + 1, v.pos.z))) { v.vista = true; m.emite({ t: 'vitimaVista', id: v.id, por: c.id }); break; } }
      const h = v.com !== null ? m.ch[v.com] : null;
      if (h && h.estado !== 'ativo') { v.estado = 'espera'; v.com = null; if (h.carrega === v) h.carrega = null; }
      if (v.estado === 'carregada' && h) { v.pos.copy(h.pos); v.yaw = h.yaw; v.no = h.no; }
      else if (v.estado === 'seguindo' && h) {
        const dx = h.pos.x - v.pos.x, dz = h.pos.z - v.pos.z, d = Math.hypot(dx, dz);
        v.tCam -= dt; if (v.tCam <= 0 || !v.caminho) { v.tCam = 0.5; v.no = nav.nearest(v.pos.x, v.pos.y, v.pos.z, 3); const alvo = nav.nearest(h.pos.x, h.pos.y, h.pos.z, 3); v.caminho = nav.path(v.no, alvo); v.ic = 1; }
        v.vel = 0;
        if ((d > 1.1 || Math.abs(h.pos.y - v.pos.y) > 0.8) && v.caminho && v.ic < v.caminho.length) {
          const n = v.caminho[Math.min(v.ic, v.caminho.length - 1)]; const tx = nav.x(n) - v.pos.x, tz = nav.z(n) - v.pos.z, td = Math.hypot(tx, tz); const sp = 4.1 * dt;
          if (td < 0.2) v.ic++; else { v.pos.x += tx / td * Math.min(sp, td); v.pos.z += tz / td * Math.min(sp, td); v.yaw = Math.atan2(-tx, -tz); v.vel = 4; }
          v.pos.y += (nav.y(n) - v.pos.y) * Math.min(1, dt * 10);
        }
      }
      // extração: ficar com a vítima no portal por 2 s
      if (h && (v.estado === 'carregada' || v.estado === 'seguindo') && perto(h.pos, P, 2.2) && perto(v.pos, P, 3.0)) { v.tPortal += dt; if (v.tPortal >= C.RES_EXTRACT) { v.estado = 'extraida'; v.com = null; h.carrega = null; h.st.objetivo++; this.extraidas++; m.emite({ t: 'extraida', id: v.id, por: h.id, total: this.extraidas }); } } else v.tPortal = 0;
    }
    this.resta -= dt;
    const fim = this.extraidas >= 3 ? 'Três vítimas extraídas' : (this.resta <= 0 ? 'Fim do tempo' : (m.ativos(R).length === 0 && !m.time(R).some((c) => c.estado === 'caido') ? 'Resgate sem jogadores ativos' : (m.ativos(K).length === 0 && !m.time(K).some((c) => c.estado === 'caido') ? 'Contenção sem jogadores ativos' : null)));
    if (fim) {
      const aR = m.ativos(R).length, aK = m.ativos(K).length; const p = [0, 0]; p[R] = 50 * this.extraidas * multSobreviventes(aR); p[K] = 50 * (3 - this.extraidas) * multSobreviventes(aK);
      m.encerraRodada({ pontos: p, motivo: fim, detalhe: { resgate: R, extraidas: this.extraidas, restantes: 3 - this.extraidas, ativos: [m.ativos(0).length, m.ativos(1).length], fator: [multSobreviventes(m.ativos(0).length), multSobreviventes(m.ativos(1).length)], reanimacoes: this.reanimacoes.slice(), sobrou: Math.max(0, Math.round(this.resta)) } });
    }
  }
  aoCair(c) { const m = this.m; const outros = m.ativos(c.time).filter((x) => x !== c).length; if (outros === 0) { c.estado = 'fora'; for (const x of m.time(c.time)) if (x.estado === 'caido') x.estado = 'fora'; } else { c.estado = 'caido'; c.espera = C.RES_DOWN; } }
  alvoInteracao(c) {
    const m = this.m; if (m.fase !== 'jogo') return null; const R = this.resgate();
    // ajudar aliado incapacitado (uma vez por jogador por rodada)
    for (const x of m.time(c.time)) if (x !== c && x.estado === 'caido' && !x.revivido && perto(c.pos, x.pos, C.INTERACT_RANGE)) return { chave: 'reanima' + x.id, tipo: 'reanima', quem: x.id, tempo: C.RES_REVIVE, rotulo: 'Ajudar ' + x.nome, prende: true };
    if (c.time !== R) return null;
    if (c.carrega) { // entregar a um aliado próximo
      for (const x of m.ativos(R)) if (x !== c && !x.carrega && perto(c.pos, x.pos, C.INTERACT_RANGE)) return { chave: 'entrega' + x.id, tipo: 'entrega', quem: x.id, tempo: 0.6, rotulo: 'Entregar a ' + x.nome, prende: false };
      return null;
    }
    for (const v of this.v) if (v.estado === 'espera' && perto(c.pos, v.pos, C.INTERACT_RANGE)) return { chave: 'vit' + v.id, tipo: 'vitima', v: v.id, tempo: C.RES_HELP[v.tipo], rotulo: { autonoma: 'Chamar para acompanhar', assustada: 'Acolher', transporte: 'Recolher' }[v.tipo], prende: true };
    return null;
  }
  concluiInteracao(c, a) {
    const m = this.m;
    if (a.tipo === 'reanima') { const x = m.ch[a.quem]; if (x.estado === 'caido') { x.estado = 'ativo'; x.hp = C.RES_REVIVE_HP; x.revivido = true; x.prot = 1; c.st.ajuda++; this.reanimacoes[c.time]++; m.emite({ t: 'reanimado', id: x.id, por: c.id }); } return false; }
    if (a.tipo === 'vitima') { const v = this.v[a.v]; if (v.estado !== 'espera' || c.carrega) return false; v.estado = v.tipo === 'transporte' ? 'carregada' : 'seguindo'; v.com = c.id; v.vista = true; c.carrega = v; v.caminho = null; m.emite({ t: 'vitimaCom', id: v.id, por: c.id }); return false; }
    if (a.tipo === 'entrega') { const x = m.ch[a.quem]; const v = c.carrega; if (!v || x.carrega || x.estado !== 'ativo') return false; c.carrega = null; x.carrega = v; v.com = x.id; v.caminho = null; m.emite({ t: 'entrega', id: v.id, de: c.id, para: x.id }); return false; }
  }
}

// ------------------------------------------------------------------ TREINO (60 s, alvos móveis, sem ranking)
export class Treino {
  constructor(m) { this.m = m; this.rodadas = 1; this.nome = 'Treino'; this.duracao = 60; }
  baseDe() { return 0; }
  iniciaRodada() { this.resta = this.duracao; this.acertos = 0; this.fase = 0; }
  aposNascer() { const m = this.m; const T = m.mapa.def.treino; const nav = m.world.nav; let k = 0; for (const c of m.ch) { if (!c.bot) continue; if (c.time === m.humano.time) { c.estado = 'fora'; continue; } const p = T.alvos[k++ % T.alvos.length]; nav.pos(nav.nearest(p[0], 0, p[1], 4), c.pos); c.alvoTreino = true; c.hp = 50; c.prot = 0; } }
  podeAgir() { return true; }
  update(dt) { const m = this.m; if (m.fase !== 'jogo') return; for (const c of m.ch) if (c.estado === 'espera') { c.espera -= dt; if (c.espera <= 0) { c.estado = 'ativo'; c.hp = 50; c.prot = 0; } } this.resta -= dt; if (this.resta <= 0) m.encerraRodada({ pontos: [0, 0], motivo: 'Treino concluído', detalhe: { acertos: m.humano.st.acertos, tiros: m.humano.st.tiros, quedas: this.acertos } }); }
  aoCair(c) { if (c.alvoTreino) { c.estado = 'espera'; c.espera = 2; this.acertos++; } else { c.hp = C.HP; } }
  alvoInteracao() { return null; }
  concluiInteracao() { }
}
