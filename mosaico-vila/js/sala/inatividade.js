// O mestre consulta só as próprias salas, sem serviço agendado. Todos os
// horários usados para decidir a exclusão vêm do servidor do Firestore.
const HORA = 3600000;
const FILHOS = ['pedidos', 'presenca', 'kv', 'pub', 'visoes', 'respostas'];
const ms = t => t?.toMillis?.() || 0;
const sinal = s => Math.max(ms(s.criadaEm), ms(s.em), ms(s.atividadeEm), ms(s.anfitriao?.em));
const antiga = (s, agora) => sinal(s) > 0 && agora - sinal(s) > HORA;
const mesmaData = (a, b) => a?.isEqual?.(b) === true;

export function criarLimpeza(fs, db, raiz, pertence, filhos = FILHOS) {
  const { collection, doc, query, where, orderBy, limit, startAfter, getDocsFromServer,
    getDocFromServer, runTransaction, serverTimestamp, deleteField } = fs;
  const pendentes = new Map();
  function acompanhar(codigo, uid) {
    const ref = doc(db, raiz, codigo);
    let criacao, fim = false, ocupada = false;
    const parar = () => { fim = true; clearInterval(timer); };
    const pulso = async () => {
      if (fim || ocupada) return;
      ocupada = true;
      try {
        await runTransaction(db, async t => {
          const s = (await t.get(ref)).data();
          if (fim || !s || s.limpandoEm || s.dono !== uid || !pertence(s)
            || (criacao && !mesmaData(criacao, s.criadaEm))) { parar(); return; }
          criacao = s.criadaEm;
          t.update(ref, { atividadeEm: serverTimestamp() });
        });
      } catch { /* reconexão no próximo pulso */ }
      finally { ocupada = false; }
    };
    const timer = setInterval(pulso, 5 * 60000);
    void pulso();
    return parar;
  }

  async function haSinal(ref, agora) {
    const recentes = await Promise.all(filhos.map(async nome => {
      const pagina = await getDocsFromServer(query(collection(ref, nome), orderBy('em', 'desc'), limit(1)));
      return pagina.docs.some(d => agora - ms(d.data().em) <= HORA);
    }));
    return recentes.some(Boolean);
  }

  async function limpar(snap, uid) {
    const ref = snap.ref, origem = snap.data();
    const mesma = s => s && s.dono === uid && pertence(s) && mesmaData(s.criadaEm, origem.criadaEm);
    if (!mesma(origem)) return;
    if (!origem.limpandoEm) {
      if (!antiga(origem, Date.now()) || await haSinal(ref, Date.now())) return;
      // As regras validam o prazo com request.time e impedem novas
      // gravações em filhos enquanto a sala estiver em limpeza.
      const marcou = await runTransaction(db, async t => {
        const s = (await t.get(ref)).data();
        if (!mesma(s) || s.limpandoEm || !antiga(s, Date.now())) return false;
        t.update(ref, { limpandoEm: serverTimestamp() });
        return true;
      });
      if (!marcou) return;
    }
    const sala = (await getDocFromServer(ref)).data();
    if (!mesma(sala) || !ms(sala.limpandoEm)) return;
    const congelada = s => mesma(s) && mesmaData(s.limpandoEm, sala.limpandoEm);
    const conferir = fn => runTransaction(db, async t => {
      if (!congelada((await t.get(ref)).data())) return false;
      fn(t);
      return true;
    });
    // Revalidar inclusive um pedido ou um pulso recebido entre a pesquisa
    // e o fechamento. O prazo é estrito e o relógio local não pode encurtá-lo.
    const fechamento = ms(sala.limpandoEm);
    if (!antiga(sala, fechamento) || await haSinal(ref, fechamento)) {
      await conferir(t => t.update(ref, { limpandoEm: deleteField(), atividadeEm: serverTimestamp() }));
      return;
    }
    // Se houver interrupção, a próxima consulta retoma os lotes que faltam.
    // A transação evita atingir outra partida que reutilizou o mesmo código.
    for (const nome of filhos) {
      const q = query(collection(ref, nome), limit(100));
      for (;;) {
        const pagina = await getDocsFromServer(q);
        if (pagina.empty) break;
        if (!await conferir(t => pagina.docs.forEach(d => t.delete(d.ref)))) return;
        if (pagina.size < 100) break;
      }
    }
    await conferir(t => t.delete(ref));
  }

  async function varrer(uid) {
    let ultimo;
    do {
      const q = query(collection(db, raiz), where('dono', '==', uid),
        ...(ultimo ? [startAfter(ultimo)] : []), limit(25));
      const pagina = await getDocsFromServer(q);
      for (const s of pagina.docs) {
        try { await limpar(s, uid); }
        catch (e) { console.warn('Limpeza pendente para o próximo acesso.', e?.code); }
      }
      ultimo = pagina.size === 25 && pagina.docs[24];
    } while (ultimo);
  }
  function executar(uid) {
    if (!uid) return Promise.resolve();
    if (!pendentes.has(uid)) pendentes.set(uid, varrer(uid)
      .catch(e => console.warn('Consulta das salas pendente para o próximo acesso.', e?.code))
      .finally(() => pendentes.delete(uid)));
    return pendentes.get(uid);
  }
  return { executar, acompanhar };
}
