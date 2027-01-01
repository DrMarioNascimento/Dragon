import { criarLimpeza } from './inatividade.js'

// As partidas novas usam uma coleção exclusiva. Uma sala anterior só pode
// ser retomada em "salas" se o marcador do jogo coincidir com esta edição.
export function criarColecoes(fs, db, nova, pertence) {
  const antigas = 'salas'
  const rotas = new Map()
  const limpezas = new Map([nova, antigas].map(nome => [nome, criarLimpeza(fs, db, nome, pertence)]))
  const raiz = codigo => rotas.get(codigo) || nova
  function caminho(valor) {
    const partes = valor.split('/')
    if (partes[0] === antigas) partes[0] = raiz(partes[1])
    return partes.join('/')
  }
  const ref = valor => fs.doc(db, caminho(valor))
  const colecao = valor => fs.collection(db, caminho(valor))
  async function localizar(codigo) {
    if (!/^[A-Z0-9]{5}$/.test(codigo)) return null
    for (const nome of [nova, antigas]) {
      const d = (await fs.getDocFromServer(fs.doc(db, nome, codigo))).data()
      if (!d || !pertence(d)) continue
      rotas.set(codigo, nome)
      return d
    }
    rotas.delete(codigo)
    return null
  }
  async function preparar(codigo) {
    if (codigo && !rotas.has(codigo)) {
      const d = await localizar(codigo)
      if (!d || d.limpandoEm) throw new Error('Sala não encontrada. Confira o código.')
    }
  }
  async function ler(valor) {
    if (/^salas\/[^/]+$/.test(valor)) return localizar(valor.split('/')[1])
    return (await fs.getDoc(ref(valor))).data() ?? null
  }
  const executar = async uid => {
    await Promise.all([...limpezas.values()].map(l => l.executar(uid)))
  }
  const acompanhar = (codigo, uid) => limpezas.get(raiz(codigo)).acompanhar(codigo, uid)
  return { raiz, ref, colecao, ler, localizar, preparar, acompanhar, executar }
}
