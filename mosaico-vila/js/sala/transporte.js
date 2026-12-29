// Sala ao vivo, no mesmo desenho do Comitê de Ética: o "cérebro" do jogo roda no aparelho do professor;
// alunos e telão só leem o que ele publica e mandam pedidos. Todos os Mosaicos Vila (Vila e Vila Ética, no LAB-RA e
// no site de Ética) usam o MESMO projeto Firebase: mosaico-vila. Regras em firebase/firestore.rules;
// a lista de mestres fica em config/mestres do Firestore desse projeto.
// A chave abaixo é pública por desenho: a proteção vem do login e das regras do Firestore.
// Para testar sem rede: localStorage.setItem('SALA_FALSA', '1') troca o Firestore por um banco local entre abas.

import { JOGO, normalizar } from "./entrada.js";
export { normalizar };

const VERSAO_FIREBASE = '12.17.1';
const CONFIG = {
  apiKey: 'AIzaSyBodXWvN30rNuMj0FzcFNRpxHfpRms_QEI',
  authDomain: 'mosaico-vila.firebaseapp.com',
  projectId: 'mosaico-vila',
  storageBucket: 'mosaico-vila.firebasestorage.app',
  messagingSenderId: '120103825998',
  appId: '1:120103825998:web:76b776ae57c507ca5fc91f'
};

export const gerarCodigo = () => {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sem 0/O/1/I, para ler no telão
  let s = ''; for (let i = 0; i < 5; i++) s += L[Math.floor(Math.random() * L.length)];
  return s;
};
const falsa = () => { try { return localStorage.getItem('SALA_FALSA') === '1'; } catch { return false; } };

let banco = null;

// ---------------------------------------------------------------- banco real (Firestore)
async function bancoReal() {
  const base = `https://www.gstatic.com/firebasejs/${VERSAO_FIREBASE}`;
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`${base}/firebase-app.js`), import(`${base}/firebase-firestore.js`), import(`${base}/firebase-auth.js`)
  ]);
  const app = initializeApp(CONFIG, 'sala-mosaico');
  // long polling: redes de universidade e alguns roteadores bloqueiam o canal padrão do Firestore
  const db = fs.initializeFirestore(app, { experimentalAutoDetectLongPolling: true, ignoreUndefinedProperties: true });
  const auth = au.getAuth(app);
  const ref = (caminho) => fs.doc(db, ...caminho.split('/'));
  const ehGoogle = (u) => !!(u && !u.isAnonymous && u.providerData.some((p) => p.providerId === 'google.com'));
  return {
    real: true,
    assumir(c, aba, inicial) {
      const kv = ref('salas/' + c + '/kv/mestre-vila');
      return fs.runTransaction(db, async tx => {
        const mem = (await tx.get(kv)).data() || inicial;
        tx.set(kv, { ...mem, aba });
        return mem;
      });
    },
    confirmar(c, lote) {
      const raiz = 'salas/' + c, kv = ref(raiz + '/kv/mestre-vila');
      return fs.runTransaction(db, async tx => {
        const mem = (await tx.get(kv)).data();
        if (mem?.aba !== lote.aba) return false;
        if (mem.rev === lote.rev) return true; // confirmação perdida
        if (mem.rev + 1 !== lote.rev) return false;
        const { pedidos, ...dados } = lote;
        tx.set(kv, dados);
        tx.set(ref(raiz + '/pub/estado'), { j: lote.j, rev: lote.rev, em: fs.serverTimestamp() });
        for (const [id, resposta] of pedidos) {
          if (resposta) tx.set(ref(raiz + '/respostas/' + id), resposta);
          tx.delete(ref(raiz + '/pedidos/' + id));
        }
        return true;
      });
    },
    async identificar() {
      await auth.authStateReady();
      if (!auth.currentUser) await au.signInAnonymously(auth);
      return auth.currentUser.uid;
    },
    // abre a janela do Google direto no toque, sem await antes (o Safari do iPhone bloqueia a janela se houver)
    entrarGoogleNoToque() {
      if (ehGoogle(auth.currentUser)) return Promise.resolve({ uid: auth.currentUser.uid, email: auth.currentUser.email, nome: auth.currentUser.displayName });
      return au.signInWithPopup(auth, new au.GoogleAuthProvider()).then((r) => ({ uid: r.user.uid, email: r.user.email, nome: r.user.displayName }));
    },
    async usuario() { await auth.authStateReady(); const u = auth.currentUser; return ehGoogle(u) ? { uid: u.uid, email: u.email, nome: u.displayName } : null; },
    async sair() { await au.signOut(auth).catch(() => {}); },
    async ehMestre(email) {
      try {
        const s = await fs.getDoc(ref('config/mestres'));
        return (s.data()?.emails ?? []).map((e) => String(e).toLowerCase().trim()).includes(String(email || '').toLowerCase());
      } catch { return false; }
    },
    async ler(caminho) { const s = await fs.getDoc(ref(caminho)); return s.exists() ? s.data() : null; },
    async gravar(caminho, dados) { await fs.setDoc(ref(caminho), dados); },
    async criar(caminho, dados) { await fs.setDoc(ref(caminho), dados); },
    async atualizar(caminho, dados) { await fs.updateDoc(ref(caminho), dados); },
    async apagar(caminho) { await fs.deleteDoc(ref(caminho)); },
    async adicionar(colecao, dados) { const r = await fs.addDoc(fs.collection(db, ...colecao.split('/')), dados); return r.id; },
    agora: () => fs.serverTimestamp(),
    ouvir(caminho, cb, erro) { return fs.onSnapshot(ref(caminho), (s) => cb(s.exists() ? s.data() : null), (e) => erro && erro(e)); },
    ouvirNovos(colecao, cb, erro) {
      // Uma página antiga pode ter cache de um pedido já confirmado.
      return fs.onSnapshot(fs.collection(db, ...colecao.split('/')), { includeMetadataChanges: true }, s => {
        if (!s.metadata.fromCache) for (const d of s.docs) if (!d.metadata.hasPendingWrites) cb(d.id, d.data());
      }, e => erro && erro(e));
    }
  };
}

// ---------------------------------------------------------------- banco de teste (localStorage entre abas)
function bancoFalso() {
  const P = 'SF:';
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(P + k)); } catch { return null; } };
  const gravarLocal = (k, v) => localStorage.setItem(P + k, JSON.stringify(v));
  const ouvintes = [];
  const quem = (() => { let u = sessionStorage.getItem('SF_UID'); if (!u) { u = 'u' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('SF_UID', u); } return u; })();
  setInterval(() => ouvintes.forEach((f) => f()), 120);
  return {
    real: false,
    async assumir(c, aba, inicial) {
      const kv = 'salas/' + c + '/kv/mestre-vila', mem = ler(kv) || inicial;
      gravarLocal(kv, { ...mem, aba });
      return mem;
    },
    async confirmar(c, lote) {
      const raiz = 'salas/' + c, kv = raiz + '/kv/mestre-vila', mem = ler(kv);
      if (mem?.aba !== lote.aba) return false;
      const { pedidos, ...dados } = lote;
      gravarLocal(raiz + '/pub/estado', { j: lote.j, rev: lote.rev, em: Date.now() });
      for (const [id, resposta] of pedidos) {
        if (resposta) gravarLocal(raiz + '/respostas/' + id, resposta);
        localStorage.removeItem(P + raiz + '/pedidos/' + id);
      }
      gravarLocal(kv, dados);
      return true;
    },
    async identificar() { return quem; },
    async entrarGoogleNoToque() { sessionStorage.setItem('SF_PROF', '1'); return { uid: quem, email: 'prof@teste', nome: 'Mestre de teste' }; },
    async usuario() { return sessionStorage.getItem('SF_PROF') ? { uid: quem, email: 'prof@teste', nome: 'Mestre de teste' } : null; },
    async sair() { sessionStorage.removeItem('SF_PROF'); },
    async ehMestre() { return true; },
    async ler(c) { return ler(c); },
    async gravar(c, d) { gravarLocal(c, d); },
    async criar(c, d) { gravarLocal(c, d); },
    async atualizar(c, d) { gravarLocal(c, { ...(ler(c) || {}), ...d }); },
    async apagar(c) { localStorage.removeItem(P + c); },
    async adicionar(col, d) { const id = Math.random().toString(36).slice(2, 12); gravarLocal(col + '/' + id, d); return id; },
    agora: () => Date.now(),
    ouvir(c, cb) { let ult; const f = () => { const t = localStorage.getItem(P + c); if (t !== ult) { ult = t; cb(t ? JSON.parse(t) : null); } }; ouvintes.push(f); f(); return () => ouvintes.splice(ouvintes.indexOf(f), 1); },
    ouvirNovos(col, cb) {
      const vistos = new Set();
      const f = () => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P + col + '/')) { const id = k.slice((P + col + '/').length); if (!vistos.has(id)) { vistos.add(id); cb(id, JSON.parse(localStorage.getItem(k))); } } } };
      ouvintes.push(f); f(); return () => ouvintes.splice(ouvintes.indexOf(f), 1);
    }
  };
}

export async function conectar() {
  if (!banco) banco = falsa() ? bancoFalso() : await bancoReal();
  return banco;
}

// ---------------------------------------------------------------- professor (anfitrião)
const PUB_MIN_MS = 250;
const ACOES_DO_ALUNO = new Set(['achei', 'alvara', 'controle', 'lance', 'mente', 'palpite', 'palpitePct', 'pequena', 'prever', 'propor', 'quem', 'voto', 'final', 'marca']);

export async function abrirSala(jogo, aoEntrar, aoAcao, estadoAtual) {
  const b = await conectar();
  const uid = await b.identificar();
  let codigo = null;
  for (let i = 0; i < 8; i++) { const c = gerarCodigo(); if (!(await b.ler('salas/' + c))) { codigo = c; break; } }
  if (!codigo) throw new Error('Não consegui um código livre. Tente de novo.');
  await b.criar('salas/' + codigo, { dono: uid, jogo, info: JSON.stringify({ jogo, liberada: true }), criadaEm: b.agora() });
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao, estadoAtual);
}

export async function retomarSala(codigo, aoEntrar, aoAcao, estadoAtual) {
  const b = await conectar();
  const uid = await b.identificar();
  const s = await b.ler('salas/' + codigo);
  if (!s || s.dono !== uid || s.jogo !== JOGO) throw new Error('Esta sala não é sua ou já não existe.');
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao, estadoAtual);
}

async function ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao, estadoAtual) {
  let guardado = []; try { guardado = JSON.parse(localStorage.getItem('SALA-MAPA-' + codigo) || '[]'); } catch {}
  const aba = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  const mem = await b.assumir(codigo, aba, { mapa: JSON.stringify(guardado), rev: 0, j: JSON.stringify(estadoAtual()) });
  const mapa = new Map(JSON.parse(mem.mapa));
  const processados = new Set(), pedidos = new Map(), fila = new Map();
  let ultimo = '', rev = mem.rev, timer = 0, lote = null, gravando = false, encerrada = false;
  const aviso = texto => {
    const el = document.getElementById('convite-status');
    if (el) el.textContent = texto;
  };
  const salvarMapa = () => { try { localStorage.setItem('SALA-MAPA-' + codigo, JSON.stringify([...mapa])); } catch {} };
  const desligar = [];
  // R43: sinal de presença de cada celular (o aluno grava presenca/<uid> a cada ~20 s; aqui só se lê o documento de cada um)
  const sinais = new Map(), observados = new Set();   // id do jogo → instante do último sinal
  const observar = (uid, idJogo) => {
    sinais.set(idJogo, Date.now());
    if (observados.has(uid)) return; observados.add(uid);   // ao entrar (ou ao recarregar a página do professor), conta como sinal de agora
    desligar.push(b.ouvir(`salas/${codigo}/presenca/${uid}`, (d) => {
      const em = d && d.em, ms = typeof em === 'number' ? em : em && em.toMillis ? em.toMillis() : 0;
      const id = mapa.get(uid);
      if (id && ms) sinais.set(id, Date.now());
    }, () => {}));
  };
  for (const [u, i] of mapa) observar(u, i);
  const responder = (pedido, resp, uidAluno) => pedidos.set(pedido, { uid: uidAluno, ok: !!resp.ok, erro: resp.erro || '', j: JSON.stringify(resp.dados || {}) });
  const aplicar = (id, p) => {
    if (processados.has(id)) return; processados.add(id);
    pedidos.set(id, null);
    try {
      const j = JSON.parse(p.j || '{}');
      if (p.tipo === 'entrar') {
        const r = aoEntrar(String(j.nome || '').trim().slice(0, 24), p.uid, !!j.reassumir, mapa.get(p.uid), j.forma, j.emoji);
        if (!r || !r.ok) { responder(id, { ok: false, erro: (r && r.erro) || 'A entrada não está liberada.', dados: { cod: r && r.cod } }, p.uid); return; }
        const idJogo = r.id;
        if (mapa.get(p.uid) !== idJogo) {
          for (const [u, i] of [...mapa]) if (i === idJogo && u !== p.uid) mapa.delete(u);   // quem volta de outro aparelho assume o lugar
          mapa.set(p.uid, idJogo);
        }
        observar(p.uid, idJogo);
        responder(id, { ok: true, dados: { id: idJogo } }, p.uid);
      } else if (p.tipo === 'aluno') {
        const idJogo = mapa.get(p.uid);
        const a = j.a;
        if (idJogo && a && typeof a === 'object' && ACOES_DO_ALUNO.has(a.t)) { a.id = idJogo; aoAcao(a, idJogo); }
      }
    } catch { /* pedido malformado: ignora */ }
  };
  const agendar = (espera = PUB_MIN_MS) => {
    if (!encerrada && !timer && !gravando) timer = setTimeout(gravar, espera);
  };
  const gravar = async () => {
    timer = 0;
    if (encerrada || gravando) return;
    if (!lote) {
      // Vínculos, ação, recibo e retirada da fila pertencem à mesma revisão.
      for (const [id, p] of fila) {
        fila.delete(id); aplicar(id, p);
        if (pedidos.size >= 80) break;
      }
      const j = JSON.stringify(estadoAtual());
      if (!pedidos.size && ultimo === j) return;
      lote = { j, aba, rev: rev + 1, mapa: JSON.stringify([...mapa]), pedidos: [...pedidos] };
      pedidos.clear();
    }
    gravando = true;
    let atraso = PUB_MIN_MS;
    try {
      if (!(await b.confirmar(codigo, lote))) {
        encerrar(); aviso('Outra aba assumiu a sala. Use o painel que está ativo.'); return;
      }
      rev = lote.rev; ultimo = lote.j; lote = null;
      salvarMapa();
      try { localStorage.setItem('vila-prof-sala:' + codigo, ultimo); } catch {}
      if (document.getElementById('convite-status')?.dataset.pendente === '1') {
        document.getElementById('convite-status').dataset.pendente = '';
        aviso('Sala sincronizada.');
      }
    } catch (e) {
      atraso = 1500;
      console.warn('Aguardando confirmação da sala', e);
      const el = document.getElementById('convite-status'); if (el) el.dataset.pendente = '1';
      aviso('Aguardando confirmação. A sala tentará novamente.');
    } finally {
      gravando = false;
      if (lote || fila.size || ultimo !== JSON.stringify(estadoAtual())) agendar(atraso);
    }
  };
  function encerrar() { encerrada = true; desligar.forEach(f => f && f()); clearTimeout(timer); }
  desligar.push(b.ouvirNovos('salas/' + codigo + '/pedidos', (id, p) => {
    if (!encerrada && !processados.has(id)) { fila.set(id, p); agendar(); }
  }));
  return {
    codigo, uid,
    recuperado: mem.j ? JSON.parse(mem.j) : null,
    publicar(estado) { if (JSON.stringify(estado) !== ultimo || lote || fila.size) agendar(); },
    sinalDe: (id) => (sinais.has(id) ? (Date.now() - sinais.get(id)) / 1000 : Infinity),   // segundos sem sinal
    removerVinculo(id) {
      for (const [u, i] of mapa) if (i === id) mapa.delete(u);
      sinais.delete(id); agendar();
    },
    entradaLiberada(sim) { if (encerrada) return Promise.reject(new Error("Painel inativo")); return b.atualizar('salas/' + codigo, { info: JSON.stringify({ jogo: JOGO, liberada: !!sim }) }); },
    ouvirTelao(cb) { return b.ouvir(`salas/${codigo}/presenca/telao`, cb); },
    encerrar
  };
}

// ---------------------------------------------------------------- telão e aluno
export async function lerSala(codigo) {
  const b = await conectar(); await b.identificar();
  const s = await b.ler('salas/' + codigo);
  if (!s) return null;
  let info = {}; try { info = JSON.parse(s.info || '{}'); } catch {}
  if ((s.jogo || info.jogo) !== JOGO) return null;
  return { jogo: JOGO, liberada: info.liberada !== false };
}

export async function ouvirEstado(codigo, cb, erro) {
  const b = await conectar(); await b.identificar();
  return b.ouvir(`salas/${codigo}/pub/estado`, (d) => { if (d && d.j) { try { cb(JSON.parse(d.j)); } catch { /* publicação ilegível */ } } }, erro);
}

export async function marcarPresencaTelao(codigo) {
  const b = await conectar(); await b.identificar();
  const f = () => b.gravar(`salas/${codigo}/presenca/telao`, { em: b.agora() }).catch(() => {});
  f(); return setInterval(f, 10000);
}

export async function entrarNaSala(codigo, nome, reassumir, forma, emoji) {
  const b = await conectar(); const uid = await b.identificar();
  const info = await lerSala(codigo);
  if (!info) throw new Error('Sala não encontrada. Confira o código.');
  // Quem conduz valida a entrada depois de verificar o vínculo anterior; fechar novas entradas não bloqueia retorno.
  const id = await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'entrar', j: JSON.stringify({ nome, reassumir: !!reassumir, forma: ['m', 'f', 'n'].includes(forma) ? forma : 'n', emoji: String(emoji || '').slice(0, 8) }), em: b.agora() });
  return new Promise((resolve, reject) => {
    let off, timer;
    const limpar = () => { clearTimeout(timer); off?.(); };
    timer = setTimeout(() => { limpar(); reject(new Error('O Mestre não respondeu ainda. Tente de novo.')); }, 25000);
    off = b.ouvir(`salas/${codigo}/respostas/${id}`, (r) => {
      if (!r) { return; }
      limpar();
      if (!r.ok) { const e = new Error(r.erro || 'Não foi possível entrar.'); try { e.cod = JSON.parse(r.j).cod; } catch {} reject(e); } else resolve(JSON.parse(r.j).id);
    }, () => { limpar(); reject(new Error('Sem conexão. Tente de novo.')); });
  });
}

// R43: o celular de cada pessoa avisa que a tela está aberta (o professor vê "sem sinal" depois de 60 s)
export async function marcarPresencaAluno(codigo) {
  const b = await conectar(); const uid = await b.identificar();
  const f = () => { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return; b.gravar(`salas/${codigo}/presenca/${uid}`, { em: b.agora() }).catch(() => {}); };
  f(); document.addEventListener('visibilitychange', f);
  return setInterval(f, 20000);
}

export async function enviarAcao(codigo, a) {
  const b = await conectar(); const uid = await b.identificar();
  await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'aluno', j: JSON.stringify({ a }), em: b.agora() });
}

export { conectar as banco };
